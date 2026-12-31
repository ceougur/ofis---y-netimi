# docs/devir/2.5.8-EKSIK-TARAMASI.md üretir (ana oturum, 31.12.2026). python3 -I eksik-uret.py <sinif.json> <sonuc.json> <cikti.md>
import json,sys,re
S=json.load(open(sys.argv[1],encoding='utf8')); R={a['id']:a for x in json.load(open(sys.argv[2],encoding='utf8')) for a in x['denetim']['acik']}
assert set(S)==set(R),(set(R)-set(S),set(S)-set(R))
S['T1-57']='OPERATOR'
AYRI={'T1-41','T1-57'}  # metni depoya yazılmaz, ayrı notta
DENENECEK='T1-42 T1-43 T1-44 T1-45 T1-46 T1-47 T2-68 T2-69 T3-68 T3-70 T4-18 T4-19'.split()
# grup: başlık · koşuldu mu · paket · karar
G={
'S01':('Değersiz yazılan alacak, devirden sonra "Tahsil Edilen" görünüyor (0 / 500 → 500 / 0); Kalan doğru','ana oturum koştu','DEVİR','SORULUR'),
'S02':('Devirden sonra carideki Fatura kutusunun satış ve alış toplamı 0','ana oturum koştu (1.400 / 650 → 0 / 0)','DEVİR','SORULUR'),
'S03':('Devirden sonra cari kartında Borç / Alacak toplamı büyüyor, bakiye aynı','ana oturum koştu (3.600 / 1.250 → 6.100 / 3.750)','DEVİR','SORULUR'),
'S04':('Ciro edilip karşılıksız çıkan çek: gecikme yaşı 90+ yerine 1–30 gün, Açık Faturalar\'da yok','ana oturum koştu','DEVİR','SORULUR'),
'S05':('Devirden önce yazılmış Ocak iadesi devirden sonra iptal edilince kart 600\'de kalıyor (doğrusu 900), Gecikmiş 300 eksik','ana oturum koştu','DEVİR','SORULUR'),
'S06':('Dönem kilitliyken iade alınmış kartta Kalan 600 iken 900 tahsilat sorusuz geçiyor, müşteri 300 alacaklı kalıyor','ana oturum koştu','KART','SORULUR'),
'S07':('Sadece Bakiyeyi Aktar ile devredilen dosyada taksit çeki dönünce kart Kalan\'ı 400, bakiye 600; iade "Tahsil Edilen"de','ana oturum koştu','DEVİR','SORULUR'),
'S08':('İkinci yıl devrinden (en erken Ocak 2028) sonra kart Kalan\'ı ile tahsilat sınırı ayrışıyor; benzer ikinci devir ayrıntıları','ajan koştu','DEVİR (sonraki adım)','SEYREK'),
'S09':('Ödendi → iade → para geri: Açık Faturalar\'ın yanlış gösterdiği iddiası','ana oturum koştu: DOĞRU ÇALIŞIYOR','—','DÜŞTÜ'),
'S10':('Gider Raporu, Alacak Yaz ve Banka › Diğer Gider ile yazılan gideri göstermiyor; Gelir Tablosu\'nda var','ajan koştu','RAPOR','SORULUR'),
'S11':('Gider Ödemesi yazılmış giderin faturası da girilince uyarı yok; gider iki kez yazılıyor','kod okundu','RAPOR','SORULUR'),
'S12':('Hem alış hem satış yapılan kişide Gider Ödemesi ile karışan sıralamalar (alacaklı kişide Gecikmiş 3.000)','ajan koştu','KART (sonraki adım)','SEYREK'),
'S13':('Aynı gün indirim + borç silme: bakiye 470, kart 590, Gecikmiş 395','ana oturum koştu; 13. iş 2-p3.184','KART','YAPILIR'),
'S14':('Borç silinip araya stoktan iade girdikten sonra geri yüklenince Gecikmiş 160 yerine 100 (bakiye aynı)','ana oturum koştu','KART','SORULUR (sayı grubu)'),
'S15':('2.5.6\'nın fazla kestiği taksit kartları kendiliğinden düzelmiyor','ajan koştu; 13. iş 2-p3.182','KART','SORULUR'),
'S16':('Eski kayıtlı müşteriye + Taksit Planı: kart, borç ve satış müşterinin eski kayıt gününe yazılıyor','ana oturum ekranda koştu','KART','SORULUR'),
'S17':('Mahsup Et düğmesiyle kapatılan borç son taksiti, düğmesiz ilk taksiti kapatıyor (Gecikmiş 600 / 300)','ana oturum koştu','KART','SORULUR'),
'S18':('Mahsuplu ve Alacak Yaz\'lı tedarikçide kilit konunca Vade Takip\'te 200 TL\'lik ödenecek borç görünmüyor','ajan koştu','STOK-BANKA (sonraki adım)','SEYREK'),
'S19':('Müşterinin para ödediği gün kalan borcu şüpheliye alınınca o günkü para şüpheli tutardan düşüyor (400 yerine 300)','ana oturum koştu','DEĞERSİZ','SORULUR'),
'S20':('Şüpheli kayıt silinip geç günle yeniden alınınca KDV payı; onay penceresi açıkken eskiyen pay','ajan notu','DEĞERSİZ','8. işle birlikte bakılır'),
'S21':('KDV dahil fatura parça parça iade edilince iadelerin KDV\'si 1 kuruş ayrışıyor (57,48 / 57,47)','ajan koştu','—','SEYREK'),
'S22':('Bankaya geçmiş kartlı satış silinip geri yüklenince komisyondaki BSMV ayrı yazılmıyor, toplam doğru','kod okundu','KURTARMA','15. işle birlikte'),
'S23':('Geçen yılın kartlı satışından iade Kaynaksız girilince satış tutarını aşsa da soru çıkmıyor','kod okundu','STOK-BANKA (sonraki adım)','SEYREK'),
'S24':('Kilit ileri, geri, yeniden ileri alınınca Gecikmiş dağılımı değişiyor (280 / 408), bakiye aynı','ajan notu','—','SEYREK'),
'S25':('İptal / iade, ters kaydı iptal gününe yazar; iki gün arasındaki ara tarih mizanında eski hâl görünür','ajan koştu','—','SEYREK'),
'S26':('KDV mahsubu aynı gün yapılmış ayda fatura iptali kabul ediliyor, KDV\'si o mahsubun dışında kalıyor','kod okundu','STOK-BANKA (sonraki adım)','SEYREK'),
'S27':('Devri Yenile\'nin uç durumları (açık nedenle duruyor ya da eski sürüm verisine özgü)','ajan koştu','DEVİR (sonraki adım)','SEYREK'),
'S28':('Karta sayılmış çekte Taksite Say "Hayır" yapılıp kaydedilince bağ kalkmıyor','ana oturum koştu','KART','SORULUR (sayı grubu)'),
'S29':('Ciro çekiyle ödenmiş alış faturası düzenlenirken çek formda görünmüyor, Kalan 949,75 yerine 1.200 yazıyor; kayıt değişmiyor','test bilinen diye tutuyor','EKRAN','SORULUR (yazı ve görünüm)'),
'S30':('Aynı Dosya No iki satırda varsa not, telefon, tahsilat ve haciz yalnız numarayla okunuyor','ana oturum kodda gördü; S-256-8 = A "ayrı iş" demişti','KAYIT','SORULUR'),
'S31':('Toplu Taksitlendir\'in "Plaka" sütunundan tutar alması','ana oturum koştu: satır "tutar yok" diye atlanıyor','—','DÜŞTÜ'),
'S32':('Zilde ve cari kartında ödeme sözü günü "vade" diye yazılıyor','kod okundu','EKRAN','SORULUR (yazı ve görünüm)'),
'S33':('Çek / Senet listesinin alt toplamı alınan ile verileni topluyor; kart borcunu aşan ödemede soru yok','kod okundu','EKRAN','SORULUR (yazı ve görünüm)'),
'S34':('Eski sürümden kalma bozuk Değersiz satırı büyürse Mutabakat kapısı yakalamıyor','bugünkü program böyle satır üretmiyor','—','SEYREK'),
'S35':('Devri Yenile\'den sonra eskiyen KDV mahsubu Bilanço\'nun "Kesin Değil" nedenlerinde yazmıyor','koşulmadı','DEVİR (sonraki adım)','SEYREK'),
'S36':('İleri tarihli banka tahmininde transfer ücreti, faiz stopajı ve masraf vergisi yok (100 yazar, 105 çıkar)','ajan koştu; 13. iş 6-p5.5','STOK-BANKA','YAPILIR'),
'S37':('Kodda "bilinen sınır" diye yazılı üç uç durum','yanlış sayı görülmedi','—','SEYREK'),
'S39':('Yurt dışı numaranın sonundaki "(2)" ya da "-12" numaraya katılıyor; WhatsApp yanlış numarayı geçerli sayıyor','ajan koştu','EKRAN','SORULUR (sayı grubu)'),
'S40':('Devredilmiş kartta ödenen ile şüpheli bölüşümü','ÜRETİLEMEDİ','—','DÜŞTÜ (yeniden görülürse açılır)'),
'S42':('Devredilmemiş dosyada Büyük Defter\'in gelir / gider hesabında Devreden geçen yılı da içeriyor (Mizan ile aynı)','kod okundu','—','SEYREK'),
'S43':('KDV Özeti\'nin belge sayısı iptali ikinci belge sayıyor; toplu iptal penceresi ters kaydı söylemiyor; tutarlar doğru','kod okundu','EKRAN','SORULUR (yazı ve görünüm)'),
'S44':('Taksit Kartları raporunda iade / Alacak Yaz ile kapananın sütunu yok; Ödenen + Kalan, Toplam\'ı tutmuyor','ana oturum kodda gördü','RAPOR','SORULUR (sayı grubu)'),
'S45':('Hiçbir yerde fiyatı olmayan ürün devirde 0 TL ile açılıyor','yazacak fiyat yok','—','SEYREK'),
'S46':('Geçen yıl Kartı Kapat denmiş kart yeni yılda yeniden açılamıyor (program yolu söylüyor)','kod okundu','—','SEYREK'),
'S47':('Devirden sonra Mahsup Et listesinde fatura "Borç Yaz" adıyla görünüyor; geçen yılın Alacak Yaz\'ı eksik (600 yerine 200)','ana oturum koştu','DEVİR','SORULUR'),
'S48':('Yalnız fatura ya da KDV mahsubu yazan işlemde anlık para denetimi yok; Mutabakat Testi bulur','bilinen yanlış sayı yok','—','SEYREK'),
'S49':('Toplu fatura işleminde 200\'den sonrası sessizce dışarıda kalıyor (205 seçildi, 200\'ü iptal edildi)','ana oturum koştu; 13. iş 1-k1.92 ile aynı yer','STOK-BANKA','YAPILIR'),
'S50':('100 bin satırda Dönem Kilidi koymak ~40 sn, kaldırmak ~27 sn; yıl sonu devri 15 sn uzun','ajan notu (bugün ölçülmedi)','HIZ','SORULUR'),
'S51':('WhatsApp kayıt dosyası bozulursa program hiç açılmıyor','ana oturum kodda gördü (app.mjs:346)','WHATSAPP','SORULUR'),
'S52':('Yetki küçükleri (Birleşik Rapor düğmesi muhasebecide yok; şirket kutusu boş kullanıcı 001\'i görüyor …)','kod okundu','YETKİ','SORULUR'),
'S53':('Değişmeyen rapor yeniden açılınca hesaplanmadan gelsin (kullanıcı isteği, 25.12.2026)','29.12\'de çıkan hız işinin (a) maddesiyle aynı','HIZ','SORULUR'),
'S54':('2.5.2\'den ertelenen K1–K5 küçük görünüm maddeleri; lisans sözleşmesine veri işleme maddesi (kullanıcıda)','plan taslağı §4; bir bölümü yapıldı','EKRAN','SORULUR (yazı ve görünüm)'),
'S55':('Şüpheli alacağı, Mevcut Borç kartı ve Ocak\'ta faturaya bağlı tahsilatı olan caride devir "Devir Denetimi Tutmadı" ile duruyor','ana oturum koştu','DEVİR','SORULUR'),
'S56':('İlk şirketin devri uygulanacağı açılışta veri düzenini değiştiren güncelleme de kurulursa devir uygulanmıyor, baştan yapmak gerekiyor; veri zarar görmüyor','ana oturum koştu','DEVİR','PLAN KURALI: Ocak sürümünde göç yok'),
}
ozel={'K1':('Yanıltan küçük davranışlar','EKRAN','SORULUR (yazı ve görünüm)'),'K2':('Görünüm ve yazı','EKRAN (sonraki adım)','SORULUR (yazı ve görünüm)'),'UC':('Uç durumlar','—','SEYREK'),'OPERATOR':('Operatör Merkezi (ayrı site)','SİTE','program sürümüne bağlı değil')}
gr={}
for i,k in S.items(): gr.setdefault(k,[]).append(i)
bilinmeyen=[k for k in gr if k not in G and k not in ozel and k!='IC']; assert not bilinmeyen,bilinmeyen
kod=lambda k:'ET-'+k[1:]
o=[]
o.append('# 2.5.8 — Eksik Taraması (31.12.2026)\n')
o.append('Kullanıcı (30.12.2026, AYNEN): "İş listesinde eksik olmadığını tüm işin planlandığını teyit et".\n')
o.append('Taranan: 2.5.4–2.5.7 iş listelerinin açık kalemleri, teslim notlarının BİLİNEN SINIRLAR ve DENENMEYEN bölümleri, 2.5.7 denetim notları, CLAUDE.md\'nin SIRADA ve BEKLEYEN satırları, kullanıcının "2.5.8" ya da "sonraki sürüm" geçen iletileri. Dört tarama ajanı, her birinin üstüne çürütme yapan ikinci bir ajan; önemli olanları ana oturum gerçek programda kendisi koştu. Ham tablolar: 2.5.8-GOREVLER/plan-arastirma/tarama/.\n')
n=len(S); say=lambda f:sum(1 for i,k in S.items() if f(i,k))
o.append(f'**Sonuç:** {n} açık satır; hepsinin yeri var, yersiz satır 0. Birbirinin aynı olanlar {len([k for k in gr if k.startswith("S")])} konuda toplandı. "SORULUR" olanların şıkları 2.5.8-PLAN.md bölüm 1\'de; yanıt gelmeden düzeltilmez.\n')
o.append('| Sınıf | Satır |\n|---|---|')
o.append(f'| Konular (aşağıda ET-01 … ET-56) | {say(lambda i,k:k.startswith("S"))} |')
o.append(f'| Yanıltan küçük davranışlar | {say(lambda i,k:k=="K1")} |')
o.append(f'| Görünüm ve yazı | {say(lambda i,k:k=="K2")} |')
o.append(f'| Son adayda denenecekler | {len(DENENECEK)} |')
o.append(f'| Test ve iç bakım (programı değiştirmez) | {say(lambda i,k:k=="IC")-len(DENENECEK)} |')
o.append(f'| Uç durumlar | {say(lambda i,k:k=="UC")} |')
o.append(f'| Operatör Merkezi (site) | {say(lambda i,k:k=="OPERATOR")} |')
o.append(f'| **Toplam** | **{n}** |\n')
o.append('SEYREK: günlük işte görülmeyen ya da yalnız bir ara görünümü değiştiren durum; plandaki "seyrek durumlar" sorusunda topluca sorulur (SAYI KURALI gereği baş mimarca kendiliğinden sınır yapılmaz).\n')
o.append('## 1. Konular\n\n| No | Konu | Kanıt | Paket | Karar | Tarama satırları |\n|---|---|---|---|---|---|')
for k in sorted(G):
    ids=gr.get(k,[])
    b=G[k]; o.append(f'| {kod(k)} | {b[0]} | {b[1]} | {b[2]} | {b[3]} | {", ".join(ids) or "—"} |')
