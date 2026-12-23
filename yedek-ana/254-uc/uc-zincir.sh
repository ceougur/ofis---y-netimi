#!/bin/bash
# uc-zincir.sh — üç küçük düzeltmenin geniş koşusu (son aday ağacında komşu; sürüm kodunda seri; iki atılacak kopyada mutant). Hepsi ortak kuyruktan. Özetler: r-ik3/uc-ist.txt, r-uc/zincir.txt, mutant/uc-m1.txt, uc-m2.txt
H=/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2; B=/root/destek-ortam/ana-yk; cd $H || exit 1; mkdir -p r-uc
echo "$(date -u +%H:%M:%S) KOMŞU"; ONCELIK=4 bash komsu-uc.sh $B/aday-254 uc-ist Europe/Istanbul 2>&1 | tail -12 | cut -c1-240
echo "$(date -u +%H:%M:%S) SERİ"; ONCELIK=5 bash uc-tur.sh > r-uc/zincir.txt 2>&1; tail -45 r-uc/zincir.txt | cut -c1-300
echo "$(date -u +%H:%M:%S) MUTANT"
ONCELIK=6 bash mutant-uc.sh $B/ik3-kirmizi uc-m1 kart-sirasi-yok yer-tasinmaz yer-hep-sonrakinin vadeye-bakilmaz one-alma-yok toplam-kurali-yok toplam-yeter tek-kart-kurali-yok > /dev/null 2>&1 &
ONCELIK=6 bash mutant-uc.sh $B/b2-dene uc-m2 duran-payin-artani-yersiz en-eskiden-konur neden-hep-eski kalem-bakilmaz kalem-ters yil-sabit evrakta-yok harekette-yok > /dev/null 2>&1 &
wait; cat mutant/uc-m1.txt mutant/uc-m2.txt | grep -E "^##|çıkış|UYGULANAMADI|BİTTİ" | cut -c1-140
echo "$(date -u +%H:%M:%S) ZİNCİR BİTTİ"
