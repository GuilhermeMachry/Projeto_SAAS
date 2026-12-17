# Memória de Cálculo — Custo Unitário por Tenant & Unit Economics (Etapa 4.4)

**Disciplina:** Arquitetura de Software SAAS (8512) · EC7 · SETREM 2026-2  
**Projeto:** HardTrack Solutions — Plataforma SaaS Multi-Tenant de Monitoramento de Hardware  
**Entregável:** Etapa 4.4 — Defesa de Custo (Premissas + Cotação + Decomposição + Benchmark + 3ª Alternativa)  
**Data da Cotação:** Dezembro / 2026  
**Responsável:** Guilherme Machry  

---

## 1. Premissas de Volumetria, Carga e Consumo de Recursos

Todas as premissas abaixo derivam diretamente das decisões registradas nas Etapas 1, 2 e 3 ([ADR 001](adr/001-tenancy-silo-json.md), [ADR 002](adr/002-stack-python-tinydb.md), [ADR 003](adr/003-notificacoes-telegram.md), [ADR 007](adr/007-auth-hmac-interface-nativa.md), [`docs/slo.md`](slo.md) e [`docs/carga-enc14.md`](carga-enc14.md)):

| Parâmetro | Premissa Adotada | Origem / Justificativa |
|---|---|---|
| **Base Inicial (MVP)** | **50 tenants ativos** (40 B2C + 10 B2B) | Base oficial definida no ADR 001 e validada no pico k6 (`docs/slo.md`). |
| **Perfil B2C Freemium (80%)** | 40 tenants · média **3 URLs/tenant** (cota máx. 5) · 4 ciclos/dia (a cada 6h) | `40 × 3 × 4 = 480` checagens/dia → **14.400 checagens/mês** (`3,23%` do scraping). |
| **Perfil B2B Pro (20%)** | 10 tenants · média **30 URLs/tenant** (cota máx. 50) · 48 ciclos/dia (a cada 30 min) | `10 × 30 × 48 = 14.400` checagens/dia → **432.000 checagens/mês** (`96,77%` do scraping). |
| **Volume Total de Scraping** | **14.880 requisições/dia** (**446.400 reqs/mês**) | Média contínua de `0,17 req/s`, com pico validado em `139,83 req/s` (`p95 = 61,51 ms` no k6). |
| **Pico Simultâneo (SLO)** | **20 VUs** (15 B2C + 5 B2B) em Black Friday / Drop de GPU | `docs/slo.md`: `p95 < 150 ms` e taxa de erro `< 1%`. |
| **Pegada de Memória (RAM)** | **~345 MB totais** (API `55 MB` + Worker `30 MB` + Linux/Docker/TLS `260 MB`) | ADR 002 + ADR 004 + ADR 007 (sem PostgreSQL, Redis, Node.js ou Keycloak). Cabe em **1 GB RAM** com 65% de folga. |
| **Armazenamento (Silos JSON)** | B2C `~35 KB/silo` (`1,4 MB`) + B2B `~280 KB/silo` (`2,8 MB`) + imagens/logs (`< 1,5 GB`) | ADR 001 + política LGPD de retenção de 90 dias (`purge_expired_history`). Usa `< 6%` de um disco SSD de 25 GB. |
| **Tráfego de Rede (Mensal)** | ~51 GB/mês entrada (HTML lojas) + **~4 GB/mês saída (Egress)** | API JSON + requisições HTTP de scraping + webhooks Telegram. |
| **Câmbio de Referência** | **US$ 1,00 = R$ 5,75** + **IOF 3,38%** (destacado em linha própria) | Cotação comercial PTAX/BCB de 16–17/12/2026 (`R$ 5,72`–`R$ 5,77`). |

---

## 2. Decomposição do Custo Mensal — Arquitetura Escolhida (Produção Enxuta)

