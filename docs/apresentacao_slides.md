# Apresentação Final (Etapa 4) — HardTrack Solutions (14 Slides · 10 min + 5 min Arguição)

> **Formatos versionados em `docs/`:**
> - Roteiro em Markdown: [`docs/apresentacao_slides.md`](apresentacao_slides.md)
> - Apresentação Interativa Web (setas `←` / `→`): [`docs/apresentacao_slides.html`](apresentacao_slides.html)
> - PowerPoint (`.pptx`): [`docs/Apresentacao_HardTrack_Solutions.pptx`](Apresentacao_HardTrack_Solutions.pptx)

---

## Bloco 1 — Produto e Arquitetura (0–2 min)

### Slide 01 — Capa & Identificação
**HardTrack Solutions — Defesa Final (Etapa 4)**
*Plataforma SaaS Multi-Tenant de Inteligência de Preços e Alertas de Hardware em Tempo Real*
- **Stack Real:** Python / FastAPI + Interface Web Nativa (Vanilla JS) + Worker BeautifulSoup4 + Silos Físicos JSON (TinyDB)
- **Destaques:** `p95 = 61,51 ms` vs. SLO `150 ms` · `47 testes` no CI · Custo unitário `R$ 0,92/tenant/mês` · AuthZ HMAC-SHA256 Fail-Closed
- **Instituição:** SETREM · Engenharia de Computação (EC7) · Arquitetura de Software SAAS (8512) · 2026-2
- **Aluno:** Guilherme Machry · **Docente:** Prof. Jonas Pacheco

### Slide 02 — Problema, Personas (B2C / B2B) & Proposta de Valor
- **Problema:** Alta volatilidade de preços de hardware no Brasil (GPUs, CPUs, RAM, SSDs) e promoções relâmpago fragmentadas entre Kabum, Terabyte, Pichau e Amazon.
- **Tenant A — B2C Gamer (80% · 40 tenants):** 1 a 5 URLs, plano Freemium (`R$ 0,00`), checagem a cada 6h, alerta push Telegram `< 800 ms`, monetização por **Afiliados (2%)**.
- **Tenant B — B2B Oficina / Montadora (20% · 10 tenants):** 20 a 50 URLs, plano B2B Pro (`R$ 49,90/mês`), checagem a cada 30 min, cálculo de economia em lote e exportação CSV/JSON.

### Slide 03 — Arquitetura Consolidada (Modelo C4 Final · Níveis 1 e 2)
- **Evolução documentada (Etapa 1 → Etapa 4):** O esboço inicial citava React, PostgreSQL e Redis. Os ADRs 001–007 consolidaram uma arquitetura enxuta que cabe em **~85 MB RAM** (app) / **1 GB RAM** (VPS):
  1. **Interface Web Nativa (`src/web/`):** HTML5/CSS3/Vanilla JS zero-build servida pelo FastAPI em `/app` (ADR 007).
  2. **Serviço 01 — API REST Gateway (`FastAPI`):** AuthZ HMAC-SHA256 Fail-Closed, anti-SSRF, rate limit por tenant, portabilidade e expurgo LGPD (ADR 005/007).
  3. **Persistência — Silos Físicos (`TinyDB`):** `storage/tenants/tenant_<id>.json` (`chmod 0o600`, `RLock + flock`) — isolamento físico total (ADR 001).
  4. **Serviço 02 — Worker Autônomo (`Python`):** Scraping resiliente (timeout 5s, 3x Exponential Backoff, 0% crashes), retenção 90d e Telegram Bot API (ADR 003/004/006).

### Slide 04 — Evolução das Decisões Arquiteturais (ADRs 001–007 + DDD + LGPD)
| Etapa | Decisões & Marcos | Impacto Mensurável |
|---|---|---|
| **Etapa 1** | ADRs 001–004 (Silo JSON, Python/TinyDB, Telegram, Worker local) + C4 + LGPD | R$ 0,00 de SGBD/SMS · < 85 MB RAM |
| **Etapa 2** | ADRs 005–006 (2 serviços + estado em silos + retry exponencial) + DDD (3 contextos) | API `< 50 ms` isolada do scraping (`5–15 s`) · 0% crashes |
| **Etapa 3** | Suíte 44 testes, k6 vs. SLO, 3 achados de segurança corrigidos (AuthZ, SSRF, CORS) | `p95 = 61,51 ms` · 9 vetores de vazamento bloqueados |
| **Etapa 4** | **ADR 007** (HMAC + UI Nativa), **Fail-Closed** (`HARDTRACK_SECRET_KEY`), LGPD Art. 18, V (`GET /export`) + retenção 90d, C4 revisado e Memória de Custo | `47 testes` verdes · 5/5 auditoria · `R$ 0,92/tenant` |

---

## Bloco 2 — Demo ao Vivo: 2 Tenants & Erros Tratados (2–5 min)

