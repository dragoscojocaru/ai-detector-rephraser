#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env ]]; then
  echo "Lipsește fișierul .env. Copiază .env.example și completează-l." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

if [[ -z "${DOMAIN:-}" || -z "${CERTBOT_EMAIL:-}" ]]; then
  echo "DOMAIN și CERTBOT_EMAIL trebuie setate în .env." >&2
  exit 1
fi

compose() {
  docker compose --env-file .env -f docker-compose.prod.yml "$@"
}

compose up -d db app nginx

echo "Aștept ca NGINX să răspundă pe portul 80..."
ready=0
for _ in $(seq 1 30); do
  code="$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1/" || true)"
  if [[ "$code" =~ ^[0-9]{3}$ && "$code" != "000" ]]; then
    ready=1
    break
  fi
  sleep 2
done

if [[ "$ready" -ne 1 ]]; then
  echo "NGINX nu răspunde pe portul 80. Verifică domeniul, firewall-ul și jurnalele." >&2
  exit 1
fi

compose stop certbot || true

if ! compose run --rm --entrypoint sh certbot -c "test -f /etc/letsencrypt/live/${DOMAIN}/fullchain.pem"; then
  compose run --rm --entrypoint certbot certbot certonly \
    --webroot -w /var/www/certbot \
    --email "$CERTBOT_EMAIL" \
    --agree-tos \
    --no-eff-email \
    --non-interactive \
    -d "$DOMAIN"
fi

compose up -d certbot
compose restart nginx

echo "Certificatul pentru ${DOMAIN} este activ. Traficul HTTPS trece prin NGINX."
