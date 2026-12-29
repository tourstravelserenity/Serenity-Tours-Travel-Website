#!/bin/bash
# Prueba la web y el panel en una copia local, sin tocar las reservas reales.
# Necesita: wrangler, python3 con playwright y pillow, y Google Chrome en /usr/bin/google-chrome.
# Uso: bash pruebas/correr.sh            (todas)   |   bash pruebas/correr.sh pruebas/precios.py
# Cada línea que empieza por MAL o ERR es un error.
export no_proxy=localhost,127.0.0.1 NO_PROXY=localhost,127.0.0.1
cd "$(dirname "$0")/.."; W=${WRANGLER:-npx wrangler}
for t in ${@:-pruebas/*.py}; do echo "== $t"; d=$(mktemp -d); $W dev --port 8799 --persist-to "$d" --host serenitytoursrd.com --var PANEL_CLAVE:prueba-local-123456 >"$d/log" 2>&1 & p=$!
  for i in $(seq 30); do curl -s -o /dev/null localhost:8799/api/cupos && break; sleep 1; done; timeout 150 python3 -W ignore "$t" 2>&1; kill $p; wait $p 2>/dev/null; sleep 2; done
