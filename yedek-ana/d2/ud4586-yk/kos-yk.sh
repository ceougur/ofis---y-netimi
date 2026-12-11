#!/bin/bash
# 2.5.2 UD4586 TEK DÜZELTME TURU — ANA OTURUM YENİDEN KOŞUSU (ders 16; BM-SURE-1: ajanın ANA YANIT commit'inden paralel; iş listesi D BM-UD4586-BASLA).
# Kullanım: kos-yk.sh <iş> <commit (9 hane)>
#   yeni  : ajanın YENİ test dosyaları (t252-ud4586-taban..commit farkında eklenen test/**/*.test.mjs) yeni ağaçta, UTC + İST — beklenen: hepsi YEŞİL
#   eski  : aynı yeni test dosyaları TABAN ağacında (t252-ud4586-taban; yalnız EKLENEN test / fikstür dosyaları kopyalanır — ders 51), UTC + İST —
#           beklenen: KIRMIZI ve nedeni ajanın raporundaki 'tabanda beklenen neden' (ileti okunur — ders 7, 38); yeşil kalan test DİŞSİZ sayılır
#   tohum : UD #4586'nın kırmızı altı tohumu (4 5 6 7 8 10) YAMASIZ, UTC, 5.000 işlem (kos-tohum.sh) — beklenen: çıkış 0, son satır 'kuruşu kuruşuna tutarlı';
#           kart Toplam'ları BM-UD4586-TOL (4)'teki modelin sayısında (motor ilk uyuşmazlıkta durur; geçmesi kartın modelle aynı olduğunu gösterir)
#   kahin : kâhin defter + cari, UTC + İST — B2 / son aday tabanı: defter 187 denetim 0 fark; cari 30.986 / 30.986 (629 bilinen) çıkış 0; farklı her sayı okunur
#   komsu : ders 10 geniş komşu (fatura iadesi + taksit kartı geçen test dosyaları) + İş 3 dar listesi + kilit 4b ailesi + ders 60 (mutabakat + güvenilirlik)
#           + kaynak tarayıcılar (ders 58), UTC + İST, ≤ ~30 dk'lık parçalar — beklenen: hepsi YEŞİL; değişen beklenti yalnız ajanın raporunda gerekçeli olanlar
# 11.12 ud4586c: DOSYA SINIRI'na server/lib/obligation-input.mjs eklendi (BAŞ MİMAR KARARI BM-UD4586-SINIR-1 — sıranın girdi kurucusu).
# 11.12 ud4586d: DOSYA SINIRI'na server/routes/ledger.mjs (kilit yazan ortak işlevden yalnız çağrı) ve server/app.mjs (açılışta yalnız çağrı) eklendi — görev metni DOSYA SINIRI (BM-UD4586D-0).
# 11.12 ud4586d G34: EKSTRA_DEGISEN="<yol> ..." — DEĞİŞMİŞ (eklenmemiş) test dosyaları da eski ağaca kopyalanıp koşulur (ders 7: yeni beklenti eski kodda kırmızı); koşudan sonra git checkout ile geri alınır.
# 11.12 ud4586e: DOSYA SINIRI'na server/routes/plans.mjs eklendi (K8 — kilitli hâlde kartın kendi hesabı; görev metni BM-SORU-39 / BM-UD4586E-K8);
#   EKSTRA_YENI="<yol> ..." — yeni işinde önceki turların test dosyaları da (b / c / d + kaynak taraması) aynı ağaçta, iki TZ.
# Her iş ayrı arka plan işi (dış sınır 2 saat; ders 50 / 55). Kırmızı parça yeşil için YENİDEN KOŞULMAZ (ders 20). Kanıt commit'e göre klasörlenir.
ANA=/home/user/ofis---y-netimi
B=/root/destek-ortam/ana-yk
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/ud4586-yk
SP=/tmp/claude-0/s/464153500745/scratchpad/ud4586-yk
IS=${1:?iş: yeni | eski | tohum | kahin | komsu}
C=${2:?commit (9 hane)}
TABAN=${TABAN:-t252-ud4586-taban}   # 11.12 ud4586c: eski kırmızısı b506d2bd0'a karşı da koşulur (TABAN=b506d2bd0)
TK=$(git -C "$ANA" rev-parse --short=9 "$TABAN^{commit}") || exit 1
W=$B/ud4586-yeni-$C
E=$B/ud4586-eski; [ "$TABAN" = t252-ud4586-taban ] || E=$B/ud4586-eski-$TK
KD=$D/kanit/$C
OZ=$D/ozet-$IS-$C.txt; [ "$TABAN" = t252-ud4586-taban ] || OZ=$D/ozet-$IS-$C-taban-$TK.txt
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { echo "grup rss $(( $(awk '/^total_rss /{print $2}' $CG/memory.stat) / 1048576 )) MB, kullanım $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB"; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8 TMPDIR=$B/tmp-ud4586-$IS PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/ud4586-yk && git commit -q -m "$1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "yedek-ana: UD4586 yeniden kosu $C - $1" ) >> "$D/yedek.log" 2>&1
}
temiz() { [ -z "$(git -C "$1" status --porcelain | grep -v node_modules)" ]; }
kur() {  # $1 klasör, $2 commit — git worktree --detach (ders 23 / 54)
  [ -d "$1" ] || git -C "$ANA" worktree add --detach "$1" "$2" >/dev/null 2>&1 || { echo "kopya kurulamadı: $1 $2" >> "$OZ"; return 1; }
  [ "$(git -C "$1" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$2^{commit}")" ] || { echo "kopya yanlış commit: $1" >> "$OZ"; return 1; }
  [ -e "$1/node_modules" ] || ln -s "$ANA/node_modules" "$1/node_modules" || return 1
}
kos() {  # $1 ad, $2 TZ, $3 sn, $4 ağaç, gerisi komut
  local ad=$1 tz=$2 sn=$3 k=$4; shift 4
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
  ( cd "$k" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad-$C.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^\[kanit\]' "$D/$ad-$C.out" | tail -1 | cut -c1-260); $(grup)" >> "$OZ"
  grep -E '^not ok|^# (tests|pass|fail|cancelled|skipped|todo) ' "$D/$ad-$C.out" | head -40 | sed 's/^/    /' >> "$OZ"
  yedekle "$ad cikis $r"
}
kur "$W" "$C" || exit 1
temiz "$W" || { echo "$(date -u +%H:%M:%S) yeni ağaç temiz değil — DUR" >> "$OZ"; exit 1; }
[ -z "$(git -C "$ANA" diff --name-only "$TABAN" "$C" -- server client tools package.json package-lock.json .github | grep -v -E '^server/routes/invoices\.mjs$|^server/lib/invoice-settle\.mjs$|^server/lib/obligation-queue\.mjs$|^server/lib/devir/archive-invoices\.mjs$|^server/lib/obligation-input\.mjs$|^server/routes/ledger\.mjs$|^server/app\.mjs$|^server/routes/plans\.mjs$')" ] \
  || { echo "$(date -u +%H:%M:%S) DOSYA SINIRI DIŞINDA değişiklik: $(git -C "$ANA" diff --name-only "$TABAN" "$C" -- server client tools package.json package-lock.json .github | tr '\n' ' ') — DUR" >> "$OZ"; exit 1; }
mapfile -t YENI < <(git -C "$ANA" diff --name-only --diff-filter=A "$TABAN" "$C" -- 'test/*.test.mjs' 'test/**/*.test.mjs' | grep -E "${YENI_FILTRE:-.}")
echo "$(date -u +%H:%M:%S) BAŞLADI $IS commit $C; yeni test dosyaları: ${YENI[*]:-YOK}; değişen kod: $(git -C "$ANA" diff --stat "$TABAN" "$C" -- server | tail -1); yük $(cat /proc/loadavg); $(grup)" >> "$OZ"
case $IS in
  yeni)
    [ ${#YENI[@]} -gt 0 ] || { echo "yeni test dosyası yok — DUR" >> "$OZ"; exit 1; }
    EY=(${EKSTRA_YENI:-}); echo "    ek (önceki turlar): ${EY[*]:-yok}" >> "$OZ"
    for tz in UTC Europe/Istanbul; do n=${tz/Europe\/Istanbul/IST}; kos ud4586-yk-yeni-$n "$tz" 1800 "$W" node --test --test-concurrency=2 "${YENI[@]}" "${EY[@]}"; done ;;
  eski)
    [ ${#YENI[@]} -gt 0 ] || { echo "yeni test dosyası yok — DUR" >> "$OZ"; exit 1; }
    kur "$E" "$TABAN" || exit 1
    temiz "$E" || { echo "taban ağacı temiz değil (önceki kopya kalıntısı?) — DUR" >> "$OZ"; exit 1; }
    mapfile -t EK < <(git -C "$ANA" diff --name-only --diff-filter=A "$TABAN" "$C" -- test)
    DEG=(${EKSTRA_DEGISEN:-})
    for f in "${EK[@]}" "${DEG[@]}"; do mkdir -p "$E/$(dirname "$f")" && git -C "$ANA" show "$C:$f" > "$E/$f" || exit 1; done
    echo "    taban ağacına kopyalanan (EKLENEN): ${EK[*]}; (DEĞİŞMİŞ, ders 7): ${DEG[*]:-yok}" >> "$OZ"
    for tz in UTC Europe/Istanbul; do n=${tz/Europe\/Istanbul/IST}; kos ud4586-yk-eski-$TK-$n "$tz" 1800 "$E" node --test --test-concurrency=2 "${YENI[@]}" "${DEG[@]}"; done
    for f in "${EK[@]}"; do rm -f -- "$E/$f"; done
    for f in "${DEG[@]}"; do git -C "$E" checkout -q -- "$f"; done
    temiz "$E" || echo "    taban ağacı koşudan sonra temiz değil: $(git -C "$E" status --porcelain | head -5 | tr '\n' ' ')" >> "$OZ" ;;
  tohum)
    O=$D/tohum-$C
    ( bash "$SP/kos-tohum.sh" "$W" "$O" 4 5 ) & p1=$!
    ( bash "$SP/kos-tohum.sh" "$W" "$O" 6 7 ) & p2=$!
    ( bash "$SP/kos-tohum.sh" "$W" "$O" 8 10 ) & p3=$!
    wait $p1 $p2 $p3
    cat "$O/ozet.txt" >> "$OZ"
    for t in 4 5 6 7 8 10; do cp "$O/t$t.out" "$O/t$t.txt" 2>/dev/null; done
    yedekle "tohum bitti" ;;
  kahin)
    for tz in UTC Europe/Istanbul; do
      n=${tz/Europe\/Istanbul/IST}
      kos ud4586-yk-kahin-defter-$n "$tz" 1500 "$W" npm run test:kahin-defter
      kos ud4586-yk-kahin-cari-$n "$tz" 3000 "$W" npm run test:kahin-cari
    done ;;
  komsu)
    mapfile -t GENIS < <(cd "$W" && git grep -l -E "sale_return" -- 'test/*.test.mjs' | xargs grep -l -E "installment|taksit|card|kart")
    mapfile -t DAR < <(cd "$W" && { git grep -l -E "lockAwareReturn|lockKept|S-KS35-2|S-K4B3-2|ownCutItems|coverCuts|ownTarget|repairOwnCards" -- 'test/*.test.mjs'; ls test/kilit4b*.test.mjs; })
    # BM-UD4586-AJ-1 = A (11.12): tek borç sırası değişti → doğrudan sıra testleri de komşu (ders 10)
    mapfile -t SIRA < <(cd "$W" && git grep -l -E "obligation-queue|buildObligations|doubtfulBefore|calendarState|returnBondGate|withPosRefunds|withDevir" -- 'test/*.test.mjs')
    # BM-UD4586-DVR-1 = A (11.12): devirli dosyada arşiv başvurulu iade → arşiv iadesi testleri de komşu (ders 10)
    mapfile -t ARSIV < <(cd "$W" && git grep -l -E "arsiv:|archive_refs|writeReturnArchiveRef|returnable" -- 'test/*.test.mjs')
    mapfile -t D60 < <(cd "$W" && ls test/mutabakat-*.test.mjs test/banka-210-mutabakat-araci.test.mjs test/guvenilirlik-221-*.test.mjs)
    TARAYICI=(test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs)
    mapfile -t K1 < <(printf '%s\n' "${DAR[@]}" "${SIRA[@]}" "${ARSIV[@]}" "${GENIS[@]}" "${TARAYICI[@]}" | awk '!g[$0]++' | grep -v -x -F -f <(printf '%s\n' "${YENI[@]}" "${D60[@]}"))
    echo "    komşu: geniş ${#GENIS[@]}, dar ${#DAR[@]}, sıra ${#SIRA[@]}, arşiv iadesi ${#ARSIV[@]}, ders 60 ${#D60[@]}, tarayıcı ${#TARAYICI[@]} → birleşik ${#K1[@]} + ders 60 ${#D60[@]} dosya" >> "$OZ"
    printf '%s\n' "${K1[@]}" > "$KD/komsu-listesi.txt"; printf '%s\n' "${D60[@]}" > "$KD/ders60-listesi.txt"
    PB=${PARCA_BOYU:-28}
    for tz in UTC Europe/Istanbul; do
      n=${tz/Europe\/Istanbul/IST}
      i=0; k=1
      while [ $i -lt ${#K1[@]} ]; do
        kos ud4586-yk-komsu-$n-p$k "$tz" 1800 "$W" node --test --test-concurrency=2 "${K1[@]:$i:$PB}"
        i=$((i + PB)); k=$((k + 1))
      done
      kos ud4586-yk-ders60-$n "$tz" 1800 "$W" node --test --test-concurrency=2 "${D60[@]}"
    done ;;
  *) echo "bilinmeyen iş $IS" >> "$OZ"; exit 1 ;;
esac
temiz "$W" || echo "$(date -u +%H:%M:%S) YENİ AĞAÇ KOŞUDAN SONRA TEMİZ DEĞİL: $(git -C "$W" status --porcelain | grep -v node_modules | head -5 | tr '\n' ' ')" >> "$OZ"
echo "$(date -u +%H:%M:%S) $IS BİTTİ; yük $(cat /proc/loadavg); $(grup)" >> "$OZ"
yedekle "$IS bitti"
