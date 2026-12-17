# Diagramas de Arquitetura C4 (Versão Consolidada — Etapa 4)

Esta pasta contém a modelagem final consolidada da arquitetura de software da plataforma **HardTrack Solutions** segundo o **Modelo C4** (Contexto, Containers e Componentes), revisada na **Etapa 4** para manter 100% de coerência com o código-fonte em produção, os ADRs 001 a 007 e o Mapa de Contextos DDD.

> **Nota de Evolução Arquitetural (Etapa 1 → Etapa 4):** O esboço inicial da Etapa 1 mencionava *React*, *PostgreSQL* e *Redis* no Nível 2. A partir das decisões formais registradas nos [ADR 001](../adr/001-tenancy-silo-json.md), [ADR 002](../adr/002-stack-python-tinydb.md), [ADR 006](../adr/006-comunicacao-resiliencia.md) e [ADR 007](../adr/007-auth-hmac-interface-nativa.md), todos os diagramas abaixo refletem fielmente os containers executáveis reais do repositório: **Interface Web Nativa (HTML5/CSS3/Vanilla JS)**, **API REST Gateway (FastAPI + AuthZ HMAC-SHA256)**, **Silos Físicos JSON (TinyDB)** e **Worker Autônomo (Python + BeautifulSoup4)**.

---

## 1. Nível 1 — Diagrama de Contexto do Sistema

Representa a visão macro do sistema, seus usuários (Tenant A B2C e Tenant B B2B) e suas integrações com sistemas externos.

* **Arquivo Interativo:** [diagrama_nivel_1_contexto.html](diagrama_nivel_1_contexto.html)
* **Elementos Centrais:**
  - **Sistema HardTrack Solutions (SaaS Multi-Tenant):** Núcleo central que orquestra autenticação, gestão de metas, coleta resiliente de preços, portabilidade/expurgo LGPD e alertas.
  - **Usuários / Personas:** Tenant A — Consumidor Final / Gamer (B2C, até 5 URLs) e Tenant B — Oficina / Montadora Local (B2B, até 50 URLs).
  - **Sistemas Externos:**
    - *E-commerces de Hardware:* Plataformas externas (Kabum, Pichau, Terabyte, Amazon) de onde os preços são extraídos via scraping HTTPS/TLS 1.3.
    - *Telegram Bot API:* Serviço de mensageria externo utilizado para despachar notificações push (`< 800 ms`) com links de afiliados.

```mermaid
flowchart TD
    subgraph Usuarios ["Usuários do Sistema (Tenants)"]
        UserA["Tenant A — Consumidor B2C<br>1 a 5 URLs · Plano Freemium"]
        UserB["Tenant B — Oficina / Montadora B2B<br>20 a 50 URLs · Plano B2B Pro"]
    end

    subgraph HardTrack ["Fronteira do Sistema: HardTrack Solutions (SaaS Multi-Tenant)"]
        Core["Plataforma HardTrack Solutions<br>Monitoramento de Preços, AuthZ HMAC e LGPD"]
    end

    subgraph Externos ["Sistemas Externos"]
        Stores["Lojas de Hardware / E-commerces<br>(Kabum, Terabyte, Pichau, Amazon)"]
        Telegram["Telegram Bot API<br>(Canal de Notificações Push)"]
    end

    UserA -->|"Configura URLs e Metas (HTTPS + Bearer HMAC)"| Core
    UserB -->|"Gerencia Lotes e Exporta Auditoria (HTTPS + Bearer HMAC)"| Core
    Core -->|"Coleta Preços e Disponibilidade (HTTPS/TLS 1.3)"| Stores
    Core -->|"Dispara Alertas com Tag de Afiliado (HTTPS POST)"| Telegram
    Telegram -.->|"Notificação Push (< 800 ms)"| UserA
    Telegram -.->|"Notificação Push (< 800 ms)"| UserB
```

---

## 2. Nível 2 — Diagrama de Containers

Mapeia as unidades de software executáveis que compõem o sistema real (conforme [ADR 005](../adr/005-decomposicao-servicos.md), [ADR 006](../adr/006-comunicacao-resiliencia.md) e [ADR 007](../adr/007-auth-hmac-interface-nativa.md)).

