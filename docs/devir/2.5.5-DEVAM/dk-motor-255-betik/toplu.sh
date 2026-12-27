# toplu.sh "<ad> <boz> <motor> <agirlik K|S|-> <islem> <tohum>" ... — tek yer içinde art arda (hepsi 235 sn içinde)
K=/root/destek-ortam/dk-motor-255
KART='{"satis":22,"cari":9,"kart":14,"iade":12,"fatura-satis":18,"fatura-iptal":12,"fatura-iade":2,"taksit-tahsil":6,"kart-kapat":1,"supheli-borc":0,"supheli-tahsil":0,"supheli-al":0,"supheli-karsilik":0,"supheli-degersiz":0,"supheli-cikar":0,"supheli-sil":0}'
SUP='{"satis":1,"cari":0,"kart":0,"iade":0,"fatura-satis":0,"fatura-iptal":0,"fatura-iade":0,"taksit-tahsil":0,"kart-kapat":0,"supheli-borc":10,"supheli-tahsil":10,"supheli-al":12,"supheli-karsilik":10,"supheli-degersiz":1,"supheli-cikar":1,"supheli-sil":7}'
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp NODE_NO_WARNINGS=1
for is in "$@"; do unset DK_HESAP; set -- $is; cd $K/bozuk; [ $2 = yok ] && cd $K/temel
 case $4 in K) export DK_AGIRLIK="$KART" DK_MUSTERI=2;; H) export DK_AGIRLIK="$KART" DK_MUSTERI=2 DK_HESAP=1;; V) export DK_AGIRLIK='{"satis":16,"cari":26,"kart":8,"iade":2,"fatura-satis":20,"fatura-iptal":16,"fatura-iade":0,"taksit-tahsil":2,"kart-kapat":0,"supheli-borc":0,"supheli-tahsil":0,"supheli-al":0,"supheli-karsilik":0,"supheli-degersiz":0,"supheli-cikar":0,"supheli-sil":0}' DK_MUSTERI=1 DK_HESAP=1;; T) export DK_AGIRLIK="$KART" DK_MUSTERI=1;; S) export DK_AGIRLIK="$SUP" DK_MUSTERI=3;; -) export DK_AGIRLIK='{}' DK_MUSTERI=3;; esac
 DK_BOZ=$2 DK_MOTOR=$3 DK_ISLEM=$5 node test/mutabakat/dk-kos.mjs $6 > $K/cikti/$1.txt 2>&1; echo "CIKIS $?" >> $K/cikti/$1.txt; done
