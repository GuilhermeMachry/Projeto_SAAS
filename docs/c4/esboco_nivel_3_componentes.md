# Modelo C4 — Nível 3 (Componentes Críticos & Limites de Tenant)

**Revisão Consolidada:** Etapa 4 (coerente com ADRs 001–007 e código em `src/`)  

Este documento detalha o **Nível 3 (Componentes)** do Modelo C4 para os dois serviços executáveis da aplicação — **Serviço 01 (API REST Gateway + SPA Nativa)** e **Serviço 02 (Worker Autônomo de Scraping)** — destacando expressamente as barreiras de autenticação, autorização e isolamento de tenant (*Tenant Boundaries*).

---

## 1. Diagrama de Componentes e Limites de Tenant

```mermaid
flowchart TB
    ClientReq["Cliente Web (SPA Nativa em src/web/) / HTTP REST"]

    subgraph APIContainer ["Serviço 01: API REST Gateway (Python / FastAPI)"]
        StartupGuard["Fail-Closed Startup Guard<br>(validate_security_config · lifespan)"]
        StaticSPA["Static Web Handler<br>(/app e /static -> HTML/CSS/Vanilla JS)"]
        AuthGuard["HMAC AuthZ & Rate Limit Guard<br>(require_tenant_access · HS256 · Anti-Spoofing · 429)"]
        RouterTenants["Tenants & Auth Router<br>(/auth/token, Onboarding, Silo Info, Export & Expurgo LGPD)"]
        RouterMonitors["Monitors Router<br>(CRUD de Metas, Scan Isolado, Histórico e Alertas)"]
        SSRFGuard["SSRF & Domain Validator<br>(validate_monitor_url · Pydantic)"]
        StorageManagerAPI["TenantStorageManager<br>(Regex Anti-Path Traversal + RLock/flock -> tenant_<id>.json)"]
    end

    subgraph WorkerContainer ["Serviço 02: Worker de Scraping & Alertas (Python)"]
        Scheduler["WorkerRunner Loop<br>(Agendador Periódico ou Flag --once)"]
        ScraperEngine["ScraperEngine<br>(Requests + BeautifulSoup4 + Timeout 5s + 3x Backoff)"]
        Evaluator["PriceEvaluator<br>(Compara Preço Atual <= Preço-Alvo)"]
        RetentionJob["LGPD Retention Purger<br>(purge_expired_history > 90 dias)"]
        Notifier["TelegramNotifier<br>(Link com Tag Afiliado + Push / Mock)"]
        StorageManagerWorker["TenantStorageManager<br>(Grava histórico e alertas sob trava atômica)"]
    end

    subgraph DataSilos ["Fronteira Física de Dados (Silos Isolados · chmod 0o600)"]
        FileA[("tenant_joao_b2c.json<br>[TinyDB · Tenant A B2C]")]
        FileB[("tenant_techparts_b2b.json<br>[TinyDB · Tenant B B2B]")]
    end

    ExternalShop["E-commerces (Kabum / Terabyte / Pichau)"]
    Telegram["Telegram Bot API"]

    ClientReq -->|"GET /app"| StaticSPA
    ClientReq -->|"REST/JSON + Authorization: Bearer"| AuthGuard
    StartupGuard -.->|"Bloqueia boot se HARDTRACK_SECRET_KEY ausente"| AuthGuard
    AuthGuard -->|"token.sub == tenant_id"| RouterTenants
    AuthGuard -->|"token.sub == tenant_id"| RouterMonitors
    RouterMonitors --> SSRFGuard
    SSRFGuard --> StorageManagerAPI
    RouterTenants --> StorageManagerAPI

    StorageManagerAPI -->|"Acesso Confinado ao Silo A"| FileA
    StorageManagerAPI -->|"Acesso Confinado ao Silo B"| FileB

    Scheduler --> StorageManagerWorker
    StorageManagerWorker -->|"Itera silos isoladamente"| FileA
    StorageManagerWorker -->|"Itera silos isoladamente"| FileB
    Scheduler -->|"Dispara tarefa por URL"| ScraperEngine
    ScraperEngine -->|"HTTP GET (TLS 1.3)"| ExternalShop
    ScraperEngine -->|"Retorna Preço Extraído"| Evaluator
    Evaluator -->|"Preço <= Alvo?"| Notifier
    Notifier -->|"HTTPS POST"| Telegram
    Evaluator -->|"Grava Histórico & Alerta"| StorageManagerWorker
    Scheduler --> RetentionJob
    RetentionJob --> StorageManagerWorker
```

