import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
def degis(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:90]); return s.replace(a,b)
p='2.5.5-IS-LISTESI.md'; s=oku(p)
i=s.index('| go | Gider Ödemesi,'); j=s.index('\n',i)
s=s[:i]+"| go | Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride uyarı | düzeltme turu BİTTİ (05e92aa28 = `t255-go-2`; D BM-255-GO-TUR): ekran senaryosu 102 / 102, komşu ekranlar ve gizli kabul temiz (tek açık hücre 7. adımın) · bağımsız göz `dk-go-3` SÜRÜYOR | birleşim · `go-sunucu`nun 7. adımı (devrin geçmişi ile gider karşılığı, §3.13) |"+s[j:]
i=s.index('| para | devredilmiş dosyada'); j=s.index('\n',i)
s=s[:i]+"| para | devredilmiş dosyada borç sırası; kartın Kalan'ı; yeni kart sınırı; ikinci yıl devri | `para-1` ve düzeltme turu BİTTİ, BİRLEŞTİ (898c9edbb) · tam test ve bağımsız göz `dk-para-3` SÜRÜYOR · şüpheli müşteride faturayı aşan tahsilatın kabulü YAZILDI (S-255-19 = A; dal claude/ajan-255-nr-ana; D BM-255-FAZLA-TAHSILAT) | onun birleşimi · `para-2` (ikinci yıl devri, geçen yılın kârı, bankadaki çek; H1–H36) · `para-3` (kartın Kalan'ı, yeni kart sınırı, iadenin küçülttüğü kart; L1–L21) |"+s[j:]
s=degis(s,'## A. KAPSAM VE DURUM (11:52 UTC 24.12.2026)',f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026)')
s=degis(s,'Birleşik kod: 89abbb2ad = `t255-birlesim-2` (dal claude/ajan-255-birlesim-ana).','Birleşik kod: 89abbb2ad = `t255-birlesim-2` (dal claude/ajan-255-birlesim-ana; üstünde yalnız test listeleri, uç ccd72833b).')
s=s.rstrip('\n')+f"""

- BM-255-FAZLA-TAHSILAT (BAŞ MİMAR KARARI, {T} UTC 24.12.2026; S-255-19 = A'nın uygulanışı, ana oturumda): şüpheli müşteride Kapatılacak Fatura'nın açığını aşan tahsilat kabul edilir; aşan kısım 120 / 128 ayrımında bağsız para gibi EN ESKİ açık şüpheli kayıttan düşer (kaydı bitirirse kalanı normal borçtan). Tek yerde yazıldı (kuyruğun kesiti; S-255-7'nin kilit kesintisi de aynı yoldan). DEĞİŞMEYENLER: çek / senedin fazlası (S181 = B), 'Normal Cari Hesaba İşle' (S56 = A), carinin BÜTÜN borcunu aşan tahsilat (S193 = C; ret cümlesi artık 'tahsilat carinin borcundan fazla' der). YAN ETKİ: önceden de kabul edilen bir sınıfta (başka normal borcu da olan müşteri) eski kayıtların 120 / 128 ayrımı düzelir, bakiye aynı; o ay kilitliyse 'Kural Değişikliği Farkı' uyarısı beklenir (sürüm notuna). ÇELİŞKİ DENETİMİ: S155 = A, S159 = A, S168 = B, S181 = B, S193 = C, S-255-7 okundu; S181'in yalnız TAHSİLAT yarısı kullanıcı yanıtıyla değişti.
"""
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p).rstrip('\n')
k+=f"""

- {T} UTC 24.12 — GO TURU: son kopyada ekran senaryosu 102 / 102 (takvim kartı dahil), alacak-nedeni 38, gunluk G9–G10 117 / 117 (bilinen tek kırmızı G9-1 kapandı), cari-vade-245 45, pil-karti-245 85, ekstre-ayrinti-245 37; gizli kabul defter 28 / 28, ekran 30 / 30, ekran2 17 / 17, para 66 / 68 (K1 = 7. adımın bilgi satırı; K4 = bilerek değişen cümle, betik güncellendi). F8'in eski 'hatası' kabul betiğinin adres kalıbıydı. Devredilen yılın avansında yazan iki yol kalıcı testte (05e92aa28). FAZLA TAHSİLAT (S-255-19): 13 + 1 hücre, eski kodda 9 kırmızı (beklenen 409'lar), beş mutantın dördü yakalandı, beşincisi eşdeğer (ayırıcı kaydın kalanını zaten aşmıyor); şüpheli-kuyruk testinin iki beklentisi ve devir-gecmis P25b bilerek değişti (kabul). Şüpheli ailesinin komşuları koşuyor; geri kalanı birleşik kodun tam testinde. `tyk-birlesik8-ekranlar-250` listesine `withPast` yazıldı (ccd72833b).
"""
yaz(p,k)
p='2.5.5-DEVAM/DURUM.md'; d=oku(p)
d=degis(d,"1. `go` turu: komşular → gizli kabul (255-dalga1/go; ekran betiği yeni kurala uyarlandı) → tek bağımsız göz (`dk-go-3`) → aday-255'e birleşim → tam testte.","1. Tam test bitince: `go-2` (05e92aa28 = `t255-go-2`) ve `nr` (fazla tahsilat; dal claude/ajan-255-nr-ana) aday-255'e birleşir → yeni tam test. `dk-go-3` çalışıyor.")
d=degis(d,"- Gider Ödemesi turunun komşuları: `/root/destek-ortam/ana-yk/ek-tmp/go2komsu.sh` (çıktılar go2-*.txt).\n","")
d=degis(d,"`go2-255` = 2e24fc6b9 (dal claude/ajan-255-go-2-ana)","`go2-255` = 05e92aa28 (dal claude/ajan-255-go-2-ana) · `nr-255` = S-255-19 (dal claude/ajan-255-nr-ana)")
d=degis(d," · S-255-19 (`assertNormalRoom`)","")
d=degis(d,"11:52 UTC 24.12.2026",f"{T} UTC 24.12.2026")
yaz(p,d)
p='2.5.2-DEVAM/ortam/etiket-defteri.txt'; e=oku(p).rstrip('\n')
e+="\n# t255-go-2: Gider Ödemesi'nin düzeltme turu (taban t255-birlesim-2; dal claude/ajan-255-go-2-ana) — dk-go-3 bunu inceler\nt255-go-2 05e92aa28\n"
yaz(p,e)
