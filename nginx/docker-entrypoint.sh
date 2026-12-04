#!/bin/sh
set -eu

DOMAIN="${DOMAIN:-localhost}"
CERT="/etc/letsencrypt/live/${DOMAIN}/fullchain.pem"

if [ -f "$CERT" ]; then
  TEMPLATE=/etc/nginx/templates/ssl.conf.template
else
  TEMPLATE=/etc/nginx/templates/http.conf.template
fi

envsubst '${DOMAIN}' < "$TEMPLATE" > /etc/nginx/conf.d/default.conf

nginx -g "daemon off;" &
pid=$!
trap 'kill -TERM "$pid"; wait "$pid"' TERM INT

elapsed=0
while kill -0 "$pid" 2>/dev/null; do
  sleep 60 &
  wait $! || true
  elapsed=$((elapsed + 60))
  if [ "$elapsed" -ge 21600 ]; then
    nginx -s reload || true
    elapsed=0
  fi
done