* **Arquivo Interativo:** [diagrama_nivel_2_containers.html](diagrama_nivel_2_containers.html)
* **Containers / Unidades Executáveis:**
  1. **Interface Web Nativa (`HTML5 / CSS3 / Vanilla JS`):** SPA zero-build servida diretamente pelo FastAPI em `/app` e `/static` (ADR 007), oferecendo painéis dedicados para B2C, B2B e Laboratório de Segurança ao vivo.
  2. **Serviço 01 — API REST Gateway (`Python / FastAPI + Uvicorn`):** Gerencia ciclo de vida de tenants, autenticação/autorização HMAC-SHA256 (Fail-Closed), rate limiting por tenant, proteção anti-SSRF, portabilidade (`GET /export`) e expurgo LGPD (`DELETE /tenants/{id}`).
  3. **Camada de Persistência (`Silos Físicos JSON / TinyDB`):** Arquivos segregados por cliente (`storage/tenants/tenant_<id>.json`) com permissões POSIX `chmod 0o600` e travas `RLock + fcntl.flock` (ADR 001).
  4. **Serviço 02 — Worker Autônomo de Scraping (`Python / BeautifulSoup4`):** Processo independente em background que lê os silos, realiza varredura resiliente (timeout `5s`, 3 retries com *Exponential Backoff*), aplica retenção LGPD de 90 dias e envia alertas via Telegram Bot API.

```mermaid
flowchart TB
    User["Navegador Web (B2C / B2B)"]

    subgraph Boundaries ["Fronteira da Aplicação HardTrack Solutions (Docker Compose / Local)"]
        WebUI["Interface Web Nativa (SPA Zero-Build)<br>[HTML5 / CSS3 / Vanilla JS]<br>Servida pelo FastAPI em /app"]
        API["Serviço 01: API REST Gateway<br>[Python / FastAPI + AuthZ HMAC-SHA256]<br>Tenants, Metas, Anti-SSRF, Rate Limit, LGPD"]
        Worker["Serviço 02: Worker Autônomo<br>[Python / BeautifulSoup4]<br>Varredura resiliente, retenção 90d e alertas"]

        subgraph StorageLayer ["Camada de Persistência — Silos Físicos (TinyDB / JSON · chmod 0o600)"]
            SiloA[("tenant_joao_b2c.json<br>Silo Tenant A (B2C)")]
            SiloB[("tenant_techparts_b2b.json<br>Silo Tenant B (B2B)")]
            SiloN[("tenant_N.json<br>Silo Tenant N")]
        end
    end

    ExternalWeb["E-commerces de Hardware<br>(Kabum, Terabyte, Pichau)"]
    TelegramAPI["Telegram Bot API<br>(Push Gateway)"]

    User -->|"Acessa /app (HTTPS)"| WebUI
    WebUI -->|"REST/JSON + Bearer HMAC-SHA256"| API
    API -->|"Leitura/Escrita com RLock + flock"| SiloA
    API -->|"Leitura/Escrita com RLock + flock"| SiloB
    API -->|"Leitura/Escrita com RLock + flock"| SiloN

    Worker -->|"Lê metas, grava histórico e aplica retenção 90d"| SiloA
    Worker -->|"Lê metas, grava histórico e aplica retenção 90d"| SiloB
    Worker -->|"Lê metas, grava histórico e aplica retenção 90d"| SiloN

    Worker -->|"Scraping HTTP GET (TLS 1.3 · Retry Exponencial)"| ExternalWeb
    Worker -->|"Push Notification (HTTPS POST)"| TelegramAPI
```

---

## 3. Nível 3 — Componentes Críticos e Fronteiras de Tenant

Para o detalhamento interno dos componentes de software da API (incluindo AuthZ HMAC-SHA256 Fail-Closed, Anti-SSRF, Rate Limiting e Portabilidade LGPD) e do Worker, consulte:
👉 **[esboco_nivel_3_componentes.md](esboco_nivel_3_componentes.md)**
