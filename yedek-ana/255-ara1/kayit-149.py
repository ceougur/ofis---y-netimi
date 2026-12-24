import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
oku=lambda p: open(K+p,encoding='utf-8').read()
def yaz(p,t): open(K+p,'w',encoding='utf-8').write(t)
p='2.5.5-IS-LISTESI.md'; t=oku(p)
a='| son aday | bütün paketler birleşince |'
assert t.count(a)==1
t=t.replace(a,'| süzgeç | 2.5.5\'in kullanıcının göreceği her yeni davranışı, bugünkü programla yan yana (kullanıcıya SÖZ, 14:41) | İLK TUR BİTTİ (tablo `docs/devir/2.5.5-DEVAM/isleyis-suzgeci.md`): beş bulgu; ikisi kodda düzeltildi (457dc9ebf), üçü belge / kılavuz cümlesi | `fatura-2`, `para-2`, `para-3` birleşince aynı süzgeç; ekran ayağı son adayın yürüyüşünde |\n'+a)
t=t.rstrip('\n')+f"""
- BM-255-ISLEYIS-1 (BAŞ MİMAR KARARLARI, {T} UTC 24.12.2026; öneri süzgecinin ilk turu, 2.5.4 ile `t255-birlesim-5` yan yana; tablo `2.5.5-DEVAM/isleyis-suzgeci.md`): (1) İS-1: "Bu caride hep işaretli gelsin" tek ödemenin kutusu kaldırılınca KAPANMAZ, kutu görünür kalır, seçim yalnız kendi kutusundan kapanır (go iş emrinin 5. hücresi bununla değişti; telefon zaten böyleydi). (2) İS-2: Düzenle'de değişmeyen peşin ve mal satırı ilk yazan kişide kalır; eklenen ya da tutarı / yolu / hesabı değişen satır düzenleyenindir (Kasa Hareketleri'nde "kim aldı"). S-255-12 = A'nın yeri (sıra) aynen. (3) Kılavuz ve sürüm belgesi: bir kısmı avans olan ödeme iki kayıt; ödünç verilen kişi Müşteri türü; "2.5.3 ile devir" cümlesi çıktı. (4) Tam testin tek kırmızısı (`devir-d3-acik`) eski beklenti: satırın yazıldığı an artık updated_at'te.
  ÇELİŞKİ DENETİMİ: S-255-12 = A, S-PG-1…9, S-255-6 = A, S-255-3 = A, S-255-16 = A, D BM-254-DEVIR-YOK okundu; aykırı karar yok (S-PG kararları "hep"in ne zaman kapanacağını söylemiyor)."""+'\n'
yaz(p,t)
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p).rstrip('\n')
k+=f"""

- {T} UTC 24.12 — SIKIŞTIRMADAN DÖNÜŞ (sayaç 1; zorunlu okuma yok). İŞLEYİŞ SÜZGECİ ilk tur: 2.5.4 ve `t255-birlesim-5` üzerinde aynı 196 adım (iptal / sil / aynı numara, taksitli × 6 tahsilat × 2 yön, elle vade × 4 × 3, iadeli, mahsuplu, aynı gün iki fatura × 4, tedarikçi avansı × 4, Alacak Yaz / davalık, çek, KDV mahsuplu ay); farkların hepsi kararlı yerlerde, iki sürümde de Mutabakat Testi temiz. Ayrı deneme (iki kullanıcı): 400 TL peşini ekleyen Mehmet, raporda Ayşe → İS-2. Yeni testler eski kodda beklenen nedenle kırmızı (0o2: '400.0 admin'; hücre 5: 'hep' gizli), yeni kodda yeşil. Tam test 00. parça: 1.973 / 1.974, tek kırmızı `devir-d3-acik` (eski beklenti; düzeldi). `dk-son-3`ün ara notundan İptal Et'te çift tık (iki pencere) ve silinmiş belge (sessiz) düzeltildi (9c3e2d021); raporu sürüyor. Komşu testler sırada (is1-k1, is1-k2).
"""
yaz(p,k); print('yazıldı',T)