kisa=lambda t,m=230:(t if len(t)<=m else t[:m].rsplit(' ',1)[0]+' …').replace('|','/')
def liste(baslik,ids,ek=''):
    o.append(f'\n## {baslik}\n'); 
    if ek: o.append(ek+'\n')
    for i in ids: o.append(f'- {i}: '+('ayrı notta (metni buraya yazılmaz).' if i in AYRI else kisa(R[i]["kalem"])))
liste('2. Yanıltan küçük davranışlar (EKRAN paketi)',gr['K1'],'Ana oturum dördünü ekranda gördü: havaleyle stok satışında "Kasa\'ya tahsil edildi", Fatura Sil penceresinde "sayaç geri alınır", faturayla gelen çekte "faturayı iptal edin", Büyük Defter\'in Kasa satırında Cari boş. Çürüyen: Büyük Defter 1366 × 768\'de 58 piksele sıkışmıyor (229 piksel); Hızlı Arama\'nın kişi aramaması tasarım gereği.')
liste('3. Görünüm ve yazı (EKRAN paketinin ikinci turu)',gr['K2'])
liste('4. Son adayda denenecekler',DENENECEK,'2.5.8\'in son aday göz ve mali müşavir görevlerinin kapsamına eklenir (2.5.8-PLAN.md bölüm 5).')
liste('5. Test ve iç bakım',[i for i in gr['IC'] if i not in DENENECEK],'Programı ve kullanıcıyı değiştirmez; o dosyaya zaten dokunan işle birlikte yapılır, kendi başına tur açmaz (20.11 kuralı).')
liste('6. Uç durumlar',gr['UC'])
liste('7. Operatör Merkezi',gr['OPERATOR'],'Programın sürümüne bağlı değildir; site deposunda ayrı, küçük bir iş olarak sorulur.')
open(sys.argv[3],'w',encoding='utf8').write('\n'.join(o)+'\n')
print(n,'satır;',len(G),'konu;',len('\n'.join(o)),'karakter')
from collections import Counter; print(Counter(v[3].split(' ')[0] for v in G.values()))
