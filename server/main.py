"""Meevi landing: static site + FastAPI application handler.

Security model
--------------
* The site is static; the only dynamic endpoint is POST /api/apply.
* No cookies, sessions or authentication exist, so CSRF is handled by requiring a
  JSON body, checking Origin/Referer/Sec-Fetch-Site for browser requests and
  never emitting CORS headers.
* Strict CSP (no inline scripts/styles, Trusted Types), HSTS, frame denial,
  no-referrer and other hardening headers are applied to every response.
* The handler validates all input again, reads the body with a hard size limit,
  rejects duplicate JSON keys, applies a honeypot, an attempt limit, a per-IP
  limit and a global limit, then forwards an HTML-escaped message to Telegram.
* The bot token is read from the environment only and is never logged: httpx
  request logging is silenced and Telegram redirects are not followed.
"""
from __future__ import annotations

import asyncio
import html
import ipaddress
import json
import logging
import math
import mimetypes
import os
import re
import time
import unicodedata
from collections import defaultdict, deque
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

ROOT = Path(__file__).resolve().parent.parent
SITE_DIR = ROOT / "site"
load_dotenv(ROOT / ".env")
# Windows registries sometimes miss modern font MIME types; set them explicitly.
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/woff", ".woff")
mimetypes.add_type("image/svg+xml", ".svg")

LOG = logging.getLogger("meevi")
logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"), format="%(asctime)s %(levelname)s %(name)s: %(message)s")
# httpx logs full request URLs at INFO, which would expose the bot token. Keep both quiet.
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)

MAX_BODY_BYTES = 16 * 1024
MAX_EVENT_DAYS_AHEAD = 1830
ALLOWED_SCALES = ("up_to_100", "100_300", "300_1000", "over_1000", "unknown")
ALLOWED_PLANS = ("start", "forum", "agency")
LOOPBACK_HOSTS = {"127.0.0.1", "localhost", "::1"}

TOKEN_RE = re.compile(r"^\d+:[A-Za-z0-9_-]+$")
CHAT_ID_RE = re.compile(r"^(-?\d{5,20}|@[A-Za-z][A-Za-z0-9_]{4,31})$")
PHONE_RE = re.compile(r"^\+?[0-9][0-9\s\-()]{8,}$", re.ASCII)
TELEGRAM_RE = re.compile(r"^@?[A-Za-z][A-Za-z0-9_]{4,31}$")
URL_RE = re.compile(r"(?:https?://|www\.|t\.me/|telegram\.me/)", re.IGNORECASE)
INVISIBLE_RE = re.compile("[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]")
SPACE_RE = re.compile(r"\s+")

CSP = (
    "default-src 'none'; "
    "script-src 'self'; "
    "style-src 'self'; "
    "img-src 'self'; "
    "font-src 'self'; "
    "connect-src 'self'; "
    "manifest-src 'self'; "
    "base-uri 'none'; "
    "form-action 'self'; "
    "frame-ancestors 'none'; "
    "frame-src 'none'; "
    "child-src 'none'; "
    "worker-src 'none'; "
    "object-src 'none'; "
    "media-src 'none'; "
    "require-trusted-types-for 'script'; "
    "trusted-types 'none'"
)

PERMISSIONS_POLICY = (
    "accelerometer=(), ambient-light-sensor=(), autoplay=(), camera=(), display-capture=(), "
    "encrypted-media=(), fullscreen=(), geolocation=(), gyroscope=(), magnetometer=(), "
    "microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), "
    "screen-wake-lock=(), usb=(), xr-spatial-tracking=()"
)

