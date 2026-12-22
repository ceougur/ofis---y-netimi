#!/bin/bash
# BIRLESTIR.bat'ın üç hâli Wine'da (certutil Wine'da yok → aynı çıktıyı veren taklit; birleşen dosyanın özeti ayrıca sha256sum ile okunur).
# Kullanım: birlestir-dene.sh <parçalar + BIRLESTIR-Kurulum.zip klasörü> <asıl exe>
P=$1; EXE=$2; D=$(mktemp -d /root/destek-ortam/ana-yk/birlestir-XXXX) || exit 1
export WINEPREFIX=/root/.wine-iscc WINEDEBUG=-all; W=/usr/lib/wine/wine; [ -x $W ] || W=wine
cp "$P"/DestekOfis-Kurulum.exe.parca0 "$P"/DestekOfis-Kurulum.exe.parca1 "$D/" || exit 1
python3 -I -c "import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])" "$P/BIRLESTIR-Kurulum.zip" "$D" || exit 1
taklit() { printf '@echo off\r\necho SHA256 karma degeri DestekOfis-Kurulum.exe:\r\necho %s\r\necho CertUtil: -hashfile komutu basariyla tamamlandi.\r\n' "$1" > "$D/certutil.bat"; }
kos() { ( cd "$D" && echo | timeout 60 "$W" cmd /c BIRLESTIR.bat 2>/dev/null | tr -d '\r' | grep -v '^ *$' ); }
kotu=0; bekle() { if grep -q "$2" <<<"$3"; then echo "✓ $1: $2"; else echo "✗ $1: '$2' yok → $3"; kotu=1; fi; }
H=$(sha256sum "$EXE" | cut -d' ' -f1); taklit "$H"
c=$(kos); bekle "sağlam" "TAMAM" "$c"; [ "$(sha256sum "$D/DestekOfis-Kurulum.exe" | cut -d' ' -f1)" = "$H" ] && echo "✓ birleşen dosya asılla aynı ($H)" || { echo "✗ birleşen dosya farklı"; kotu=1; }
rm -f "$D/DestekOfis-Kurulum.exe"; truncate -s -1000 "$D/DestekOfis-Kurulum.exe.parca1"
taklit "$(cat "$D/DestekOfis-Kurulum.exe.parca0" "$D/DestekOfis-Kurulum.exe.parca1" | sha256sum | cut -d' ' -f1)"
c=$(kos); bekle "yarım inen parça" "TUTMUYOR" "$c"; [ -e "$D/DestekOfis-Kurulum.exe" ] && { echo "✗ bozuk dosya silinmedi"; kotu=1; } || echo "✓ bozuk dosya bırakılmadı"
rm -f "$D/DestekOfis-Kurulum.exe.parca1"; c=$(kos); bekle "eksik parça" "bulunamad.*DestekOfis-Kurulum.exe.parca1" "$c" # Wine konsolu Türkçe harfi göstermiyor (kod sayfası); desen ASCII kısmına bakar
rm -rf "$D"; [ $kotu = 0 ] && echo "SONUÇ: üç hâl de beklendiği gibi" || { echo "SONUÇ: UYUŞMAZLIK"; exit 1; }