Embora o ambiente de desenvolvimento acadêmico rode localmente em notebook Linux a **R$ 0,00/mês** (ADR 004), para operar o HardTrack Solutions 24×7 em produção com SLA comercial (`99,5%` no plano B2B), a arquitetura escolhida utiliza **Docker Compose (API + Worker + Silos JSON)** em um nó **DigitalOcean Basic Droplet (1 vCPU, 1 GB RAM, 25 GB SSD, 1.000 GiB transfer)**.

### 2.1. Decomposição Linha a Linha (50 Tenants Ativos)

| Componente de Custo | Especificação / Provedor | Preço em USD | Custo Mensal (R$) | % do Total | Custo por Tenant (Média 50) |
|---|---|---:|---:|---:|---:|
| **1. Computação + Disco SSD** | DigitalOcean Basic Droplet (1 vCPU · 1 GB RAM · 25 GB SSD) | US$ 6,00 | R$ 34,50 | 74,79% | R$ 0,690 |
| **2. Backup Offsite Automatizado** | DigitalOcean Automated Backups (20% do Droplet, snapshots semanais) | US$ 1,20 | R$ 6,90 | 14,96% | R$ 0,138 |
| **3. Tráfego de Rede (Egress)** | 1.000 GiB/mês incluídos no Droplet (uso real: ~4 GB/mês) | US$ 0,00 | R$ 0,00 | 0,00% | R$ 0,000 |
| **4. Banco de Dados / Persistência** | Silos físicos JSON / TinyDB no volume SSD local (ADR 001) | US$ 0,00 | R$ 0,00 | 0,00% | R$ 0,000 |
| **5. Mensageria / Push Alerts** | Telegram Bot API via HTTPS POST (ADR 003) | US$ 0,00 | R$ 0,00 | 0,00% | R$ 0,000 |
| **6. Autenticação & Frontend** | AuthZ HMAC-SHA256 + Interface Web Nativa no FastAPI (ADR 007) | US$ 0,00 | R$ 0,00 | 0,00% | R$ 0,000 |
| **7. CI/CD & Monitoramento** | GitHub Actions Free (2.000 min/mês) + UptimeRobot Free (5 min) | US$ 0,00 | R$ 0,00 | 0,00% | R$ 0,000 |
| **8. Encargos Cambiais (IOF)** | IOF `3,38%` sobre fatura internacional (`US$ 7,20 = R$ 41,40`) | — | R$ 1,40 | 3,03% | R$ 0,028 |
| **9. Domínio + Certificado TLS** | Registro.br `.com.br` (`R$ 40,00 / 12 meses`) + Let's Encrypt (`R$ 0,00`) | — | R$ 3,33 | 7,22% | R$ 0,067 |
| **TOTAL MENSAL (50 tenants)** | **Infraestrutura completa em produção 24×7** | **US$ 7,20 + BRL** | **R$ 46,13** | **100,00%** | **R$ 0,92 / tenant** |

> **Custo Unitário Médio Simples (MVP — 50 tenants):** `R$ 46,13 ÷ 50` = **R$ 0,92 / tenant / mês**.

---

### 2.2. Rateio Ponderado por Perfil de Tenant (B2C vs. B2B)

Como um cliente **B2B Pro** executa **120× mais checagens** por mês (`43.200`) do que um cliente **B2C Freemium** (`360`), a média simples mascara o custo real de servir cada plano. Decompondo o custo total de **R$ 46,13/mês** em:
- **Parcela Fixa por Conta (`30%` = R$ 13,84/mês):** domínio, overhead de SO/API, backups de base e espaço mínimo de silo → rateio igualitário entre os 50 tenants (`R$ 13,84 ÷ 50 = R$ 0,2768/tenant`).
- **Parcela Variável de Computação & Scraping (`70%` = R$ 32,29/mês):** proporcional às `446.400` checagens mensais (`R$ 0,00007233` por checagem).