MESSAGES: dict[str, dict[str, Any]] = {
    "ru": {
        "success": "Спасибо, свяжемся в течение дня",
        "fields": {
            "name": "Укажите имя — минимум 2 символа, без ссылок.",
            "company": "Укажите компанию или название мероприятия, без ссылок.",
            "contact": "Оставьте телефон или ник в Telegram для связи.",
            "contact_format": "Проверьте формат: телефон от 10 цифр или ник вида @username.",
            "date": "Выберите дату мероприятия.",
            "date_past": "Дата уже прошла — выберите будущую.",
            "date_far": "Слишком далёкая дата — проверьте год.",
            "scale": "Выберите масштаб мероприятия.",
            "consent": "Отметьте согласие на обработку персональных данных.",
        },
        "validation": "Проверьте выделенные поля — данные в форме сохранены.",
        "rate": "Слишком много заявок подряд. Попробуйте ещё раз через несколько минут.",
        "delivery": "Сервис временно недоступен. Попробуйте ещё раз чуть позже.",
        "bad_json": "Некорректный запрос.",
        "forbidden": "Запрос отклонён.",
        "server_error": "Внутренняя ошибка сервера. Попробуйте ещё раз позже.",
    },
    "en": {
        "success": "Thank you — we’ll get back to you within the day",
        "fields": {
            "name": "Enter your name — at least 2 characters, no links.",
            "company": "Enter your company or event name, no links.",
            "contact": "Leave a phone number or Telegram username so we can reach you.",
            "contact_format": "Check the format: a phone number with at least 10 digits, or a username like @username.",
            "date": "Choose the event date.",
            "date_past": "That date has passed — choose a future date.",
            "date_far": "That date is too far ahead — check the year.",
            "scale": "Choose the event size.",
            "consent": "Tick the box to agree to personal data processing.",
        },
        "validation": "Check the highlighted fields — your form data is kept.",
        "rate": "Too many requests in a row. Try again in a few minutes.",
        "delivery": "The service is temporarily unavailable. Try again a little later.",
        "bad_json": "Invalid request.",
        "forbidden": "Request rejected.",
        "server_error": "Internal server error. Please try again later.",
    },
}

SCALE_LABELS_RU = {
    "up_to_100": "до 100 участников",
    "100_300": "100–300 участников",
    "300_1000": "300–1000 участников",
    "over_1000": "больше 1000 участников",
    "unknown": "пока не знаю",
}
PLAN_LABELS_RU = {"start": "Старт", "forum": "Форум", "agency": "Агентство"}


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _env_int(name: str, default: int, minimum: int = 1) -> int:
    try:
        return max(minimum, int(os.getenv(name, str(default))))
    except (TypeError, ValueError):
        return default


def _env_float(name: str, default: float, minimum: float = 0.5) -> float:
    try:
        return max(minimum, float(os.getenv(name, str(default))))
    except (TypeError, ValueError):
        return default


def _env_list(name: str, *, lower: bool = False) -> tuple[str, ...]:
    values = [part.strip() for part in os.getenv(name, "").split(",") if part.strip()]
    if lower:
        values = [value.lower() for value in values]
    return tuple(dict.fromkeys(values))


def _telegram_base_allowed(base: str) -> bool:
    try:
        parsed = urlparse(base)
    except ValueError:
        return False
    if parsed.scheme == "https" and parsed.hostname:
        return True
    # Plain HTTP is accepted only for a local Telegram Bot API test server.
    return parsed.scheme == "http" and parsed.hostname in LOOPBACK_HOSTS


@dataclass(frozen=True)
class Settings:
    telegram_bot_token: str = ""
    telegram_chat_id: str = ""
    telegram_api_base: str = "https://api.telegram.org"
    rate_limit_max: int = 5
    rate_limit_window: int = 600
    global_rate_limit_max: int = 30
    global_rate_limit_window: int = 600
    attempt_rate_limit_max: int = 30
    attempt_rate_limit_window: int = 60
    request_timeout: float = 10.0
    trust_proxy: bool = False
    force_https: bool = False
    allowed_hosts: tuple[str, ...] = ()
    allowed_origins: tuple[str, ...] = ()
    hsts_max_age: int = 63072000

    @property
    def chat_ids(self) -> list[str]:
        return [part.strip() for part in self.telegram_chat_id.split(",") if part.strip()]

    @property
    def telegram_configured(self) -> bool:
        token = self.telegram_bot_token.strip()
        chat_ids = self.chat_ids
        return bool(
            token
            and TOKEN_RE.fullmatch(token)
            and chat_ids
            and all(CHAT_ID_RE.fullmatch(chat_id) for chat_id in chat_ids)
            and _telegram_base_allowed(self.telegram_api_base)
        )


