# dar12 kalan-dugme — bulgular (s1.mjs, üç ağaç; çıktılar s1-*.txt)
1. Geri verilen para BAŞKA borcun ödemesiyse, kartın kendi tahsilatından düşülüyor: E 300 öde+geri, A taksidi karttan 300 → YENİ 900, ÖNCEKİ 600 (doğru 600), ESKİ 900. s1 a, b, g
2. Alacak Yaz 300 + 300 parayla geri verildi → YENİ 600, ÖNCEKİ 900 (doğru), ESKİ 900. s1 e
3. Peşin 200 satırı silinip düğme (800 gelmiş) → YENİ 200, ÖNCEKİ 100 (doğru), ESKİ 900. s1 h
Rastgele: rast.mjs tohum 7×60, 2024×150 (ucr.sh): düzelen 94, bozulan 7. Kalan X'lerin bir bölümü kendi modelimin indirim sırası (540/560); iade + Alacak Yaz ve iade + başka borç aileleri gerçek.
s2/s3 ekleri: 300 al + 100 Alacak Yaz + 100 geri (tek satış, bakiye 600): YENİ 500, ÖNCEKİ 600. 300 al + 100 alacak + 300 geri (bakiye 800): YENİ 700, ÖNCEKİ 600.
Şüphe: kendi çeki karşılıksız (own && kind debt) satırı total ile değiştiriliyor mu? -> s4
Kesin kanıt: kanit.mjs (ikizli) -> kanit-{birlesim3,rapor4,y8,eski}.txt. Kartsız / yeni fatura / alış / makbuz: rast2.mjs tohum 11 x 90, YENİ = İKİ ÖNCEKİ, fark 0.
Testin dişi: kalan-avans-258 "geri verildi" satırlarının hepsi tek borçlu ve Alacak Yaz'sız; 1 ve 2'yi yakalamaz.
