#!/usr/bin/env bash
# Build new_affito and publish it to the OCI VM provisioned by infra/oci.
#
# Usage:
#   scripts/deploy-oci.sh             build + deploy SPA and API
#   scripts/deploy-oci.sh --secrets   also upload functions/.env and the MongoDB X.509 cert
#
# Env overrides: OCI_HOST (default: terraform output public_ip), OCI_SSH_USER (default: ubuntu)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TF_DIR="$ROOT/infra/oci"
UPLOAD_SECRETS=false

for arg in "$@"; do
  case "$arg" in
    --secrets) UPLOAD_SECRETS=true ;;
    -h|--help) sed -n '2,8p' "$0"; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

HOST="${OCI_HOST:-$(terraform -chdir="$TF_DIR" output -raw public_ip)}"
SSH_USER="${OCI_SSH_USER:-ubuntu}"
if [[ ! "$HOST" =~ ^[A-Za-z0-9.-]+$ || ! "$SSH_USER" =~ ^[a-z_][a-z0-9_-]*$ ]]; then
  echo "Invalid host or user: $SSH_USER@$HOST" >&2
  exit 1
fi
SSH=(ssh -o StrictHostKeyChecking=accept-new "$SSH_USER@$HOST")

echo "==> Waiting for cloud-init on $HOST"
"${SSH[@]}" 'cloud-init status --wait >/dev/null'

cd "$ROOT"
echo "==> Building SPA (API served same-origin at /api)"
npx tsc
VITE_API_BASE_URL=/api npx vite build --mode prod --outDir dist-oci --emptyOutDir

echo "==> Building API"
npm --prefix functions run build

if $UPLOAD_SECRETS; then
  echo "==> Uploading secrets"
  [[ -f functions/.env ]] || { echo "functions/.env not found" >&2; exit 1; }
  shopt -s nullglob
  certs=(functions/X509-cert-*.pem)
  shopt -u nullglob
  if [[ ${#certs[@]} -ne 1 ]]; then
    echo "Expected exactly one functions/X509-cert-*.pem, found ${#certs[@]}" >&2
    exit 1
  fi
  tr -d '\r' < functions/.env |
    "${SSH[@]}" "sudo sh -c 'umask 027 && cat > /etc/affito/api.env && chgrp affito /etc/affito/api.env'"
  tr -d '\r' < "${certs[0]}" |
    "${SSH[@]}" "sudo sh -c 'umask 027 && cat > /etc/affito/mongo-cert.pem && chgrp affito /etc/affito/mongo-cert.pem'"
fi

echo "==> Uploading build"
tar -czf - -C dist-oci . |
  "${SSH[@]}" 'rm -rf /tmp/affito-web && mkdir -p /tmp/affito-web && tar -xzf - -C /tmp/affito-web'
tar -czf - -C functions lib package.json package-lock.json |
  "${SSH[@]}" 'rm -rf /tmp/affito-api && mkdir -p /tmp/affito-api && tar -xzf - -C /tmp/affito-api'

echo "==> Installing and restarting"
"${SSH[@]}" 'bash -s' <<'REMOTE'
set -euo pipefail
cd /tmp/affito-api
npm ci --omit=dev --no-audit --no-fund
sudo rsync -a --delete /tmp/affito-web/ /var/www/affito/
sudo rsync -a --delete /tmp/affito-api/ /opt/affito/api/
sudo chown -R root:root /var/www/affito /opt/affito/api
sudo chmod -R a+rX /var/www/affito /opt/affito/api
rm -rf /tmp/affito-web /tmp/affito-api
for f in /etc/affito/api.env /etc/affito/mongo-cert.pem; do
  sudo test -f "$f" || echo "WARNING: $f missing - run deploy-oci.sh --secrets"
done
sudo systemctl restart affito-api
sleep 3
if ! sudo systemctl is-active --quiet affito-api; then
  sudo journalctl -u affito-api -n 50 --no-pager
  exit 1
fi
REMOTE

echo "==> Smoke test"
echo "SPA:  $(curl -s -o /dev/null -w '%{http_code}' "http://$HOST/")"
echo "API:  $(curl -s -o /dev/null -w '%{http_code}' "http://$HOST/api/public/featured")"
echo "Deployed: http://$HOST"
