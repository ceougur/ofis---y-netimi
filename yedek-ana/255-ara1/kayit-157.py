import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
bir('## C. SORULAR\n',f"""## C. SORULAR
SORULACAK ({T} UTC 24.12.2026; FREN SORUSU, aynı konu; yanıt BEKLENİR, 5 dk yetkisi uygulanmaz):
  S-255-33 davalık müşteride, 31 Aralık KİLİTLİYKEN faturanın kalanından fazla tahsilat. ÖRNEK (güncel birleşik kodda ve 2.5.4'te denendi): faturalar 1.000 ve 500, ilkinden 400 iade (kalan 600), 1.100'ün hepsi davalık; 31 Aralık kilitli; 6 Ocak'ta ilk faturaya 800 yazılır. 2.5.4 almaz: "Tutarı 600,00 TL'ye indirin". 2.5.5 alır (S-255-7 = A); sonra Ocak ayı da kilitlenip Şubat'ta 2026 devri yapılınca devir "Devir Denetimi Tutmadı" diye DURUR (120'de 200 TL fark). A (ÖNERİ): kilitten SONRA yazılan tahsilatta 2.5.5 de 2.5.4 gibi "Tutarı 600'e indirin" desin; kullanıcı 600'ü faturaya, 200'ü fatura seçmeden girer (denendi: iki ay kilitli, devir tamam, davalık 300, Mutabakat temiz; iki sürümde aynı). Kilitten ÖNCE yazılmış tahsilatın kilitlenince bozulmaması (S-255-7'nin düzelttiği asıl hata) KALIR. B: böyle kalsın (BİLİNEN SINIR); devir durursa Ocak kilidi geçici kaldırılıp devir yapılır (denendi: devir tamam).
  ÇELİŞKİ DENETİMİ: A, S-255-7 = A'yı (23.12, "Hepsinde öneri": kilitli dönemde de kilitsizdeki gibi sıradaki borçtan düşer) yeni yazılan kayıt için DARALTIR; S-255-31 = A'nın sözüne (24.12, AYNEN: "600 TL LİK FATURAYI SEÇİP NEDEN 800 YAZALIMKİ, FATURA NEYSE O YAZILSIN") uyar. İki karar soruda yan yana söylenir.
""")
t+=f"""
- BM-255-DK-SON-3 ({T} UTC 24.12.2026): `dk-son-3` BİTTİ (rapor dalı claude/ajan-255-dk-son-3, 47688c7ff; ileti `ana-yanit/dk-son-3.md`): 1 YÜKSEK, 5 ORTA, 5 DÜŞÜK. O1, O2 (İptal Et) 9c3e2d021 ve O4 (kart cümlesi) 59d5c7281 ile düzelmişti · O3 (pencere açıkken gece yarısı) BİLİNEN SINIR · O5 = S-255-32 (746ef549d) · Y1 (devir duruyor) ana oturumda GÜNCEL kodda yeniden ÜRETİLDİ (`s5.mjs`, `s6.mjs`, `s7.mjs`) → S-255-33. Ajanın sorusu (müşterinin 500 normal borcu da varken kilitle davalık 300 ↔ 500; 2.5.4'te de böyle) BİLİNEN SINIR (sürüm belgesinde yazılı). DÜŞÜK D1–D5 (canlı yenileme kopukken açılan pencere, PDF'te "Temmu / z", iptal faturası olan carinin türü, tohum 704, beşten çok kartın adı) → SONRAKİ SÜRÜME.
  TABLO (davalık 1.100, iadeli faturaya 800): tahsilat, kilit yok → devir: iki sürümde tamam · tahsilat → 31.12 kilidi → devir: 2.5.4 DURUR, 2.5.5 tamam · tahsilat → 31.12 ve 31.01 kilidi → devir: iki sürümde DURUR · 31.12 kilidi → tahsilat: 2.5.4 almaz, 2.5.5 alır; sonra 31.01 kilidi → devir DURUR · yalnız 31.01 kilidi: iki sürümde tamam.
  DÖNGÜ FRENİ (2): yeni tur AÇILMADI. Yanıt gelince: A → yalnız KABUL ölçüsü 2.5.4'e döner (yazılmış kaydın okunuşu değişmez), kalıcı test bu tablodan, `dk-o5-a` / `dk-o5-b`nin bulgularıyla TEK turda. İki gözden aynı bulgu gelirse yinelenmiş sayılır.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
