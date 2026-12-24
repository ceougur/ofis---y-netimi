# 2.5.4 hazırlığı, ikinci çürütme turu (yalnız okuma): D3, D6, OH, OM, EK görev metinlerini üretir.
R='/home/user/ofis---y-netimi/docs/devir/'; D=R+'2.5.4-DEVAM/'
plan=open(R+'2.5.4-PLAN-TASLAK.md',encoding='utf-8').read().split('\n')
liste=open(R+'2.5.3-IS-LISTESI.md',encoding='utf-8').read().split('\n')
def bolum(bas):
    i=next(k for k,l in enumerate(plan) if l.startswith(bas)); j=next((k for k in range(i+1,len(plan)) if plan[k].startswith('### ') or plan[k].startswith('## ') or plan[k].strip()=='---'),len(plan))
    return '\n'.join(plan[i:j]).strip()
def kayit(*adlar):
    out=[]
    for a in adlar:
        s=[l for l in liste if l.startswith('- '+a+' (') or l.startswith('- '+a+' ')]
        assert s,a
        out+=s
    return '\n\n'.join(out)
girdi={
 'om':('# OM — GİRDİ (plan bölümü ve kullanıcı kararları AYNEN)\n\n'+bolum('### B.4')+'\n\n## Kayıtlar\n\n'+kayit('BM-254-OM-1','BM-254-OM-2','BM-254-OM-3')+'\n'),
 'ek':('# EK — GİRDİ (plan bölümü ve kullanıcı kararları AYNEN)\n\n'+bolum('### B.5')+'\n\n## Kayıtlar\n\n'+kayit('BM-254-EK-5','BM-254-EK-5B','BM-254-EK-6')+'\n'),
}
for k,v in girdi.items(): open(D+f'cz-{k}-girdi.md','w',encoding='utf-8').write(v)
SINIR=lambda k:f"""KESİN SINIRLAR
- PROGRAM, TEST, BETİK, TARAYICI KOŞMA: bu makinede 2.5.3'ün yayın kapısı koşuyor, ek yük sonuçları bozar. Yalnız okuma: cat, sed -n, grep, git show / log / blame / diff (python3 -I yalnız belge okumak için).
- Yazabileceğin TEK dosya: `/root/destek-ortam/254-hazirlik/{k}-curutme.md`. Depoya, başka klasöre yazma; commit, push, dal / ağaç değiştirme YOK. Canlı hizmete (site, Supabase, Vercel, Cloudflare) istek YOK; müşteri verisine ve anahtar dosyalarına dokunma.
- Program kodu: `/root/destek-ortam/ana-yk/son4` (2.5.3 son adayı 406a9842d; SALT OKUNUR). Eski sürüm: `git -C /home/user/ofis---y-netimi show v2.5.2:<dosya>`. Site kodu: `/home/user/destekofis` (main; SALT OKUNUR).
- İş listelerinin ve CLAUDE.md'nin satırları çok uzun: düzenli ifadeli grep takılabilir; python3 -I ile satır satır oku.
"""
ORTAK="""Sen bağımsız incelemecisin. Aşağıdaki tasarımın İDDİALARINI ve ÇÖZÜMÜNÜ koddan ÇÜRÜTMEYE çalış; onay vermek işin değil. Metin senden sonra kodu yazacak kişiye gidecek: yanlış bir cümle yanlış kod demektir.
"""
SON="""
DENETLE
(a) Kök neden ve 'koddan okundu' denen her cümle: gösterilen yer gerçekten bunu mu yapıyor? Başka bir yol aynı sonucu veriyor mu?
(b) Aynı alanı / düğmeyi / işlevi / ekran öğesini kullanıp tasarımda OLMAYAN komşu yol (kendi aramanla; aramanı yaz).
(c) Önerilen çözümün bozacağı bir kullanım, karar ya da test.
(d) Kabul hücreleri: beklenen, karar metninden mi geliyor; ayırt edici mi (hangi yanlış kod bu hücreyi geçerdi)? Eksik hücre var mı?
(e) Çözüm gerçekten en küçük mü; daha dar ve aynı sonucu veren bir yol var mı?
Koddan gösteremediğin iddiaya GÖSTERİLEMEDİ de. Kullanıcı kararları kuraldır, onları tartışma; ancak karar bir şeyi bozuyorsa neyi bozduğunu koddan göster.

NOT (en çok ~120 satır, sade Türkçe, her maddede dosya:satır): 1. Düzeltilmesi gerekenler (önem sırasıyla: önce veri kaybı / yanlış sayı / yanlış bilgi, sonra bozulan kullanım, sonra metin) · 2. Atlanan komşular · 3. Kabul hücreleri · 4. Çürütülemeyenler ·
5. GÖSTERİLEMEDİ / OKUNMADI. Kapsam dışı fikirler yalnız sonda 'ÖNERİ (kapsam dışı)' başlığında birer satır. Model adı hiçbir yere yazılmaz. HEDEF SÜRE ~15 dk; notunu bölüm bölüm yaz ki yarıda kesilirse kaybolmasın.
"""
ozel={
 'd3':f"""PAKET: D3 — Devir ekranı ve Devir Raporu metinleri. TASARIM: `{D}d3-tasarim.md`. KARARLAR (kural): `{D}hz-d3-girdi.md`.
EK İŞ (baş mimar kararı, planın B.0 bölümündeki 'ÖDEME HATIRLATMA' maddesi): devir uygulanınca o şirketin YÜRÜYEN toplu WhatsApp gönderimi durdurulacak ('Durduruldu (Devir)'; kalan kişiler 'almamış'; öbür şirketin işi sürer; Geri Al'dan sonraki
bugünkü 'Durduruldu (Geri Yükleme)' davranışı aynen). Bu işin kodda nerede yapılacağını, 'kime kaç kez' ilkesini (CLAUDE.md 'WHATSAPP' maddesi) bozup bozmadığını, zamanlanmış / bekleyen / yarıda kalmış işlerde ne olacağını ve devrin atomikliğine etkisini de sına.
ÖZELLİKLE: (1) 'zorunlu eş değişiklik' denen kalıp eşlemesi dışında aynı sözü çeviren / arayan başka yer; (2) ortak PDF çiziminde kart yüksekliğinin değişmesinin sayfa taşmasına etkisi; (3) Geri Al sonucunun hangi kayıttan okunacağı ve bu kaydın
Şirket Verisini Sıfırla, geri yükleme, ikinci devir sonrasında ne olduğu; (4) tek tıklama işleyicisinin sihirbaz ve oturum pencereleriyle çakışması.
""",
 'd6':f"""PAKET: D6 — uzun süren kilit işlemlerinde ekranın 30 saniyede vazgeçmesi. TASARIM: `{D}d6-tasarim.md`. KARARLAR (kural): `{D}hz-d6-girdi.md`.
ÖZELLİKLE: (1) 30 saniyelik sınırı koyan başka katman (tarayıcı istemcisi, vekil, uzak bağlantı kapıcısı, servis çalışanı, mobil) ve o sınır tetiklenince sunucuda işin sürüp sürmediği; (2) kullanıcı beklerken pencereyi kapatır / sayfayı yeniler / ikinci kez
basarsa ne olduğu (çift işlem); (3) aynı düzeni kullanan öbür uzun işler (devir uygula, geri al, yenile, geri yükleme, Excel yükleme) — değişiklik onları bozuyor mu; (4) hata yanıtı ile zaman aşımının ayrılması.
""",
 'oh':f"""PAKET: Ödeme Hatırlatma. TASARIM: `{D}oh-tasarim.md`. KARARLAR (kural): `{D}hz-oh-girdi.md` ve CLAUDE.md'deki 'WHATSAPP' maddesi ('KİME KAÇ KEZ' ilkesi) ile docs/GECMIS-KARARLAR.md'de orada anılan arşivler.
ÖZELLİKLE: (1) 'kime kaç kez' ilkesinin her maddesi (kesin almadı / almış olabilir / aldı / çıkmaz yok / taşınan veri) tasarımdaki her durumda tutuyor mu — özellikle devir, geri yükleme, şirket değiştirme, saat geri alınması, aynı telefonu paylaşan iki cari;
(2) tutar hangi hesaptan okunuyor (kart Kalan'ı mı, vadesi geçen mi, bakiye mi) ve devirli / iadeli / kilitli kartta ekrandaki sayıyla aynı mı; (3) hacim: 5.000 cari için yanıt süresi (ders 47: öğe başına ağır okuma yok); (4) Meta şablon kuralları ve
aydınlatma onayı; (5) süre tahmininin (TAM 2–2,5 gün) gerçekçi olup olmadığı — hangi iş sayılmamış?
""",
 'om':f"""PAKET: OM — Operatör Merkezi (site deposu). TASARIM ve KARARLAR: `{D}cz-om-girdi.md`. KOD: `/home/user/destekofis/web/assets/admin.js`, `/home/user/destekofis/supabase/lisans.sql` ve bunların çağırdığı her şey (sunucu uçları dahil); programın lisans /
firma bilgisi tarafı `/root/destek-ortam/ana-yk/son4`.
ÖZELLİKLE: (1) 'tasarım yalnız ekran tarafında kalır' iddiası: Özet kutularının, sekme sayılarının, 'Son hareketler' kutusunun ve 'Hareketler' sekmesinin sayıları / satırları ekranda mı hesaplanıyor, yoksa veritabanı işlevinden sınırlı (ör. son 12 / son 200)
mi geliyor? Sınırlı geliyorsa gruplama ve gizleme ekranda doğru yapılabilir mi? (2) OM-3'ün 'hiçbir kural 1 günden eski harekete bakmıyor' iddiası — lisans.sql'in BÜTÜN işlevlerinde hareket tablosunu okuyan her yer; silme işleminin bozacağı kayıt, kısıt, sayaç;
(3) 'deneme hakkı kurulum koduyla tutuluyor' iddiası; (4) 2 ay hesabı (takvim ayı, saat dilimi, ayın 31'i) ve sahte saatle denenebilirliği; (5) gizlenen ofis sonradan bilgi yazınca gerçekten geri gelir mi; (6) sayfanın telefonda ve klavyeyle kullanımı; (7) KVKK /
gizlilik metinlerinde (web/gizlilik, web/kvkk) kayıt saklama süresi yazıyorsa çelişki.
""",
 'ek':f"""PAKET: EK — ana ekrandan iki kartın kalkması ve 'Görev Ata'nın 'Görevler'in içine girmesi. TASARIM ve KARARLAR: `{D}cz-ek-girdi.md`. KOD: `/root/destek-ortam/ana-yk/son4` (client/, server/, test/, docs/kilavuz/). Prototip ve ölçümler: `/root/destek-ortam/ana-yedek/yedek-ana/d3/254-kart`.
ÖZELLİKLE: (1) kartların DOM'una (kimlik, sınıf, tıklama, sayı) bağlı BÜTÜN kod: ana ekran betikleri, mobil arayüz, kısayollar, testler, kılavuz ekran görüntüsü aracı; (2) kart şeridi hangi durumda hiç çizilmiyor / sonradan çiziliyor (yarış) — başlığa tutunan
öğelerin yeri her durumda doğru mu; (3) ince tek satırın (kalan iki kart) tıklama, süzgeç ve yazdırma davranışı; (4) 'Veri Sağlığı' düğmesinin yetkisi: bugün kartı kim görüyor, pencereyi kim açabiliyor; (5) menü düğmesi kalkınca: kalem penceresinde ('düğme adları')
kullanıcının daha önce değiştirdiği 'Görev Ata' adı ne olur (saklı ayar), sıralama / gizleme ayarı, rozet, Hızlı Arama, bildirimden göreve gitme, klavye odağı; (6) görev kaydedince listeye dönmenin, kayıt kartından açılan formda da istenip istenmediği.
""",
}
for k,v in ozel.items(): open(D+f'cz-{k}-istem.txt','w',encoding='utf-8').write(ORTAK+'\n'+v+'\n'+SINIR(k)+SON)
print('tamam')
