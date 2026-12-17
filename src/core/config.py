"""Configurações globais e variáveis de ambiente do sistema."""

import os
from pathlib import Path
from typing import List

# Diretórios base
BASE_DIR = Path(__file__).resolve().parent.parent.parent
STORAGE_DIR = Path(os.getenv("STORAGE_DIR", BASE_DIR / "storage" / "tenants"))

# Garantir existência do diretório de armazenamento
STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# Ambiente de execução ("development", "test", "production")
HARDTRACK_ENV = os.getenv("HARDTRACK_ENV", "development").lower()

# Segurança, Autenticação e Autorização (Fail-Closed: sem segredo hardcoded em código)
# A API recusa subir se HARDTRACK_SECRET_KEY estiver ausente ou curta (< 16 caracteres).
# Gere chaves fortes com: python3 -c "import secrets; print(secrets.token_urlsafe(48))"
HARDTRACK_SECRET_KEY = os.getenv("HARDTRACK_SECRET_KEY", "").strip()
HARDTRACK_ADMIN_KEY = os.getenv("HARDTRACK_ADMIN_KEY", "").strip()
MIN_SECRET_KEY_LENGTH = 16
TOKEN_TTL_SECONDS = int(os.getenv("TOKEN_TTL_SECONDS", "86400"))  # 24h

# Política de retenção cronológica LGPD (expurgo automático de histórico > 90 dias)
HISTORY_RETENTION_DAYS = int(os.getenv("HISTORY_RETENTION_DAYS", "90"))


def get_hmac_secret_key() -> str:
    """Retorna a chave HMAC-SHA256 configurada no ambiente, recusando operar sem chave válida."""
    key = os.getenv("HARDTRACK_SECRET_KEY", HARDTRACK_SECRET_KEY).strip()
    if not key:
        raise RuntimeError(
            "ERRO DE SEGURANÇA (Fail-Closed): Variável de ambiente 'HARDTRACK_SECRET_KEY' "
            "não configurada. A API recusa iniciar sem uma chave HMAC explícita. "
            "Defina HARDTRACK_SECRET_KEY (>= 16 caracteres) antes de subir o serviço."
        )
    if len(key) < MIN_SECRET_KEY_LENGTH:
        raise RuntimeError(
            f"ERRO DE SEGURANÇA (Fail-Closed): 'HARDTRACK_SECRET_KEY' deve possuir ao menos "
            f"{MIN_SECRET_KEY_LENGTH} caracteres (recebido: {len(key)})."
        )
    return key


def get_admin_key() -> str:
    """Retorna a chave administrativa configurada no ambiente (ou string vazia se desabilitada)."""
    return os.getenv("HARDTRACK_ADMIN_KEY", HARDTRACK_ADMIN_KEY).strip()


def validate_security_config() -> None:
    """Valida configurações críticas de segurança no boot do serviço (Fail-Closed)."""
    get_hmac_secret_key()

# CORS — Restringe origens permitidas (evita wildcard '*' com allow_credentials=True)
_raw_cors = os.getenv(
    "CORS_ALLOWED_ORIGINS",
    "http://localhost:8000,http://127.0.0.1:8000,http://localhost:3000,http://127.0.0.1:3000",
)
CORS_ALLOWED_ORIGINS: List[str] = [o.strip() for o in _raw_cors.split(",") if o.strip()]

# Rate Limiting por Tenant (proteção contra Noisy Neighbor -> HTTP 429)
RATE_LIMIT_RPM = int(os.getenv("RATE_LIMIT_RPM", "1200"))

# Cotas por plano de Tenant (alinhado com docs/visao.md)
B2C_MAX_TARGETS = int(os.getenv("B2C_MAX_TARGETS", "5"))
B2B_MAX_TARGETS = int(os.getenv("B2B_MAX_TARGETS", "50"))

# Permissão de URLs simuladas (mock:// / test://) para testes determinísticos e demo local
ALLOW_MOCK_URLS = os.getenv("ALLOW_MOCK_URLS", "true").lower() in ("true", "1", "yes")

# Parâmetros de Scraping e Resiliência
SCRAPER_TIMEOUT_SECONDS = float(os.getenv("SCRAPER_TIMEOUT_SECONDS", "5.0"))
SCRAPER_MAX_RETRIES = int(os.getenv("SCRAPER_MAX_RETRIES", "3"))
DEFAULT_USER_AGENT = os.getenv(
    "DEFAULT_USER_AGENT",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36 HardTrackBot/1.0",
)

# Parâmetros de Notificação e Telegram
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
TELEGRAM_MOCK_MODE = os.getenv("TELEGRAM_MOCK_MODE", "true").lower() in ("true", "1", "yes")

# Parâmetros de Negócio e Monetização
AFFILIATE_TAG = os.getenv("AFFILIATE_TAG", "hardtrack-20")

# Intervalo padrão do loop do Worker (em segundos)
WORKER_POLL_INTERVAL_SECONDS = int(os.getenv("WORKER_POLL_INTERVAL_SECONDS", "60"))