| Perfil de Tenant | Qtd. | Checagens / Mês / Tenant | % do Scraping | Parcela Fixa / Tenant | Parcela Variável / Tenant | **Custo Unitário Real / Mês** | Subtotal do Grupo |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Tenant A — B2C Freemium** | 40 | 360 | 3,23% | R$ 0,2768 | R$ 0,0260 | **R$ 0,30 / mês** | R$ 12,11 |
| **Tenant B — B2B Pro** | 10 | 43.200 | 96,77% | R$ 0,2768 | R$ 3,1248 | **R$ 3,40 / mês** | R$ 34,02 |
| **Consolidado** | **50** | **8.928 (média)** | **100,00%** | **R$ 13,84** | **R$ 32,29** | **R$ 0,92 (média)** | **R$ 46,13** |

---

## 3. Benchmark Numérico Comparativo entre Provedores e Arquiteturas

Para validar a competitividade econômica da arquitetura escolhida, comparamos **3 cenários numéricos** equivalentes para a mesma base de **50 tenants** (todos incluindo backup, IPv4 público, IOF `3,38%` e domínio `.com.br` de `R$ 3,33/mês`):

| Item Decomposto | **Opção 1 (Escolhida)**<br>DigitalOcean Basic Droplet<br>*(1 vCPU · 1 GB · 25 GB SSD)* | **Opção 2A (Benchmark AWS BR)**<br>AWS EC2 `t4g.micro` (`sa-east-1`)<br>*(2 vCPU Arm · 1 GB · EBS 25 GB)* | **Opção 2B (Benchmark AWS US)**<br>AWS Lightsail Micro (`us-east-1`)<br>*(2 vCPU · 1 GB · 40 GB SSD)* | **Referência Descartada (ADRs)**<br>AWS Tradicional (EC2 + RDS + Redis + Keycloak) |
|---|---:|---:|---:|---:|
| Computação (730h/mês) | R$ 34,50 *(US$ 6,00)* | R$ 56,24 *(US$ 9,78)* | R$ 28,75 *(US$ 5,00)* | R$ 138,00 *(EC2 `t3.small`)* |
| Armazenamento (SSD/EBS) | R$ 0,00 *(incluso 25 GB)* | R$ 13,80 *(EBS gp3 25 GB)* | R$ 0,00 *(incluso 40 GB)* | R$ 280,00 *(RDS + ElastiCache)* |
| Backup / Snapshots | R$ 6,90 *(US$ 1,20)* | R$ 3,91 *(US$ 0,68)* | R$ 2,88 *(US$ 0,50)* | R$ 24,00 *(Snapshots)* |
| IPv4 Público & Rede Egress | R$ 0,00 *(incluso 1 TB)* | R$ 25,30 *(IPv4 US$ 3,65 + Egress)* | R$ 0,00 *(incluso 2 TB)* | R$ 94,67 *(Worker + IPv4 + NAT)* |
| IOF (3,38%) + Domínio `.com.br` | R$ 4,73 | R$ 6,68 | R$ 4,40 | R$ 3,33 *(já incluso BRL)* |
| **Total Mensal (50 tenants)** | **R$ 46,13** | **R$ 105,93** | **R$ 36,03** | **~R$ 540,00** |
| **Custo Médio / Tenant / Mês** | **R$ 0,92** | **R$ 2,12** *(+130%)* | **R$ 0,72** *(-22%)* | **R$ 10,80** *(+1.074%)* |
| **Custo B2B Ponderado / Mês** | **R$ 3,40** | **R$ 7,81** | **R$ 2,66** | **~R$ 39,80** |

