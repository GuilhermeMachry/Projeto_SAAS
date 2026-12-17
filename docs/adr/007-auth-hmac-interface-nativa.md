# ADR 007: Autenticação Stateless HMAC-SHA256 (Fail-Closed) e Interface Web Nativa Zero-Build

**Status:** Aprovado  
**Data:** 2026-11-24 *(consolidado com hardening Fail-Closed em 2026-12-17 — Etapa 4)*  
**Decisores:** Guilherme Machry  
**Componente Afetado:** Camada de Autenticação/Autorização (API Gateway) e Frontend (`src/web/`)  

---

## 1. Contexto

Na evolução da Etapa 2 para as Etapas 3 e 4, duas necessidades arquiteturais críticas emergiram durante a auditoria de segurança (`docs/seguranca.md`) e a preparação da demonstração multi-tenant ao vivo:

1. **Bloqueio Real de IDOR na API (Achado Crítico #1):** Apesar do isolamento físico em silos (`tenant_<id>.json`), qualquer cliente que adivinhasse um `tenant_id` podia acessar ou excluir dados de terceiros via API REST. Precisávamos de autenticação e autorização estritas por tenant com latência de verificação **< 1 ms** para preservar o SLO de **`p95 < 150 ms`** (`docs/slo.md`).
2. **Orçamento e Pegada de Memória Restritos:** A plataforma opera sobre uma base inicial de **50 tenants ativos** em ambiente enxuto (**1 GB RAM / 1 vCPU** em produção, custo-alvo **< R$ 1,00/tenant/mês** conforme [`docs/custo-por-tenant.md`](../custo-por-tenant.md), e **< 85 MB RAM** combinados da aplicação conforme [ADR 002](002-stack-python-tinydb.md)).
3. **Demonstração Interativa Multi-Tenant sem Dependência de Node.js:** A arquitetura preliminar da Etapa 1 previa um frontend em React, porém manter um segundo ecossistema de build (Node.js + npm + bundler Vite/Webpack) adicionaria **~250 MB a 400 MB** em `node_modules`, um terceiro container/servidor de frontend e maior fragilidade na execução local e no CI.
4. **Hardening Fail-Closed (Revisão Etapa 4):** O segredo de assinatura HMAC não pode depender de valor padrão hardcoded de desenvolvimento; caso `HARDTRACK_SECRET_KEY` esteja ausente ou curta (`< 16` caracteres), a API deve **recusar subir**.

---

## 2. Decisão

**Adotaremos autenticação e autorização stateless baseadas em tokens assinados com HMAC-SHA256 (`HS256`) implementados diretamente com a biblioteca padrão do Python (`hmac`, `hashlib`, `base64`) em modo Fail-Closed (recusando boot sem `HARDTRACK_SECRET_KEY`), combinados a uma Interface Web Nativa Zero-Build em HTML5, CSS3 e JavaScript puro (`src/web/`) servida diretamente pelo próprio Container API (FastAPI em `/app` e `/static`).**

---

## 3. Alternativas Descartadas

### Sobre Autenticação e Autorização:
* **Alternativa Descartada 1: Servidor de Identidade Externo (Keycloak / Auth0 / OAuth2 Dedicado)**  
  *Por que perdeu:* Um container Keycloak requer no mínimo **512 MB a 1 GB de RAM** dedicados apenas para a JVM + banco de dados próprio, violando o limite de memória do projeto (ADR 002) e elevando o custo de infraestrutura cloud em **R$ 120,00 a R$ 200,00/mês** (ou dependência de SaaS proprietário com lock-in em provedor de identidade). Para 50 tenants sem requisito de federação SAML/enterprise, é sobre-engenharia severa.
* **Alternativa Descartada 2: Sessões Stateful em Redis / Banco de Sessões**  
  *Por que perdeu:* Introduziria um novo container (Redis, **~100–250 MB RAM** e **R$ 80,00 a R$ 125,00/mês** gerenciado), violando o princípio de minimalismo já consolidado no ADR 004 e ADR 006 e adicionando um ponto único de falha na leitura de cada requisição HTTP.

### Sobre a Interface Web (Evolução em Relação ao Esboço C4 da Etapa 1):
* **Alternativa Descartada 3: SPA Separada em React + Vite + Node.js**  
  *Por que perdeu:* Embora citada inicialmente no rascunho de Containers da Etapa 1, uma SPA React exige runtime Node.js, gerenciamento de dezenas de pacotes npm (superfície adicional de vulnerabilidades na cadeia de suprimentos), etapa de build no CI e um serviço/container extra (Nginx/Node) apenas para servir 3 telas administrativas (B2C, B2B e Laboratório de Segurança).
* **Alternativa Descartada 4: Templates Server-Side com Jinja2 (Multi-Page Reload)**  
  *Por que perdeu:* Dificultaria a alternância instantânea sem reload entre os dois tenants (B2C e B2B), a visualização lado a lado dos dois silos em tempo real e a execução interativa das sondas HTTP de segurança (IDOR, Header Spoofing, SSRF, Path Traversal) com exibição imediata do payload JSON e da latência medida vs. SLO.

---

## 4. Consequências

### Positivas:
* **Zero Novas Dependências Externas:** Tanto o HMAC-SHA256 (`src/core/security.py`) quanto a SPA nativa (`src/web/`) não adicionaram nenhum pacote ao `requirements.txt` nem dependência Node.js, mantendo a superfície de ataque mínima.
* **Custo de Infraestrutura R$ 0,00 Adicional:** Sem servidor de identidade, sem Redis e sem container extra de frontend, a aplicação completa cabe no mesmo nó de **1 GB RAM** (**R$ 0,92/tenant/mês** na DigitalOcean — economia de **> R$ 200,00/mês** frente a Keycloak + Redis + CDN/Frontend separado).
* **Desempenho Compatível com o SLO:** Validação de token em tempo constante (`hmac.compare_digest`) executa em **< 0,2 ms**, permitindo atingir **`p95 = 61,51 ms`** sob 20 VUs no k6 (`docs/carga-enc14.md`) com AuthZ ativo em 100% das rotas.
* **Postura Fail-Closed Garantida:** Ao remover o fallback hardcoded em `src/core/config.py` e validar `HARDTRACK_SECRET_KEY` no `lifespan` do FastAPI, elimina-se o risco de deploy acidental com chave previsível de desenvolvimento.
* **Alinhamento Documentação ↔ Código:** O Diagrama C4 Nível 2 (`docs/c4/diagrama_nivel_2_containers.html`) e Nível 3 (`docs/c4/esboco_nivel_3_componentes.md`) foram atualizados para refletir fielmente a Interface Web Nativa em Vanilla JS e o módulo de AuthZ HMAC-SHA256.

### Negativas:
* **Revogação Imediata de Tokens (Trade-off Stateless):** Por ser stateless, um token comprometido permanece válido até expirar (`TOKEN_TTL_SECONDS = 86400s`, 24h) ou até a rotação da `HARDTRACK_SECRET_KEY`. Caso o produto escale para cenários corporativos com revogação instantânea por usuário, será necessário introduzir uma *denylist* curta em memória ou `token_version` no perfil do silo.
* **Manutenibilidade do Frontend em Alta Escala:** JavaScript puro sem framework de componentes funciona com excelência para o escopo atual (3 visões integradas), mas acima de ~15 telas complexas com estado altamente compartilhado exigiria migração futura para TypeScript + framework leve (ex.: Preact/React/Vue).
