#!/bin/bash
# Pemasangan server render SEURO dengan SATU perintah.
# Cara pakai (diketik di console VPS):
#   curl -fsSL https://raw.githubusercontent.com/utomo27/seuro-render/main/setup.sh | bash -s KUNCIRAHASIAKAMU
# KUNCIRAHASIAKAMU = RENDER_KEY buatanmu sendiri (min. 16 huruf/angka, tanpa spasi & simbol).
set -e
KEY="$1"
REPO="${2:-utomo27/seuro-render}"
DIR=/opt/seuro-render

if ! [[ "$KEY" =~ ^[A-Za-z0-9]{16,}$ ]]; then
  echo ""
  echo "!! Kunci harus minimal 16 karakter, hanya huruf dan angka."
  echo "   Contoh: ... | bash -s SeuroKunciRahasia2026"
  exit 1
fi

echo "== 1/6 Memperbarui sistem (beberapa menit) =="
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get -y -q -o Dpkg::Options::="--force-confold" upgrade
apt-get -y -q install git curl ufw ca-certificates

echo "== 2/6 Memasang Docker =="
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker >/dev/null 2>&1 || true

echo "== 3/6 Mengambil kode dari GitHub ($REPO) =="
if [ -d "$DIR/.git" ]; then
  git -C "$DIR" pull
else
  git clone "https://github.com/$REPO.git" "$DIR"
fi
cd "$DIR"

echo "== 4/6 Membuat file .env =="
IP=$(curl -4 -s https://api.ipify.org)
HOST="${IP//./-}.sslip.io"
cat > .env <<EOF
RENDER_KEY=$KEY
DOMAIN=$HOST
PUBLIC_URL=https://$HOST
SIMPAN_HARI=10
EOF

echo "== 5/6 Membuka port 22, 80, 443 =="
ufw allow 22/tcp >/dev/null || true
ufw allow 80/tcp >/dev/null || true
ufw allow 443/tcp >/dev/null || true

echo "== 6/6 Membangun & menyalakan server (10-20 menit, mohon tunggu) =="
mkdir -p data
docker compose up -d --build

echo "Menunggu server siap..."
for i in $(seq 1 90); do
  if docker compose logs render 2>/dev/null | grep -q "Bundle siap"; then
    echo ""
    echo "############################################"
    echo "  SERVER SIAP!"
    echo "  Alamat server : https://$HOST"
    echo "  Cek di browser: https://$HOST/health"
    echo "  Halaman admin : https://$HOST/admin"
    echo "############################################"
    exit 0
  fi
  if docker compose logs render 2>/dev/null | grep -q "Bundle gagal"; then
    echo "!! Bundle gagal. Kirim hasil perintah ini ke Claude:"
    echo "   cd /opt/seuro-render && docker compose logs --tail 40 render"
    exit 1
  fi
  sleep 10
done
echo "!! Server belum siap setelah 15 menit. Kirim hasil perintah ini ke Claude:"
echo "   cd /opt/seuro-render && docker compose logs --tail 40 render"
exit 1