def settings_from_env() -> Settings:
    return Settings(
        telegram_bot_token=os.getenv("TELEGRAM_BOT_TOKEN", "").strip(),
        telegram_chat_id=os.getenv("TELEGRAM_CHAT_ID", "").strip(),
        telegram_api_base=os.getenv("TELEGRAM_API_BASE", "https://api.telegram.org").strip().rstrip("/"),
        rate_limit_max=_env_int("RATE_LIMIT_MAX", 5),
        rate_limit_window=_env_int("RATE_LIMIT_WINDOW_SECONDS", 600),
        global_rate_limit_max=_env_int("GLOBAL_RATE_LIMIT_MAX", 30),
        global_rate_limit_window=_env_int("GLOBAL_RATE_LIMIT_WINDOW_SECONDS", 600),
        attempt_rate_limit_max=_env_int("ATTEMPT_RATE_LIMIT_MAX", 30),
        attempt_rate_limit_window=_env_int("ATTEMPT_RATE_LIMIT_WINDOW_SECONDS", 60),
        request_timeout=_env_float("TELEGRAM_TIMEOUT_SECONDS", 10.0),
        trust_proxy=_env_bool("TRUST_PROXY", False),
        force_https=_env_bool("FORCE_HTTPS", False),
        allowed_hosts=_env_list("ALLOWED_HOSTS", lower=True),
        allowed_origins=tuple(
            origin.rstrip("/").lower() for origin in _env_list("ALLOWED_ORIGINS", lower=True)
        ),
        hsts_max_age=_env_int("HSTS_MAX_AGE", 63072000, minimum=0),
    )


class TelegramError(RuntimeError):
    """Raised when Telegram rejects or does not deliver a message."""


async def send_telegram_message(
    text: str,
    settings: Settings,
    transport: httpx.AsyncBaseTransport | None = None,
) -> int:
    """Send an HTML-formatted message to every configured chat. Never logs the token."""
    if not settings.telegram_configured:
        raise TelegramError("telegram is not configured")
    if not _telegram_base_allowed(settings.telegram_api_base):
        raise TelegramError("telegram api base must be https (http is allowed only for localhost)")

    url = f"{settings.telegram_api_base.rstrip('/')}/bot{settings.telegram_bot_token}/sendMessage"
    delivered = 0
    async with httpx.AsyncClient(
        timeout=settings.request_timeout,
        transport=transport,
        trust_env=False,
        follow_redirects=False,
        headers={"User-Agent": "MeeviBot/1.0", "Accept": "application/json"},
    ) as client:
        for chat_id in settings.chat_ids:
            payload = {
                "chat_id": chat_id,
                "text": text,
                "parse_mode": "HTML",
                "disable_web_page_preview": True,
            }
            try:
                response = await client.post(url, json=payload)
            except httpx.HTTPError as exc:
                raise TelegramError(f"telegram transport error: {type(exc).__name__}") from exc
            if response.status_code >= 400:
                raise TelegramError(f"telegram http {response.status_code}")
            try:
                data = response.json()
            except ValueError as exc:
                raise TelegramError("telegram returned a non-JSON response") from exc
            if not isinstance(data, dict) or not data.get("ok"):
                raise TelegramError("telegram returned ok=false")
            delivered += 1
    return delivered