### Síntese do Benchmark Numérico
1. **Impacto Direto das Decisões Arquiteturais (ADRs 001, 003, 004, 006 e 007):** Eliminar RDS PostgreSQL, Redis, broker de filas e Keycloak reduziu o custo unitário de **R$ 10,80/tenant** para **R$ 0,92/tenant** — uma **economia estrutural de 91,5%** (`R$ 493,87/mês` economizados).
2. **DigitalOcean vs. AWS EC2 `sa-east-1`:** Na AWS São Paulo, itens "ocultos" cobrados à parte (EBS `gp3` + taxa de IPv4 público de `US$ 3,65/mês` + egress a `US$ 0,15/GB`) mais que dobram a fatura (`+130%`) para a mesma capacidade de RAM.
3. **DigitalOcean vs. AWS Lightsail (`us-east-1`):** O Lightsail é `R$ 10,10/mês` mais barato, mas não oferece a mesma simplicidade de backups/networking flexível e, na região `us-east-1`, eleva o RTT até lojas brasileiras (~125 ms vs. ~15 ms em SP). A DigitalOcean oferece melhor previsibilidade de fatura e facilidade de migração por Docker Compose.

---

## 4. Terceira Alternativa de Provedor — Análise Qualitativa (Lock-in, Preço e Riscos)

Além do benchmark numérico acima (DigitalOcean vs. AWS), avaliamos qualitativamente uma **terceira via**: **Hetzner Cloud (VPS EU/US)** contrastada com **Serverless Gerenciado (AWS Lambda + API Gateway + DynamoDB)** e **Nuvem Nacional (Magalu Cloud)**:

| Critério Qualitativo | **Hetzner Cloud (`CX23` EU / `CPX` US)** | **Serverless (AWS Lambda + DynamoDB)** | **DigitalOcean (Escolhida — Docker Compose)** |
|---|---|---|---|
| **Vendor Lock-in** | **Muito Baixo.** Linux + Docker padrão; migração de todos os silos `tenant_*.json` via `rsync` leva `< 15 min`. | **Alto.** Exige reescrever API, Worker, persistência (de TinyDB para DynamoDB) e agendador (EventBridge); migrar fora da AWS custa semanas de engenharia. | **Muito Baixo.** Contêineres padronizados (`docker-compose.yml`), 100% portáveis para qualquer VPS ou cluster Kubernetes. |
| **Variação / Previsibilidade de Preço** | **Risco Moderado.** Apesar da excelente relação RAM/€ (`~€5,49/mês` na EU), a Hetzner promoveu **reajustes relevantes em 2026** na linha `CPX/CX` por aumento global de custo de hardware, além de cobrar IPv4 extra (`€0,50`) e sobretaxa significativa nos EUA (`$17+`). | **Risco de Pico (Bill Shock).** Barato em baixa demanda, mas um loop mal configurado de scraping ou ataque DDoS pode gerar cobrança imprevisível por invocação/WCU. | **Alta Previsibilidade.** Teto mensal fixo (`US$ 7,20`), sem cobranças surpresa por requisições ou IOPS. |
| **Exposição Cambial** | Faturamento em **EUR** (ou USD nos EUA) + IOF. | Faturamento em **USD** + IOF. | Faturamento em **USD** + IOF (uma alta do dólar de `R$ 5,75` → `R$ 6,50` adiciona apenas `R$ 5,58/mês`, absorvido pela margem). |
| **Geo-Blocking & LGPD (Art. 33)** | **Ponto de Atenção.** IPs de datacenters europeus sofrem maior bloqueio WAF/Cloudflare em e-commerces brasileiros (Kabum/Pichau/Terabyte) e configuram transferência internacional de dados sob a LGPD. | Região `sa-east-1` resolve residência no Brasil, mas eleva o preço das requisições em `~40%` frente a `us-east-1`. | Permite migração transparente para região brasileira (ex.: **Magalu Cloud** em BRL) quando a receita B2B justificar residência 100% nacional. |

**Conclusão Qualitativa:** A arquitetura containerizada com silos em disco mantém **lock-in mínimo**, permitindo começar na DigitalOcean (`R$ 0,92/tenant`) e migrar sem reescrever uma linha de código para **Magalu Cloud / AWS `sa-east-1`** caso requisitos contratuais B2B ou bloqueios geo-IP exijam presença física no Brasil.

