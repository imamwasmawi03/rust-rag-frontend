#!/usr/bin/env bash
# =============================================================================
# Setup awal VPS produksi untuk RAG:
#   Frontend : https://rag.trixora.id      -> 127.0.0.1:8080 (container rag_frontend)
#   Backend  : https://api-rag.trixora.id  -> 127.0.0.1:3040 (container rag_app)
#
# Jalankan sebagai root di VPS (Ubuntu 22.04/24.04):
#   bash setup-vps.sh
# =============================================================================
set -euo pipefail

FRONTEND_DOMAIN="rag.trixora.id"
BACKEND_DOMAIN="api-rag.trixora.id"
FRONTEND_DIR="/opt/rust-rag-frontend"
BACKEND_DIR="/opt/rust-rag-backend"
FRONTEND_PORT="8080"
BACKEND_PORT="3040"
EMAIL="${CERTBOT_EMAIL:-admin@trixora.id}"

log() { echo -e "\n\033[1;32m==> $*\033[0m"; }

# ---------------------------------------------------------------------------
# 1. Docker + Docker Compose plugin
# ---------------------------------------------------------------------------
if ! command -v docker >/dev/null 2>&1; then
    log "Install Docker & Docker Compose plugin"
    apt-get update
    apt-get install -y --no-install-recommends ca-certificates curl gnupg
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
    chmod a+r /etc/apt/keyrings/docker.asc
    . /etc/os-release
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/${ID} ${VERSION_CODENAME} stable" \
        > /etc/apt/sources.list.d/docker.list
    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

# ---------------------------------------------------------------------------
# 2. Firewall (UFW) - hanya SSH, HTTP, HTTPS
# ---------------------------------------------------------------------------
if command -v ufw >/dev/null 2>&1; then
    log "Konfigurasi UFW"
    ufw allow OpenSSH
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw --force enable
fi

# ---------------------------------------------------------------------------
# 3. Nginx + Certbot
# ---------------------------------------------------------------------------
if ! command -v nginx >/dev/null 2>&1; then
    log "Install Nginx & Certbot"
    apt-get update
    apt-get install -y --no-install-recommends nginx certbot python3-certbot-nginx
fi
systemctl enable --now nginx
mkdir -p /var/www/certbot

# ---------------------------------------------------------------------------
# 4. Folder project & docker network
# ---------------------------------------------------------------------------
log "Siapkan folder project"
mkdir -p "$FRONTEND_DIR" "$BACKEND_DIR"

# Network bersama: app frontend memanggil backend lewat nama container `rag_app:3040`
if ! docker network inspect rag-engine_default >/dev/null 2>&1; then
    docker network create rag-engine_default
fi

# ---------------------------------------------------------------------------
# 5. Nginx config
# ---------------------------------------------------------------------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -f "$SCRIPT_DIR/nginx/trixora.conf" ]; then
    log "Pasang konfigurasi Nginx (sebelum TLS)"
    # Versi HTTP dulu agar certbot bisa verifikasi domain
    cp "$SCRIPT_DIR/nginx/trixora.conf" /etc/nginx/sites-available/rag-trixora.conf
    ln -sf /etc/nginx/sites-available/rag-trixora.conf /etc/nginx/sites-enabled/rag-trixora.conf
    rm -f /etc/nginx/sites-enabled/default

    # Ganti dulu blok TLS dengan HTTP sementara bagi certbot
    cat > /etc/nginx/sites-available/rag-trixora-http.conf <<EOF
server {
    listen 80;
    server_name $FRONTEND_DOMAIN $BACKEND_DOMAIN;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 200 'RAG setup: menunggu sertifikat TLS'; add_header Content-Type text/plain; }
}
EOF
    # Nonaktifkan config TLS sampai sertifikat ada
    echo "NOTE: jalankan langkah TLS manual di bawah setelah DNS mengarah ke IP VPS."
fi
nginx -t

# ---------------------------------------------------------------------------
# 6. Info langkah berikutnya
# ---------------------------------------------------------------------------
cat <<EOF

=============================================================================
LANGKAH BERIKUTNYA (manual):

1) Arahkan DNS A record:
     $FRONTEND_DOMAIN  -> IP VPS ini
     $BACKEND_DOMAIN   -> IP VPS ini

2) Buat sertifikat TLS:
     certbot certonly --nginx -d $FRONTEND_DOMAIN -d $BACKEND_DOMAIN -m $EMAIL --agree-tos --no-eff-email

3) Aktifkan config Nginx produksi:
     cp $SCRIPT_DIR/nginx/trixora.conf /etc/nginx/sites-available/rag-trixora.conf
     ln -sf /etc/nginx/sites-available/rag-trixora.conf /etc/nginx/sites-enabled/rag-trixora.conf
     rm -f /etc/nginx/sites-enabled/rag-trixora-http.conf
     nginx -t && systemctl reload nginx

4) Salin file project ke VPS (sekali saja, lewat git clone / scp):
     $BACKEND_DIR  : docker-compose.yml, .env.production
     $FRONTEND_DIR : compose.yml

5) Isi Secrets & Variables di GitHub (kedua repo):
     PRODUCTION_HOST, PRODUCTION_USER, PRODUCTION_SSH_KEY
     vars: PRODUCTION_PATH (default di workflow), PRODUCTION_SSH_PORT

6) Push ke branch main -> GitHub Actions otomatis:
     backend  : build image -> migrate -> restart rag_app -> health check
     frontend : build image -> restart rag_frontend -> health check

7) Verifikasi:
     curl https://api-rag.trixora.id/health
     curl -I https://rag.trixora.id
=============================================================================
EOF
