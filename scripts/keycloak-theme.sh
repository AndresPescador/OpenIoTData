#!/usr/bin/env bash
# Aplica el tema de login "openiotdata" al realm ya importado.
# --import-realm sólo importa el realm si no existe, por lo que una base de datos de
# Keycloak creada antes del tema conserva el tema por defecto. Este paso es idempotente.
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

REALM="${KEYCLOAK_REALM:-openiotdata}"
THEME="${KEYCLOAK_LOGIN_THEME:-openiotdata}"

echo "Aplicando el tema de login '${THEME}' al realm '${REALM}'..."
docker compose exec -T \
  -e OID_REALM="$REALM" \
  -e OID_THEME="$THEME" \
  keycloak bash -c '
    set -euo pipefail
    kcadm=/opt/keycloak/bin/kcadm.sh
    config=$(mktemp /tmp/kcadm.XXXXXX)
    trap "rm -f \"$config\"" EXIT
    "$kcadm" config credentials --config "$config" \
      --server http://127.0.0.1:8080/auth --realm master \
      --user "$KC_BOOTSTRAP_ADMIN_USERNAME" --password "$KC_BOOTSTRAP_ADMIN_PASSWORD" >/dev/null
    "$kcadm" update "realms/$OID_REALM" --config "$config" \
      -s "loginTheme=$OID_THEME" \
      -s internationalizationEnabled=true \
      -s "supportedLocales=[\"es\",\"en\"]" \
      -s defaultLocale=es
    "$kcadm" get "realms/$OID_REALM" --config "$config" --fields loginTheme,defaultLocale
  '
