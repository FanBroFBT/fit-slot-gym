import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
def _read_local_secret(name):
    """Local-only .env setting; process environment takes precedence."""
    path = BASE_DIR / '.env'
    if not path.is_file():
        return ''
    for row in path.read_text(encoding='utf-8-sig').splitlines():
        if row.strip().startswith(name + '='):
            return row.split('=', 1)[1].strip().strip('\"').strip("'")
    return ''

DEBUG = os.environ.get('DEBUG', '1') == '1'
SECRET_KEY = os.environ.get('SECRET_KEY') or _read_local_secret('SECRET_KEY')
if not SECRET_KEY:
    if not DEBUG:
        raise RuntimeError('Set SECRET_KEY before using DEBUG=0.')
    SECRET_KEY = 'dev-only-change-me'  # localhost only; setup script generates a unique key.
ALLOWED_HOSTS = [x.strip() for x in os.environ.get('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',') if x.strip()]

INSTALLED_APPS = [
    "django.contrib.admin", "django.contrib.auth", "django.contrib.contenttypes",
    "django.contrib.sessions", "django.contrib.messages", "django.contrib.staticfiles",
    "rest_framework", "rest_framework.authtoken", "corsheaders", "bookings",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
]
ROOT_URLCONF = "config.urls"
TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates", "DIRS": [], "APP_DIRS": True,
    "OPTIONS": {"context_processors": [
        "django.template.context_processors.request",
        "django.contrib.auth.context_processors.auth",
        "django.contrib.messages.context_processors.messages"]},
}]
WSGI_APPLICATION = "config.wsgi.application"
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "gym.sqlite3"}}
AUTH_PASSWORD_VALIDATORS = [{"NAME": "bookings.password_validators.StrongPasswordValidator"}]
LANGUAGE_CODE = "en-us"
TIME_ZONE = "Asia/Almaty"
USE_TZ = False          # naive local datetimes, same as our database design
STATIC_URL = "static/"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.TokenAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_THROTTLE_RATES": {"login": "5/min", "ai_chat": "12/min", "weekly_report": "6/hour"},
}

# Locally uploaded trainer certificate files (dev only).
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
CORS_ALLOWED_ORIGINS = [x.strip() for x in os.environ.get('CORS_ALLOWED_ORIGINS', 'http://localhost:4200').split(',') if x.strip()]