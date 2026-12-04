#!/bin/sh
set -eu
/opt/node_modules/.bin/prisma migrate deploy --schema=/app/prisma/schema.prisma
exec node server.js