def _clean(value: Any, limit: int) -> str:
    """Normalise a single-line text field and drop control, bidi and invisible characters."""
    if not isinstance(value, str):
        return ""
    value = unicodedata.normalize("NFKC", value)
    value = INVISIBLE_RE.sub("", value)
    value = "".join(" " if (ord(ch) < 32 or 127 <= ord(ch) <= 159) else ch for ch in value)
    value = SPACE_RE.sub(" ", value).strip()
    return value[:limit].strip()


def validate_application(data: dict[str, Any]) -> tuple[dict[str, Any], dict[str, str]]:
    """Return (cleaned data, field errors). Messages are filled in by the caller."""
    locale = data.get("locale") if data.get("locale") in ("ru", "en") else "ru"
    messages = MESSAGES[locale]
    fields = messages["fields"]
    errors: dict[str, str] = {}

    name = _clean(data.get("name"), 80)
    company = _clean(data.get("company"), 120)
    contact = _clean(data.get("contact"), 120)
    if len(name) < 2 or URL_RE.search(name):
        errors["name"] = fields["name"]
    if len(company) < 2 or URL_RE.search(company):
        errors["company"] = fields["company"]

    if len(contact) < 3:
        errors["contact"] = fields["contact"]
    else:
        digits = re.sub(r"[^0-9]", "", contact)
        is_phone = bool(PHONE_RE.fullmatch(contact)) and 10 <= len(digits) <= 15
        is_telegram = bool(TELEGRAM_RE.fullmatch(contact))
        if not (is_phone or is_telegram):
            errors["contact"] = fields["contact_format"]

    event_date: date | None = None
    raw_date = data.get("event_date")
    if not isinstance(raw_date, str) or not raw_date.strip():
        errors["date"] = fields["date"]
    else:
        try:
            event_date = date.fromisoformat(raw_date.strip())
        except ValueError:
            errors["date"] = fields["date"]
        else:
            today = date.today()
            if event_date < today:
                errors["date"] = fields["date_past"]
            elif event_date > today + timedelta(days=MAX_EVENT_DAYS_AHEAD):
                errors["date"] = fields["date_far"]

    scale = data.get("scale") if data.get("scale") in ALLOWED_SCALES else ""
    if not scale:
        errors["scale"] = fields["scale"]

    if data.get("consent") is not True:
        errors["consent"] = fields["consent"]

    plan = data.get("plan") if data.get("plan") in ALLOWED_PLANS else ""

    cleaned = {
        "name": name,
        "company": company,
        "contact": contact,
        "event_date": event_date.isoformat() if event_date else "",
        "scale": scale,
        "consent": data.get("consent") is True,
        "plan": plan,
        "locale": locale,
    }
    return cleaned, errors


def format_application_message(app: dict[str, Any]) -> str:
    e = lambda value: html.escape(str(value), quote=False)  # noqa: E731
    event_date = date.fromisoformat(app["event_date"])
    plan = PLAN_LABELS_RU.get(app["plan"], "не выбран")
    scale = SCALE_LABELS_RU.get(app["scale"], app["scale"])
    now = datetime.now(timezone.utc).strftime("%d.%m.%Y %H:%M UTC")
    return (
        "<b>Новая заявка на Meevi</b>\n\n"
        f"<b>Имя:</b> {e(app['name'])}\n"
        f"<b>Компания или мероприятие:</b> {e(app['company'])}\n"
        f"<b>Связь:</b> {e(app['contact'])}\n"
        f"<b>Дата мероприятия:</b> {event_date.strftime('%d.%m.%Y')}\n"
        f"<b>Масштаб:</b> {e(scale)}\n"
        f"<b>Тариф:</b> {e(plan)}\n"
        f"<b>Язык страницы:</b> {app['locale'].upper()}\n"
        f"<b>Отправлено:</b> {now}"
    )


