#!/bin/sh
trap exit TERM
while true; do
  certbot renew --webroot -w /var/www/certbot || true
  sleep 12h &
  wait $!
done
