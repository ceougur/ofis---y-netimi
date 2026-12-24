#!/bin/bash
# onizle: ana oturumun koşuları (gizli kabul + düğme, ajanın testleri iki saat diliminde, komşular, entegratör senaryosu). Çıktılar onizle/zincir-*.txt
A=/root/destek-ortam/ana-yk/onizle-255; D=/root/destek-ortam/255-dalga1; O=$D/onizle
export ONCELIK=${ONCELIK:-4} YER_BEKLE=7000
cd $D && YAMA=1 KOK=$A SURE=170 CIKTI=zincir-kabul.txt bash kos.sh onizle kabul-onizle.mjs > /dev/null; echo "kabul (düğmeyle) $? · $(grep '^hücre' $O/zincir-kabul.txt)"
export TMPDIR=$O/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1; cd $A || exit 1
for Z in UTC Europe/Istanbul; do
  z=${Z##*/}
  TZ=$Z bash /root/destek-ortam/yuk-yer.sh timeout -k 5 170 node --test --test-reporter=spec test/hof-xslt-255.test.mjs test/ebelge-240-gorunum.test.mjs test/einvoice-240-resmi-gorunum.test.mjs > $O/zincir-birim-$z.txt 2>&1; k=$?; echo "birim $z $k · $(grep -E '^ℹ (tests|pass|fail|cancelled|skipped) ' $O/zincir-birim-$z.txt | sed 's/^ℹ //' | tr '\n' ' ')"
  TZ=$Z bash /root/destek-ortam/yuk-yer.sh timeout -k 5 280 node test/e2e/senaryo-onizle-255.mjs > $O/zincir-ekran-$z.txt 2>&1; k=$?; echo "ekran $z $k · $(tail -n 1 $O/zincir-ekran-$z.txt | cut -c1-160)"
done
TZ=UTC LANG=C.UTF-8 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 560 node test/e2e/senaryo-entegrator-240.mjs > $O/zincir-entegrator.txt 2>&1; k=$?; echo "entegratör-240 $k · $(tail -n 1 $O/zincir-entegrator.txt | cut -c1-160)"
TZ=Europe/Istanbul bash /root/destek-ortam/yuk-yer.sh timeout -k 5 560 node --test --test-reporter=spec --test-concurrency=2 $(ls test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs test/banka-210-arayuz.test.mjs test/banka-220-kredi-karti-metin.test.mjs test/devir-metin-254.test.mjs test/disa-aktarim-dugmeleri.test.mjs test/duzenleme-pencereleri.test.mjs test/gg243-cekirdek-kaynak.test.mjs test/kalan-metin-246.test.mjs test/kilavuz-metin-denetle.test.mjs test/personel-ozluk-244.test.mjs test/tablo-hucre-bicim.test.mjs test/tyk-birlesik8-ekranlar-250.test.mjs test/updater.test.mjs test/wa-resim-254.test.mjs test/whatsapp-g1-graph-surum-250.test.mjs test/yetki-gorunurluk.test.mjs 2>/dev/null) > $O/zincir-komsu.txt 2>&1; k=$?; echo "komşu $k · $(grep -E '^ℹ (tests|pass|fail|cancelled|skipped) ' $O/zincir-komsu.txt | sed 's/^ℹ //' | tr '\n' ' ')"