class RateLimiter:
    """Sliding-window in-memory limiter. One process only; use Redis for multiple workers."""

    def __init__(self, max_attempts: int, window_seconds: int) -> None:
        self.max_attempts = max_attempts
        self.window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = asyncio.Lock()

    async def allow(self, key: str) -> tuple[bool, int]:
        now = time.monotonic()
        async with self._lock:
            queue = self._hits[key]
            while queue and now - queue[0] > self.window:
                queue.popleft()
            if len(queue) >= self.max_attempts:
                retry_after = max(1, int(math.ceil(self.window - (now - queue[0]))))
                return False, retry_after
            queue.append(now)
            if len(self._hits) > 5000:
                for stale_key in [k for k, q in self._hits.items() if not q or now - q[-1] > self.window]:
                    self._hits.pop(stale_key, None)
            return True, 0


def _parse_ip(value: str) -> str | None:
    try:
        return ipaddress.ip_address(value.strip()).compressed
    except ValueError:
        return None


def _client_ip(request: Request, settings: Settings) -> str:
    if settings.trust_proxy:
        # Use the right-most address: a trusted proxy appends the real client IP to
        # X-Forwarded-For, so a spoofed prefix cannot be used to bypass rate limits.
        forwarded = request.headers.get("x-forwarded-for", "")
        for part in reversed(forwarded.split(",")):
            ip = _parse_ip(part)
            if ip:
                return ip
    if request.client:
        ip = _parse_ip(request.client.host)
        if ip:
            return ip
        return request.client.host[:64] or "unknown"
    return "unknown"


def _is_https_request(request: Request, settings: Settings) -> bool:
    if request.url.scheme == "https":
        return True
    if settings.trust_proxy:
        proto = request.headers.get("x-forwarded-proto", "")
        parts = [part.strip().lower() for part in proto.split(",") if part.strip()]
        return bool(parts) and parts[-1] == "https"
    return False


def _host_allowed(request: Request, settings: Settings) -> bool:
    if not settings.allowed_hosts:
        return True
    host = (request.headers.get("host") or "").strip().lower()
    if not host:
        return False
    hostname = host.split("]")[0] + "]" if host.startswith("[") else host.split(":")[0]
    return hostname in settings.allowed_hosts or host in settings.allowed_hosts


def _origin_allowed(value: str, request: Request, settings: Settings) -> bool:
    try:
        parsed = urlparse(value.strip())
    except ValueError:
        return False
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return False
    origin = f"{parsed.scheme}://{parsed.netloc.lower()}"
    if origin in settings.allowed_origins:
        return True
    host = (request.headers.get("host") or "").strip().lower()
    return bool(host) and parsed.netloc.lower() == host


def _request_is_same_origin(request: Request, settings: Settings) -> bool:
    """Reject cross-site browser POSTs. Non-browser clients without fetch metadata pass."""
    sec_fetch_site = request.headers.get("sec-fetch-site", "").strip().lower()
    if sec_fetch_site and sec_fetch_site not in {"same-origin", "none"}:
        return False
    origin = request.headers.get("origin")
    if origin:
        return _origin_allowed(origin, request, settings)
    referer = request.headers.get("referer")
    if referer:
        return _origin_allowed(referer, request, settings)
    return True