---

## 5. Curva de Escala (50 → 250 → 1.000 Tenants)

| Faixa de Escala | Composição | Topologia de Infraestrutura | Custo Mensal Total (R$) | Custo Médio / Tenant | Custo B2B Ponderado | Ganho de Escala |
|---|---|---|---:|---:|---:|---:|
| **50 tenants (MVP)** | 40 B2C + 10 B2B | 1× Droplet 1 GB / 1 vCPU + Backup + Domínio | **R$ 46,13** | **R$ 0,92** | **R$ 3,40** | Base (`100%`) |
| **250 tenants (Crescimento)** | 200 B2C + 50 B2B | 1× Droplet 2 GB / 2 vCPU (`US$ 18`) + Backup (`US$ 3,60`) + Domínio | **R$ 131,73** | **R$ 0,53** | **R$ 1,94** | **-42,4%** |
| **1.000 tenants (Escala)** | 800 B2C + 200 B2B | 2× Droplets 2 GB (API + Worker separados, `US$ 36`) + Backups (`US$ 7,20`) + Pool de proxies BR p/ scraping (`US$ 25`) + Domínio | **R$ 410,98** | **R$ 0,41** | **R$ 1,51** | **-55,4%** |

> **Nota de Evolução Técnica (ligação com o Gargalo k6 de `docs/carga-enc14.md`):** Ao cruzar a barreira de 250–500 tenants (ou > 40 escritas concorrentes no mesmo silo B2B, onde o estresse k6 mediu `p95 = 204,83 ms`), aplica-se a **Hipótese 1** (histórico em NDJSON append-only + remoção de `indent=2`, custo **R$ 0,00**) antes de precisar escalar verticalmente o servidor.

---

## 6. Unit Economics, Precificação Sugerida e Break-Even

Cruzando os custos unitários apurados com o modelo de monetização de [`docs/visao.md`](visao.md):

| Plano / Fonte de Receita | Preço / Receita Unitária | Custo Unitário | Margem Bruta Unitária | Papel Estratégico |
|---|---:|---:|---:|---|
| **B2C Freemium** (até 5 URLs) | R$ 0,00 (assinatura) + **~R$ 3,60/mês** estimado em Afiliados *(10% conversão/mês × ticket R$ 1.800 × comissão 2%)* | **R$ 0,30** | **+R$ 3,30 (91,7%)** | Aquisição orgânica, tráfego de afiliados e boca a boca para oficinas locais. |
| **B2B Pro — Oficinas** (até 50 URLs, ciclo 30 min, CSV/JSON) | **R$ 49,90 / mês** | **R$ 3,40** | **+R$ 46,50 (93,2%)** | Receita recorrente previsível (MRR) que financia toda a operação. |

### Ponto de Equilíbrio (Break-Even) e Projeção Mensal (Base MVP = 50 Tenants)
- **Break-Even de Infraestrutura:** `R$ 46,13 ÷ R$ 49,90 = 0,92` → **Apenas 1 (um) cliente B2B Pro pagante já paga 100% da infraestrutura mensal para todos os 50 tenants!**
- **Projeção Conservadora (40 B2C + 10 B2B):**
  - Receita Recorrente B2B (MRR): `10 × R$ 49,90` = **R$ 499,00/mês**
  - Receita de Afiliados B2C (4 conversões/mês × R$ 1.800 × 2%): **R$ 144,00/mês**
  - **Receita Bruta Total:** **R$ 643,00/mês**
  - **Custo Total de Infraestrutura:** **R$ 46,13/mês**
  - **Resultado Operacional Bruto (Margem):** **R$ 596,87/mês (`92,8%`)** — folga ampla para absorver taxas de gateway de pagamento (~4%), impostos (Simples Nacional ~6%) e expansão futura.
