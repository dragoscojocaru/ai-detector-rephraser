#!/bin/sh
set -eu

if [ -z "${POSTGRES_USER:-}" ] || [ -z "${POSTGRES_PASSWORD:-}" ] || [ -z "${POSTGRES_DB:-}" ]; then
  echo "POSTGRES_USER, POSTGRES_PASSWORD și POSTGRES_DB trebuie setate în .env." >&2
  exit 1
fi

if [ -z "${AUTH_SECRET:-}" ] || [ "${#AUTH_SECRET}" -lt 16 ]; then
  echo "AUTH_SECRET lipsește din .env sau are sub 16 caractere." >&2
  exit 1
fi

urlencode() {
  node -e "process.stdout.write(encodeURIComponent(process.argv[1]))" "$1"
}

export DATABASE_URL="postgresql://$(urlencode "$POSTGRES_USER"):$(urlencode "$POSTGRES_PASSWORD")@db:5432/$(urlencode "$POSTGRES_DB")"

/opt/node_modules/.bin/prisma migrate deploy --schema=/app/prisma/schema.prisma
exec node server.js
