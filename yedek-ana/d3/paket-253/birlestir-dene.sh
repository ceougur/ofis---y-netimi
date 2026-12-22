#!/bin/bash
# Birleştirme betiğinin üç hâli Wine'da (certutil Wine'da yok → aynı çıktıyı veren taklit; birleşen dosyanın özeti ayrıca sha256sum ile okunur).
# Kullanım: birlestir-dene.sh <parçaların klasörü> <asıl dosya> <kurulum | arsiv>
P=$1; ASIL=$2; TUR=$3; D=$(mktemp -d /root/destek-ortam/ana-yk/birlestir-XXXX) || exit 1
AD=$(basename "$ASIL"); [ "$TUR" = kurulum ] && { Z=BIRLESTIR-Kurulum.zip; B=BIRLESTIR.bat; } || { Z=BIRLESTIR-Arsiv.zip; B=BIRLESTIR-ARSIV.bat; }
export WINEPREFIX=/root/.wine-iscc WINEDEBUG=-all; W=/usr/lib/wine/wine; [ -x $W ] || W=wine
N=0; while [ -e "$P/$AD.parca$N" ]; do cp "$P/$AD.parca$N" "$D/" || exit 1; N=$((N+1)); done; [ $N -ge 2 ] || { echo "parça yok"; exit 1; }; S=$((N-1))
python3 -I -c "import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])" "$P/$Z" "$D" || exit 1
taklit() { printf '@echo off\r\necho SHA256 karma degeri:\r\necho %s\r\necho CertUtil: -hashfile komutu basariyla tamamlandi.\r\n' "$1" > "$D/certutil.bat"; }
kos() { ( cd "$D" && echo | timeout 60 "$W" cmd /c "$B" 2>/dev/null | tr -d '\r' | grep -v '^ *$' ); }
kotu=0; bekle() { if grep -q "$2" <<<"$3"; then echo "✓ $1: $2"; else echo "✗ $1: '$2' yok → $3"; kotu=1; fi; }
H=$(sha256sum "$ASIL" | cut -d' ' -f1); taklit "$H"
c=$(kos); bekle "sağlam ($N parça)" "TAMAM" "$c"; [ "$(sha256sum "$D/$AD" | cut -d' ' -f1)" = "$H" ] && echo "✓ birleşen dosya asılla aynı ($H)" || { echo "✗ birleşen dosya farklı"; kotu=1; }
rm -f "$D/$AD"; truncate -s -1000 "$D/$AD.parca$S"
taklit "$(for i in $(seq 0 $S); do cat "$D/$AD.parca$i"; done | sha256sum | cut -d' ' -f1)"
c=$(kos); bekle "yarım inen parça" "TUTMUYOR" "$c"; [ -e "$D/$AD" ] && { echo "✗ bozuk dosya silinmedi"; kotu=1; } || echo "✓ bozuk dosya bırakılmadı"
rm -f "$D/$AD.parca$S"; c=$(kos); bekle "eksik parça" "bulunamad.*parca$S" "$c" # Wine konsolu Türkçe harfi göstermiyor (kod sayfası); desen ASCII kısmına bakar
rm -rf "$D"; [ $kotu = 0 ] && echo "SONUÇ: üç hâl de beklendiği gibi" || { echo "SONUÇ: UYUŞMAZLIK"; exit 1; }