### Slide 05 — Roteiro da Demonstração ao Vivo (`/app`)
1. **Tenant A (`joao_b2c` — B2C):** Visualização do silo `tenant_joao_b2c.json (0o600)`, cota `1/5 URLs`, simulação de queda de preço, disparo do Worker e preview do push Telegram com tag `?tag=hardtrack-20`.
2. **Tenant B (`techparts_b2b` — B2B):** Troca de perfil sem vazamento de dados, cota `50 URLs`, simulador de economia em lote (`10x`), tabela operacional e exportação CSV + Portabilidade LGPD JSON (`GET /export`).
3. **Onboarding & Expurgo Atômico (LGPD Art. 18):** Criação de tenant novo ao vivo, comprovação do silo isolado e exclusão definitiva sem impactar A ou B.

### Slide 06 — Cenários de Erro & Segurança Tratados ao Vivo (Degrau Alto)
- **IDOR Cross-Tenant (`HTTP 403`):** Token de `joao_b2c` tentando ler `/tenants/techparts_b2b/targets` ou `/export` → bloqueado.
- **Header Spoofing (`HTTP 403`):** Injeção de `X-Tenant-ID: techparts_b2b` divergente do `token.sub` → bloqueado.
- **Acesso Anônimo (`HTTP 401`) & SSRF (`HTTP 422`):** Bloqueio de `http://169.254.169.254/latest/meta-data/` e `../etc/passwd` (`HTTP 400`).
- **Cota do Plano (`HTTP 403`) & Fail-Closed no Boot:** B2C barrado na 6ª URL; API **recusa iniciar** (`RuntimeError`) se `HARDTRACK_SECRET_KEY` estiver ausente.

---

## Bloco 3 — Qualidade, Carga k6 vs. SLO e Segurança (5–7 min)

### Slide 07 — Pirâmide de Testes & Pipeline CI/CD (GitHub Actions)
- **47 testes automatizados (`pytest -v` em < 0,4 s):**
  - 16 Unitários (HMAC, 9 vetores SSRF, parser BRL, afiliados, cotas, rate limiter)
  - 3 Resiliência do Worker (timeout/5xx sem crash)
  - 7 Integração API & LGPD (CRUD, `PATCH`, `/scan`, `GET /export`, retenção 90d, `DELETE`)
  - 1 Contrato Ponta a Ponta (`API → Silo → Worker → Silo → API`)
  - 8 Isolamento Multi-Vetor (9 vetores, `chmod 0o600`, Noisy Neighbor `429` vs `200`)
  - 12 Segurança & Hardening (AuthZ, Hijacking `409`, Fail-Closed boot, CORS/headers)
- **Auditoria Estática CI (`scripts/security_audit.py`):** **5/5** verificações + smoke test Fail-Closed.

### Slide 08 — SLO Declarado vs. Teste de Carga Real (`grafana/k6`)
*Cenário de Pico (`tests/load/carga.js`): **20 VUs** autenticados (15 B2C + 5 B2B) = 40% da base de 50 tenants em Black Friday / Drop de GPU.*

| Métrica (SLI) | SLO (`docs/slo.md`) | Medido no k6 | Margem | Status |
|---|---:|---:|---:|:---:|
| **Latência p95 Geral** | `< 150,00 ms` | **`61,51 ms`** | `-59%` | PASSOU |
| **Latência p95 `POST /targets`** | `< 150,00 ms` | **`66,56 ms`** | `-56%` | PASSOU |
| **Taxa de Erro (`http_req_failed`)** | `< 1,00%` | **`0,00%`** (`0/4.942`) | Zero erros | PASSOU |
| **Vazão Sustentada** | *(ref.)* | **`139,83 req/s`** | `100%` checks | ESTÁVEL |

### Slide 09 — Estresse e Gargalo Real Identificado (`estresse_gargalo.js`)
- **Ensaio de Estresse:** 40 VUs escrevendo simultaneamente no **mesmo silo B2B** (`RATE_LIMIT_RPM=0`).
- **Resultado:** `p95` saltou de `61,51 ms` para **`204,83 ms`** (violou o SLO de `150 ms`), mantendo **`0,00%` de erro** e **0 corrupções de JSON** graças ao lock `RLock + fcntl.flock`.
- **Causa Raiz:** Reescrita integral do JSON (`indent=2`) pelo TinyDB a cada escrita serializada no mesmo arquivo.
- **Hipóteses Concretas de Correção:**
  1. **Curto prazo (R$ 0,00):** Remover `indent=2`, mover `history` para **NDJSON append-only** e usar Read-Write Lock (ganho estimado de 40%–60% no p95).
  2. **Escala Enterprise:** Migrar silos quentes B2B para armazenamento embarcado com WAL/MVCC (LMDB/RocksDB), preservando o isolamento físico.

---

## Bloco 4 — Defesa de Custo Unitário & Lições Aprendidas (7–10 min)

### Slide 10 — Memória de Cálculo: Custo Decomposto por Tenant (50 Tenants)
*Cotação dez/2026: PTAX BCB `US$ 1,00 = R$ 5,75` + IOF `3,38%` · Provedor Escolhido: DigitalOcean Basic Droplet (1 vCPU · 1 GB RAM · 25 GB SSD).*

