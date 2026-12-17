# HardTrack Solutions
### *Plataforma SaaS Multi-Tenant de Inteligência de Preços e Alertas de Hardware em Tempo Real*

[![Entrega Final](https://img.shields.io/badge/Etapa%204-Produto%20Integrado%20%2B%20Defesa%20de%20Custo-3b5bdb.svg)](docs/custo-por-tenant.md)
[![Multi-Tenancy](https://img.shields.io/badge/Tenancy-Silo%20F%C3%ADsico%20JSON-0f766e.svg)](docs/adr/001-tenancy-silo-json.md)
[![Arquitetura](https://img.shields.io/badge/Arquitetura-Modelo%20C4%20%2B%20DDD%20%2B%207%20ADRs-1d4ed8.svg)](docs/c4/README.md)
[![SLO](https://img.shields.io/badge/SLO-p95%2061.51ms%20%3C%20150ms%20%7C%20Erro%200%25-047857.svg)](docs/carga-enc14.md)
[![Custo Unitário](https://img.shields.io/badge/Custo%20Unit%C3%A1rio-R%24%200%2C92%2Ftenant%2Fm%C3%AAs-0f766e.svg)](docs/custo-por-tenant.md)
[![LGPD](https://img.shields.io/badge/LGPD-Art.%2018%20(Portabilidade%20%2B%20Expurgo%20%2B%2090d)-047857.svg)](docs/lgpd.md)

---

## Sobre o Produto

O **HardTrack Solutions** é uma plataforma SaaS (*Software as a Service*) multi-tenant construída para automatizar o monitoramento de preços de componentes de informática (placas de vídeo, processadores, memórias RAM, placas-mãe e SSDs) nos principais e-commerces brasileiros (*Kabum, Terabyte, Pichau, Amazon*).

### Proposta de Valor
1. **Varredura Contínua e Resiliente:** Worker autônomo em Python/BeautifulSoup4 com timeout de 5s e 3 retentativas com *Exponential Backoff* (`0%` crashes).
2. **Isolamento Físico + AuthZ Fail-Closed:** Cada tenant opera em seu próprio silo físico (`storage/tenants/tenant_<id>.json`, `chmod 0o600`), protegido por tokens stateless **HMAC-SHA256** que **recusam subir a API** sem `HARDTRACK_SECRET_KEY`.
3. **Alertas Instantâneos Push (< 800 ms):** Notificação imediata via **Telegram Bot API** com link enriquecido com tag de afiliado (`?tag=hardtrack-20`).
4. **Conformidade LGPD Completa (Art. 18):** Portabilidade integral (`GET /tenants/{id}/export`), retenção automática de histórico (90 dias) e expurgo atômico definitivo (`DELETE /tenants/{id}`).

---

## Personas, Planos e Unit Economics

| Persona | Perfil | Cota / Ciclo | Plano & Monetização | Custo Unitário Real |
| :--- | :--- | :--- | :--- | ---: |
| **Tenant A (B2C)** | Consumidor Final / Gamer (80% base) | 1 a 5 URLs · ciclo 6h | **Freemium (R$ 0,00)** + Afiliados (~2%) | **R$ 0,30 / mês** |
| **Tenant B (B2B)** | Oficina / Montadora Local (20% base) | 20 a 50 URLs · ciclo 30 min | **B2B Pro (R$ 49,90/mês)** · Margem 93,2% | **R$ 3,40 / mês** |
| **Consolidado (50 tenants)** | 40 B2C + 10 B2B (`446.400 reqs/mês`) | DigitalOcean Basic 1 GB + Backup + Domínio | **Break-Even: 1 único cliente B2B Pro** | **R$ 0,92 / mês** *(média)* |

---

## Documentação Consolidada (Etapas 1 a 4)

Todos os entregáveis do Guia do Projeto Integrador estão versionados em [`docs/`](docs/) e revisados com coerência ponta a ponta:

| Artefato | Documento | Conteúdo Principal |
| :--- | :--- | :--- |
| **Visão do Produto** | [`docs/visao.md`](docs/visao.md) | Problema de mercado, personas B2C/B2B e pilares de monetização. |
| **Modelo C4 (Consolidado E4)** | [`docs/c4/README.md`](docs/c4/README.md) | [Nível 1 Contexto](docs/c4/diagrama_nivel_1_contexto.html), [Nível 2 Containers](docs/c4/diagrama_nivel_2_containers.html) (Vanilla JS + FastAPI + Silos JSON + Worker) e [Nível 3 Componentes](docs/c4/esboco_nivel_3_componentes.md). |
| **Decisões Arquiteturais (7 ADRs)** | [`docs/adr/README.md`](docs/adr/README.md) | **ADR 001 a 007** (incluindo **[ADR 007](docs/adr/007-auth-hmac-interface-nativa.md)** — AuthZ HMAC-SHA256 Fail-Closed e Interface Web Nativa Zero-Build). |
| **Mapa de Contextos (DDD)** | [`docs/ddd/mapa_contextos.md`](docs/ddd/mapa_contextos.md) | 3 Bounded Contexts, relações Upstream/Downstream e Linguagem Ubíqua. |
| **Atributos de Qualidade** | [`docs/atributos.md`](docs/atributos.md) | Cenários mensuráveis SEI/Len Bass (Desempenho, Confiabilidade, Auditabilidade). |
| **Conformidade LGPD** | [`docs/lgpd.md`](docs/lgpd.md) | Inventário de dados, Art. 7º V, defesa em 4 camadas, Portabilidade (`GET /export`), Retenção 90d e Expurgo Atômico. |
| **SLO / SLA de Produto** | [`docs/slo.md`](docs/slo.md) | Metas (`p95 < 150 ms`, erro `< 1%`), pico `20 VUs`, thresholds k6 e [Ficha Enc. 16](docs/ficha-slo-enc16-preenchida.md). |
| **Relatório de Carga (k6)** | [`docs/carga-enc14.md`](docs/carga-enc14.md) | Pico real **`p95 = 61,51 ms`** (`0,00%` erro) vs. SLO `150 ms` + gargalo de estresse (`204,83 ms`) e hipóteses. |
| **Qualidade, Testes & CI** | [`docs/qualidade-e-testes.md`](docs/qualidade-e-testes.md) | **47 testes automatizados** (unit, integração, contrato API↔Worker, 9 vetores de isolamento, Fail-Closed e LGPD). |
| **Verificação de Segurança** | [`docs/seguranca.md`](docs/seguranca.md) | Checklist + **4 achados reais corrigidos** (IDOR/AuthZ, SSRF, CORS e Fail-Closed HMAC) + auditoria `5/5`. |
| **Defesa de Custo por Tenant (E4.4)** | [`docs/custo-por-tenant.md`](docs/custo-por-tenant.md) | **Memória de cálculo completa:** premissas, cotação PTAX dez/2026, decomposição R$/tenant, benchmark (DO vs. AWS vs. Tradicional), 3ª alternativa qualitativa e break-even. |
| **Apresentação Final (E4.5)** | [`docs/apresentacao_slides.md`](docs/apresentacao_slides.md) | 14 slides (10 min + arguição) + lições aprendidas: [Markdown](docs/apresentacao_slides.md), [HTML Interativo](docs/apresentacao_slides.html) e [PowerPoint (.pptx)](docs/Apresentacao_HardTrack_Solutions.pptx). |
| **Declaração de Uso de IA** | [`docs/uso-de-ia.md`](docs/uso-de-ia.md) | Transparência completa por artefato nas Etapas 2, 3 e 4. |

---

## Como Executar e Demonstrar (Etapa 4)

### 1. Pré-requisito de Segurança (Política Fail-Closed)
A API (`src/api/main.py`) **recusa subir** sem `HARDTRACK_SECRET_KEY` configurada (`>= 16` caracteres). Para execução direta via Uvicorn ou Docker Compose, copie `.env.example` para `.env` ou exporte a variável:

```bash
export HARDTRACK_SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')"
export HARDTRACK_ADMIN_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))')"
```

### 2. Abrir a Interface Web Nativa (Demo Completa: Tenant A B2C + Tenant B B2B + Lab de Segurança)
O inicializador `run_app.py` carrega `.env` automaticamente (ou gera uma chave CSPRNG efêmera em memória apenas para a sessão local de demo), popula os dois tenants e abre a interface:

```bash
.venv/bin/python run_app.py
# Interface Web: http://127.0.0.1:8000/app
# Swagger / API: http://127.0.0.1:8000/docs
```

### 3. Subir os 2 Serviços Separadamente ou via Docker Compose
```bash
# Opção A — Processos locais (com HARDTRACK_SECRET_KEY exportada)
.venv/bin/python -m uvicorn src.api.main:app --host 127.0.0.1 --port 8000
.venv/bin/python -m src.worker.runner --interval 60

# Opção B — Docker Compose (API + Worker)
docker compose up --build
```

### 4. Validar Qualidade, Segurança, Fail-Closed e Carga k6
```bash
# Suíte completa (47 testes automatizados)
.venv/bin/pytest -v

# Auditoria automatizada de segurança (5/5 checagens, incluindo Fail-Closed)
.venv/bin/python scripts/security_audit.py

# Comprovação ao vivo do Fail-Closed (DEVE falhar com RuntimeError)
HARDTRACK_SECRET_KEY="" .venv/bin/python -c "from fastapi.testclient import TestClient; from src.api.main import app; TestClient(app).__enter__()"

# Demonstração CLI de isolamento de silos + expurgo LGPD
.venv/bin/python scripts/demo_isolamento.py

# Demonstração controlada de que o pipeline falha quando um teste quebra
./scripts/demo_pipeline_fail.sh

# Teste de carga k6 (com a API rodando na porta 8000)
docker run --rm --network host -v "$(pwd)/tests/load:/scripts:ro" grafana/k6 run /scripts/carga.js
```

---

## Estrutura do Repositório

```text
├── .github/workflows/ci.yml  # Pipeline CI (6 estágios: testes, auditoria 5/5, demo e smoke Fail-Closed)
├── docker/                   # Dockerfiles dedicados para API e Worker (usuário não-root 1000:1000)
├── docs/                     # Toda a documentação consolidada (C4, ADRs 001–007, DDD, LGPD, SLO, k6, Custos e Slides)
├── scripts/                  # Auditoria de segurança, demo de isolamento e demo de falha no CI
├── src/
│   ├── core/                 # Config Fail-Closed, Segurança (HMAC/SSRF/Rate Limit), Modelos e Storage (Silos)
│   ├── api/                  # Serviço 01: FastAPI Gateway, AuthZ e Rotas (Tenants, Monitors, LGPD Export)
│   ├── worker/               # Serviço 02: Scraper resiliente, Notifier Telegram e Retenção LGPD 90d
│   └── web/                  # Interface Web Nativa Zero-Build (HTML5 / CSS3 / Vanilla JS)
├── storage/tenants/          # Silos físicos isolados por tenant (tenant_<id>.json · chmod 0o600)
├── tests/                    # Suíte Pytest (47 testes) + scripts de carga/estresse Grafana k6
├── docker-compose.yml        # Orquestração dos 2 serviços com validação obrigatória de secret
├── requirements.txt          # 28 dependências Python fixadas (==)
└── run_app.py                # Inicializador da demonstração interativa local
```

---

## Informações Acadêmicas

* **Instituição:** SETREM — Sociedade Educacional Três de Maio
* **Curso:** Engenharia de Computação (EC7)
* **Disciplina:** Arquitetura de Software SAAS (8512) · 2026-2
* **Professor:** Jonas Pacheco (`@jonasrpacheco86`)
* **Aluno:** Guilherme Machry (`@GuilhermeMachry`)
* **Tag de Entrega Final (Etapa 4):** `v1.0.0-etapa4`