def _no_duplicate_keys(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate key")
        result[key] = value
    return result


async def _read_limited_body(request: Request, limit: int) -> bytes | None:
    chunks = bytearray()
    async for chunk in request.stream():
        if len(chunks) + len(chunk) > limit:
            return None
        chunks.extend(chunk)
    return bytes(chunks)


def _error_response(status: int, payload: dict[str, Any], headers: dict[str, str] | None = None) -> JSONResponse:
    response = JSONResponse(payload, status_code=status, headers=headers)
    response.headers["Cache-Control"] = "no-store"
    return response


def _apply_security_headers(response: Response, request: Request, settings: Settings) -> Response:
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = PERMISSIONS_POLICY
    response.headers["Content-Security-Policy"] = CSP
    response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
    response.headers["Cross-Origin-Resource-Policy"] = "same-origin"
    response.headers["Cross-Origin-Embedder-Policy"] = "require-corp"
    response.headers["Origin-Agent-Cluster"] = "?1"
    response.headers["X-Permitted-Cross-Domain-Policies"] = "none"
    if settings.hsts_max_age > 0:
        response.headers["Strict-Transport-Security"] = f"max-age={settings.hsts_max_age}; includeSubDomains"

    path = request.url.path
    if path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    elif path.startswith("/assets/"):
        response.headers.setdefault("Cache-Control", "public, max-age=86400")
    else:
        response.headers.setdefault("Cache-Control", "no-cache, max-age=0, must-revalidate")
    return response


def create_app(
    settings: Settings | None = None,
    telegram_transport: httpx.AsyncBaseTransport | None = None,
) -> FastAPI:
    active_settings = settings or settings_from_env()
    app = FastAPI(title="Meevi landing", docs_url=None, redoc_url=None, openapi_url=None)
    app.state.settings = active_settings
    app.state.limiter = RateLimiter(active_settings.rate_limit_max, active_settings.rate_limit_window)
    app.state.global_limiter = RateLimiter(
        active_settings.global_rate_limit_max, active_settings.global_rate_limit_window
    )
    app.state.attempt_limiter = RateLimiter(
        active_settings.attempt_rate_limit_max, active_settings.attempt_rate_limit_window
    )
    app.state.telegram_transport = telegram_transport

    @app.middleware("http")
    async def security_middleware(request: Request, call_next):
        if not _host_allowed(request, active_settings):
            LOG.warning("Request rejected: host is not in ALLOWED_HOSTS")
            response: Response = (
                _error_response(400, {"ok": False, "error": "bad_host", "message": MESSAGES["ru"]["forbidden"]})
                if request.url.path.startswith("/api/")
                else PlainTextResponse("Bad Request", status_code=400)
            )
            return _apply_security_headers(response, request, active_settings)

        if active_settings.force_https and not _is_https_request(request, active_settings):
            if request.url.path.startswith("/api/"):
                response = _error_response(
                    403, {"ok": False, "error": "https_required", "message": MESSAGES["ru"]["forbidden"]}
                )
            else:
                target = str(request.url)
                if target.startswith("http://"):
                    target = "https://" + target[len("http://"):]
                response = RedirectResponse(target, status_code=308)
            return _apply_security_headers(response, request, active_settings)

        response = await call_next(request)
        return _apply_security_headers(response, request, active_settings)

    @app.get("/api/health")
    async def health() -> JSONResponse:
        return JSONResponse({"status": "ok", "telegram_configured": active_settings.telegram_configured})

    @app.post("/api/apply")
    async def apply(request: Request) -> JSONResponse:
        client_ip = _client_ip(request, active_settings)

        allowed, retry_after = await app.state.attempt_limiter.allow(client_ip)
        if not allowed:
            return _error_response(
                429,
                {"ok": False, "error": "rate_limited", "message": MESSAGES["ru"]["rate"]},
                headers={"Retry-After": str(retry_after)},
            )

        if not _request_is_same_origin(request, active_settings):
            LOG.warning("Cross-origin application request rejected")
            return _error_response(403, {"ok": False, "error": "forbidden", "message": MESSAGES["ru"]["forbidden"]})

        media_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
        if media_type != "application/json":
            return _error_response(
                415, {"ok": False, "error": "unsupported_media_type", "message": MESSAGES["ru"]["bad_json"]}
            )

        declared_length = request.headers.get("content-length")
        if declared_length is not None:
            try:
                if int(declared_length) > MAX_BODY_BYTES:
                    return _error_response(
                        413, {"ok": False, "error": "payload_too_large", "message": MESSAGES["ru"]["bad_json"]}
                    )
            except ValueError:
                pass

        raw = await _read_limited_body(request, MAX_BODY_BYTES)
        if raw is None:
            return _error_response(
                413, {"ok": False, "error": "payload_too_large", "message": MESSAGES["ru"]["bad_json"]}
            )
        try:
            data = json.loads(raw.decode("utf-8"), object_pairs_hook=_no_duplicate_keys)
        except (UnicodeDecodeError, json.JSONDecodeError, ValueError, RecursionError):
            return _error_response(400, {"ok": False, "error": "bad_request", "message": MESSAGES["ru"]["bad_json"]})
        if not isinstance(data, dict):
            return _error_response(400, {"ok": False, "error": "bad_request", "message": MESSAGES["ru"]["bad_json"]})

        locale = data.get("locale") if data.get("locale") in ("ru", "en") else "ru"
        messages = MESSAGES[locale]

        # Honeypot: a filled hidden field is a bot. Pretend success, send nothing.
        if isinstance(data.get("website"), str) and data.get("website").strip():
            LOG.info("Application dropped by honeypot")
            return JSONResponse({"ok": True, "message": messages["success"]})

        cleaned, field_errors = validate_application(data)
        locale = cleaned["locale"]
        messages = MESSAGES[locale]
        if field_errors:
            return _error_response(
                422,
                {"ok": False, "error": "validation", "message": messages["validation"], "fields": field_errors},
            )

        allowed, retry_after = await app.state.limiter.allow(client_ip)
        if not allowed:
            LOG.warning("Per-IP rate limit triggered for an application")
            return _error_response(
                429,
                {"ok": False, "error": "rate_limited", "message": messages["rate"]},
                headers={"Retry-After": str(retry_after)},
            )

        allowed_global, retry_global = await app.state.global_limiter.allow("global")
        if not allowed_global:
            LOG.warning("Global rate limit triggered for an application")
            return _error_response(
                429,
                {"ok": False, "error": "rate_limited", "message": messages["rate"]},
                headers={"Retry-After": str(retry_global)},
            )

        if not active_settings.telegram_configured:
            LOG.error("Telegram is not configured: TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID are missing or invalid")
            return _error_response(
                503, {"ok": False, "error": "delivery_failed", "message": messages["delivery"]}
            )

        text = format_application_message(cleaned)
        try:
            delivered = await send_telegram_message(text, active_settings, transport=app.state.telegram_transport)
        except TelegramError as exc:
            LOG.error("Telegram delivery failed: %s", exc)
            return _error_response(
                503, {"ok": False, "error": "delivery_failed", "message": messages["delivery"]}
            )

        LOG.info("Application delivered to %d chat(s)", delivered)
        return JSONResponse({"ok": True, "message": messages["success"]})

    @app.api_route("/api/{rest:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
    async def unknown_api(rest: str) -> JSONResponse:
        return _error_response(404, {"ok": False, "error": "not_found", "message": "Unknown API endpoint"})

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException):
        if request.url.path.startswith("/api/"):
            return _error_response(exc.status_code, {"ok": False, "error": "http_error", "message": "Request failed"})
        if exc.status_code == 404:
            page = SITE_DIR / "404.html"
            if page.is_file():
                return FileResponse(page, status_code=404, media_type="text/html; charset=utf-8")
        return PlainTextResponse(f"{exc.status_code} {exc.detail}", status_code=exc.status_code)

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        LOG.exception("Unhandled error on %s %s", request.method, request.url.path)
        if request.url.path.startswith("/api/"):
            return _error_response(
                500, {"ok": False, "error": "internal_error", "message": MESSAGES["ru"]["server_error"]}
            )
        return PlainTextResponse("Internal Server Error", status_code=500)

    assets_dir = SITE_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
    if SITE_DIR.is_dir():
        app.mount("/", StaticFiles(directory=SITE_DIR, html=True), name="site")

    return app


app = create_app()