| Item Decomposto | Mensal (R$) | / Tenant (Média) |
|---|---:|---:|
| Computação + 25 GB SSD + 1 TB Transfer (`US$ 6,00`) | R$ 34,50 | R$ 0,69 |
| Backup Offsite Semanal Automatizado (`US$ 1,20`) | R$ 6,90 | R$ 0,14 |
| IOF (3,38% sobre fatura USD) + Domínio `.com.br` | R$ 4,73 | R$ 0,09 |
| Banco (Silos JSON), Telegram, HMAC/SPA, CI/CD | R$ 0,00 | R$ 0,00 |
| **TOTAL (50 tenants: 40 B2C + 10 B2B)** | **R$ 46,13** | **R$ 0,92 / tenant** |

- **Rateio Ponderado por Carga de Scraping (`446.400 reqs/mês`):**
  - **Tenant B2C** (3,23% do scraping): **R$ 0,30 / mês**
  - **Tenant B2B** (96,77% do scraping): **R$ 3,40 / mês**

### Slide 11 — Benchmark Numérico de Provedores e Arquiteturas
| Alternativa (50 Tenants · c/ Backup, IPv4, IOF e Domínio) | Total / Mês | Custo / Tenant | Diferença |
|---|---:|---:|---:|
| **DigitalOcean Basic 1 GB (Escolhida)** | **R$ 46,13** | **R$ 0,92** | Base |
| **AWS Lightsail Micro (`us-east-1`, US$ 5 + snap)** | R$ 36,03 | R$ 0,72 | `-22%` *(RTT maior p/ BR)* |
| **AWS EC2 `t4g.micro` (`sa-east-1` + EBS + IPv4 + Egress)** | R$ 105,93 | R$ 2,12 | `+130%` *(IPv4 US$ 3,65 extra)* |
| **Arquitetura Tradicional Descartada (EC2 + RDS + Redis + Keycloak)** | ~R$ 540,00 | R$ 10,80 | **+1.074%** *(economia de 91,5%)* |

### Slide 12 — 3ª Alternativa Qualitativa & Curva de Escala
- **Análise Qualitativa — Hetzner Cloud vs. Serverless (AWS Lambda + DynamoDB):**
  - **Vendor Lock-in:** Docker Compose + Silos JSON migram entre VPS em `< 15 min` (`rsync`), enquanto Lambda + DynamoDB criam alto lock-in de SDK e schema.
  - **Variação de Preço:** Hetzner aplicou reajustes em 2026 por alta global de hardware; Serverless tem risco de *bill shock* em loops de scraping.
  - **Geo-Blocking & LGPD (Art. 33):** IPs europeus sofrem mais bloqueio WAF em e-commerces BR; arquitetura portável permite migrar para nuvem nacional em BRL (ex.: Magalu Cloud) sem reescrita.
- **Curva de Escala:** `50 tenants` = **R$ 0,92** → `250 tenants` (2 GB VPS) = **R$ 0,53 (-42%)** → `1.000 tenants` (2× VPS + proxies BR) = **R$ 0,41 (-55%)**.

### Slide 13 — Unit Economics, Precificação & Break-Even
- **Plano B2B Pro:** **R$ 49,90 / mês** vs. custo ponderado **R$ 3,40** → **Margem Bruta Unitária = 93,2%** (`+R$ 46,50`).
- **Plano B2C Freemium:** **R$ 0,00** assinatura + **~R$ 3,60/mês** esperado em Afiliados (ticket R$ 1.800 × 2% × 10% conv.) vs. custo **R$ 0,30**.
- **Break-Even da Infraestrutura MVP (`R$ 46,13`):** **Apenas 1 cliente B2B Pro pagante (`R$ 49,90`) paga toda a plataforma (50 tenants)!**
- **Projeção Base MVP (10 B2B + 40 B2C):** Receita `R$ 643,00/mês` vs. Custo `R$ 46,13/mês` → **Margem Bruta Consolidada = 92,8%**.

### Slide 14 — Lições Aprendidas Acionáveis & Entrega Final
1. **Isolamento físico sem AuthZ não fecha a porta:** Na Etapa 2 o silo protegia o disco, mas a API estava aberta a IDOR; na Etapa 3/4, HMAC-SHA256 + **Fail-Closed no boot** fecharam o ciclo.
2. **Documentação viva evita contradições:** Manter C4, ADRs (até o **ADR 007**) e código sincronizados eliminou a divergência do esboço inicial (React/Postgres/Redis vs. Vanilla JS/TinyDB).
3. **Teste de carga encontra gargalos reais antes da produção:** Medir `61,51 ms` no pico validou o SLO, enquanto o estresse (`204,83 ms` em 1 silo) expôs exatamente onde otimizar (`NDJSON` + RW-Lock).
4. **Simplicidade arquitetural gera margem real:** Evitar sobre-engenharia (Keycloak, RDS, Kafka) cortou o custo unitário em **91,5%**, viabilizando break-even no 1º cliente B2B.

- **Repositório & Tag:** `v1.0.0-etapa4` · CI Verde (`47 testes` + `5/5` auditoria) · **Obrigado! Aberto à arguição.**
