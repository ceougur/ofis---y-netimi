#!/bin/bash
# D4c TUR 2 — komşu test listesi + koşusu (ders 10, 58; D4a TUR 12'nin komsu.sh'ından). Kullanım: komsu.sh <kod kökü> <TZ> <ad> [liste|kos <parça no> <parça sayısı>]
ROOT="$1"; TZV="$2"; AD="$3"; IS="${4:-liste}"
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$S/d4c2
cd "$ROOT" || exit 1
L=$D/komsu-liste.txt
if [ "$IS" = liste ]; then
{
  # Değişen işlevlerin çağıranları (uzaklık 2): arşiv kipi / oturum kipi (app.mjs), devir uçları, Yenile, takas, arşiv kaydı, devir yedekleri, Geri Al,
  # iletiler, açılış fişi (ledger-vouchers), cari hareket bağı (routes/accounts), Kapatılacak Fatura seçicisi (routes/invoices), evrak tahsile ver (routes/cheques).
  git grep -lE 'hofArchive|archiveGate|ARCHIVE_READ_ONLY|archive-read-only|/api/admin/devir|devir-oncesi|devirYearsOf|archiveOf\(|addArchive|updateArchive|reconcileArchives|arsiv-kaydi|listDevirBackups|createDevirBackupFor|devirBackupTitle|iletiler\.mjs|devirIletisi|iletiDenetimi|ledger-vouchers|openingVoucher|devir-____-kalem|kalem-inv|pay=open|pay: "open"|collections|tahsile|given_date|maintenance\.enter|bakim-kipi|maintenance' -- 'test/*.test.mjs'
  ls test/sema-kapisi-bs7*.test.mjs test/devir-*.test.mjs
  # Komşu sayılan akışlar (istem 9.1): Şirket Verisini Sıfırla, yedek / geri yükleme, iki şirket, mobil özet, WhatsApp Gönderimler.
  git grep -lE 'companies/sirket-00[12]/reset|/reset"|restore|geri-yukle|mobil.*ozet|mobile-summary|/api/workspace/whatsapp|wa_jobs|Gönderimler' -- 'test/*.test.mjs'
  echo test/sirketler-217.test.mjs
  for f in lisans-servisi-izolasyonu platform-tasinabilirlik yazim-duzeni ci-kapi-listesi kanit-araci; do echo "test/$f.test.mjs"; done
} | sort -u | while read -r f; do [ -f "$f" ] && echo "$f"; done > $L
wc -l < $L
exit 0
fi
P=$5; N=$6
mkdir -p /dev/shm/d4c2-tmp $D/kanit
mapfile -t ALL < $L
PART=()
for i in "${!ALL[@]}"; do [ $(( i % N )) -eq $(( P - 1 )) ] && PART+=("${ALL[$i]}"); done
printf '%s\n' "${PART[@]}" > $D/komsu-$AD-p$P.liste
echo "parça $P/$N: ${#PART[@]} dosya · başta yük $(cat /proc/loadavg)"
export TZ="$TZV" TMPDIR=/dev/shm/d4c2-tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR="$D/kanit"
timeout -k 5 2700 bash $S/yuk-kilit.sh node /home/user/ofis---y-netimi/.claude/worktrees/agent-ae0fbd09519f579f8/tools/kanit.mjs kos "d4c2-komsu-$AD-p$P" -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 "${PART[@]}" > "$D/komsu-$AD-p$P.out" 2>&1
echo "çıkış $?"
grep -E "^# (tests|pass|fail|cancelled|skipped|todo)" "$D/komsu-$AD-p$P.out" | tr '\n' ' '; echo
grep -E "^not ok|^    not ok" "$D/komsu-$AD-p$P.out" | head -20
echo "sonda yük $(cat /proc/loadavg)"