---

## 2. Detalhamento dos Componentes Críticos

### 2.1. `Fail-Closed Startup Guard` & `HMAC AuthZ Guard` (`src/core/config.py`, `src/core/security.py`, `src/api/auth.py`)
* **Responsabilidade:** Impedir que a API inicie sem `HARDTRACK_SECRET_KEY` (`>= 16` caracteres) e validar autenticação/autorização em 100% das rotas de tenant (ADR 007).
* **Garantias de Segurança:**
  - Tokens stateless assinados via **HMAC-SHA256** com verificação em tempo constante (`hmac.compare_digest`).
  - Bloqueio de acesso anônimo (`HTTP 401`), acesso cross-tenant/IDOR (`token.sub != path.tenant_id` → `HTTP 403`) e Header Spoofing (`X-Tenant-ID != token.sub` → `HTTP 403`).
  - `TenantRateLimiter` com janela deslizante por tenant (`HTTP 429` apenas para o tenant abusivo, protegendo vizinhos contra *Noisy Neighbor*).

### 2.2. `SSRF & Domain Validator` (`src/core/security.py`, `src/core/models.py`)
* **Responsabilidade:** Validar URLs submetidas no cadastro/edição de componentes antes de persistir ou acionar o Worker.
* **Garantias:** Whitelist de esquemas (`http://`, `https://` e `mock://` apenas em modo teste/demo) e bloqueio via `ipaddress` de endereços loopback (`127.0.0.1`), redes privadas RFC1918 (`10.x`, `192.168.x`) e cloud metadata (`169.254.169.254`) → `HTTP 422`.

### 2.3. `TenantStorageManager` (`src/core/storage.py` — Núcleo de Isolamento & LGPD)
* **Responsabilidade:** Único ponto de contato com o sistema de arquivos para persistência multi-tenant.
* **Garantias de Tenancy e Concorrência:**
  - Sanitização estrita por regex (`^[a-zA-Z0-9_-]+$`), bloqueando *Path Traversal* (`../`, `/`, `\`).
  - Mapeamento físico exclusivo para `storage/tenants/tenant_<tenant_id>.json` com permissão POSIX `chmod 0o600`.
  - Concorrência segura entre threads da API e processo Worker via `threading.RLock` + `fcntl.flock` exclusivo por tenant.
* **Direitos LGPD (Art. 18):**
  - `delete_tenant(tenant_id)`: exclusão atômica definitiva do arquivo silo (Art. 18, VI).
  - `export_tenant_data(tenant_id)`: exportação integral estruturada em JSON via `GET /tenants/{id}/export` (Art. 18, V).
  - `purge_expired_history(tenant_id, retention_days=90)`: expurgo automático de histórico/alertas com mais de 90 dias.

### 2.4. `Static Web Handler` (`src/api/main.py` + `src/web/`)
* **Responsabilidade:** Servir a Interface Web Nativa zero-build (`index.html`, `styles.css`, `app.js`) sem dependência de Node.js/React (ADR 007), consumindo exclusivamente os endpoints autenticados da própria API REST.

### 2.5. `ScraperEngine`, `PriceEvaluator` & `TelegramNotifier` (`src/worker/`)
* **Responsabilidade:** Coleta periódica resiliente (timeout `5s`, 3 retries com *Exponential Backoff* `1s, 2s, 4s`, 0% crashes), avaliação da regra `preco_atual <= preco_alvo`, enriquecimento do link com tag de afiliado (`?tag=hardtrack-20`) e despacho push via Telegram Bot API.
