#!/usr/bin/env python3
# 2.5.4 — HAZIRLIK OKUMASI: paket başına görev metni + karar / bulgu kayıtları (AYNEN) üreticisi (ana oturum, 22.12.2026).
# Kod yazılmaz, test koşulmaz; çıktı yalnız tasarım notu. Çalıştır (depo kökünden): python3 -I docs/devir/2.5.4-DEVAM/hazirlik-uret.py
ANA = '/home/user/ofis---y-netimi'
DEV = ANA + '/docs/devir/2.5.4-DEVAM'
L = open(ANA + '/docs/devir/2.5.3-IS-LISTESI.md', encoding='utf-8').read().split('\n')
PLAN = open(ANA + '/docs/devir/2.5.4-PLAN-TASLAK.md', encoding='utf-8').read()


def satir(*parcalar):
    s = [l for l in L if all(p in l for p in parcalar) and l.startswith('- ')]
    assert len(s) == 1, (parcalar, len(s), [x[:90] for x in s])
    return s[0]


def bas(p):
    s = [l for l in L if l.startswith('- ' + p)]
    assert len(s) == 1, (p, len(s))
    return s[0]


def plan(a, b):
    i = PLAN.index(a)
    return PLAN[i:PLAN.index(b, i + 1)].rstrip()


KAPSAM = plan('## B. KAPSAM', '## C.')
PAKET = {
    'd1': {
        'ad': 'D1 + D1b — devirli dosyada şüpheliye alınmış faturalar; devirden önce yazılmış Ocak iadesi',
        'satir': [satir('2.5.4\'E (KULLANICI KARARI S-MSUX-1 = A'), bas('BM-253-SORU-MSUX1 '), satir('2.5.4 (D BM-253-DKKS413-YK, S4;'), bas('BM-253-DKKS413-YK '),
                  satir('BİLİNEN SINIR (S-P345E-1 = A + D'), satir('BİLİNEN SINIR (S-DKP345E-FREN = A'), satir('BİLİNEN SINIR (S-P345F-1 = A'), satir('BİLİNEN SINIR (dk-p345f DÜŞÜK-1'), satir('BİLİNEN SINIR ADAYI (P4b;')],
        'soru': """- D1: Devir, şüpheli payı yeni yıla HANGİ satırlarla yazıyor (tablo, alanlar), fatura kimliği nerede kayboluyor; Açık Faturalar ve '+ Tahsilat'taki 'Kapatılacak Fatura' o satırları hangi okuyucuda
  eliyor? Şüpheliye alınmamış devirli faturanın yolu yan yana (o neden görünüyor?). Kimlik (a) yalnız OKUMA tarafında (arşiv / bağ kaydından), (b) devrin yazdığı kayda yeni alanla tutulabilir mi — ikisini karşılaştır.
- 2.5.3 (ve 2.5.2) ile ZATEN devredilmiş dosyada kimlik bulunabiliyor mu: hangi kayıttan, koddan göster; bulunamıyorsa ekranda ne kalır.
- DURAK: girdideki 'BİLİNEN SINIR' sınıfları (devir açılışının tahsilat türünü tutması) aynı tasarıma DAR biçimde giriyor mu? Girmiyorsa açıkça 'girmez, yalnız fatura kimliği' yaz.
- D1b: S4'ün KESİN adımı — devirden önce yeni yıl tarihiyle yazılmış kısmi iadede kapanış günündeki açık hangi fonksiyonda bölünüyor, iadenin artanı neden en eski borca gidiyor? Düzeltme okuma tarafında olabilir mi?
  Kabul hücreleri hazır: `/root/destek-ortam/ana-yedek/yedek-ana/d3/dk-ks413-yk/s4.mjs` (oku; KOŞMA).
- Aynı tasarım iki işi birlikte çözüyor mu, yoksa ayrı iki küçük düzeltme mi? Hangisi önce?""",
    },
    'd2': {
        'ad': 'D2 — Devri Yenile düzeltme oturumunun iki durağı + oturumun küçükleri',
        'satir': [satir('2.5.4\'ÜN İLK DÜZELTMELERİ (D BM-253-DKMSUXC-R, S2;'), satir('(D BM-253-DKMSUXC-R, S3;'), satir('(D BM-253-DKMSUXC-R, D-1 ve D-2;'), satir('(D BM-253-DKMSUX-R — dk-msux\'un'), satir('NOT (D BM-253-DKMSUXB-R'),
                  satir('(D BM-253-MSUX-DUZ3; ana oturumun kod okuması'), bas('BM-253-DKMSUXC-R '), bas('BM-253-DKMSUX-R ')],
        'soru': """- S2: Bitir'in 'hem oturumda hem yeni yılda değiştirilmiş' kararını veren karşılaştırma ve 'devrin değiştirdiği alanlar' listesi nerede; taksitli faturanın iadesi hangi alanı değiştiriyor? Listeye alan eklenince yeni yıldaki
  BOŞ bağ dirilir mi (dirilmemeli) — kodun hangi adımı yeni yılın değerini yazıyor? Aynı sınıfta başka alan / tablo var mı (fatura iptali, kart taşıma, kapsayan Mevcut Borç kartı)?
- S3: oturumda doğup oturumda silinen kaydın izi nerede yeni yıl kaydı sayılıyor; hangi koşul onu dışarıda bırakır, oturumda DEĞİŞTİRİLEN yeni yıl kaydı neden yine durdurmalı?
- Küçükler: Bitir'in oturum kilidini devir gününe kendisi alması; valörü Ocak'a düşen 30.12 POS'u; başka pencereden gelen kilit isteğinin iletisi; kapanışta açık oturumun şirket örneği — her biri için yer + tek satırlık düzeltme.
- Yenileme oturumunun dondurma / valörlü stok adımıyla (2.5.3'te eklendi) çakışma var mı?""",
    },
    'd3': {
        'ad': 'D3 — Devir ekranı ve Devir Raporu metinleri',
        'satir': [satir('(D BM-253-MSUX-R, 2 / 4: DEVİR EKRANLARI)'), satir('(D BM-253-DKMSUX-R — dk-msux\'un'), satir('DAR KONTROL C (D BM-253-DKC-R'), satir('- DZ1 (D BM-253-DZ1-YK'), satir('- P3a (D BM-253-D0-R; ÖZ ELEŞTİRİ (4)')],
        'soru': """- Girdideki her metin / görünüm maddesi için: dosya:satır, bugünkü metin AYNEN, önerilen metin (yazım düzeni: programın ürettiği adlar her sözcüğü büyük harfle; cümleler cümle düzeninde), aynı metni kullanan testler / kılavuz
  bölümleri. Programı ya da kullanıcıyı ETKİLEMEYEN maddeleri (20.11 kuralı) ayrı say.
- PDF'te kesilen metin: hangi sütun, genişliği nerede veriliyor; 'Fark' sütununun gerçekte neyi gösterdiği; 'Nereye' bağının çalışmadığı satırlar.
- 'Onaylamak İçin Şirket Kodu' kutusunun dolu gelmesi DAVRANIŞ kararıdır (CLAUDE.md 'Şirket Verisini Sıfırla … şirket koduyla dolu gelir' kararıyla ilişkisi) → yalnız soru olarak yaz.""",
    },
    'd4': {
        'ad': 'D4 + D5 — Taksit kartı tahsilat formu; kapsayan kartta iadenin son taksite kayması',
        'satir': [satir('SONRAKİ SÜRÜME (BİLİNEN SINIR — 2.5.3 teslim notunun', 'D BM-253-SORU-G1C-NOT = B'), satir('(2.5.4 — kullanıcı kararı S-G1-TAM-FREN = A'), satir('(D BM-253-MSUX-R — MS / UX son aday incelemesinin DÜŞÜK\'leri, 1 / 4'), satir('(D BM-253-G1C-0; BAŞ MİMAR KARARI'),
                  satir('D BM-253-DKG1C-R — DOĞRULANMADI, önceden var, kod okuması'), satir('(D BM-253-DKG1C-R — önceden var): \'Tahsilatı Düzelt\''), satir('(D BM-253-DKG1B-R S-1 — DOĞRULANMADI'), satir('D BM-253-DKG1C-R — DOĞRULANMADI, önceden var; kök neden okunmadı'),
                  bas('BM-253-SORU-G1C-NOT '), bas('BM-253-SORU-G1-TAM ')],
        'soru': """- D4: kapsama notundaki 'avans' payı nereden geliyor (iade / değersiz payını avanstan ayıran alan zaten var mı); 'Hangi Taksite' listesi ile formun 'sıradaki taksit' cümlesi hangi iki ayrı hesaptan okuyor; form sınırının kendi alanına
  taşınması: `totals.collectLeft`'in BÜTÜN okuyucuları (sunucu, masaüstü, mobil, test) ve kırılacak testler. Tahsilat sınırının KURALI değişmez (S118 = B, KS41-2 = B, KS42-1 = A).
- D5 (YALNIZ OKUMA): 'sabit saatte iade son taksite, akan saatte ilk taksite' (S-1) — eşitliği hangi karşılaştırma bozuyor (saat, sıra, olay sınıfı); gerçek kullanımda (akan saat) oluşabilir mi (aynı anda kilit + iade: geri yükleme,
  göç, devir, toplu işlem)? v2.5.2'nin yazdığı veride 15.02 taksitinin silinmiş olması aynı neden mi? HÜKÜM: 'hata' / 'yalnız sabit saatli test' / 'kural sorusu' — gerekçesiyle.""",
    },
    'd6': {
        'ad': 'D6 — Dönem Kilidi kaldırma / yeniden koymada bekleme (yalnız fark edilir yavaşlık)',
        'satir': [satir('2.5.4\'E (KULLANICI KARARI 09:32 UTC — D BM-253-SORU-3'), satir('P1F-HIZ-KILIT (BİLİNEN SINIR'), bas('BM-253-KAPI-SON-4 '), bas('BM-253-SORU-3 ')],
        'soru': """- Kilit kaldırma / yeniden koyma isteğinin adımlarını sırala (fonksiyon, dosya:satır): hangileri büyük dosyada süreyi yiyor (kart yeniden kurma, defter, önbellek …), hangisi veri tabanı işlemi içinde? Ölçüm YAPMA; girdideki ölçümleri kullan.
- Bu sürede program neden yanıt vermiyor; pencere bugün ne gösteriyor? En az değişiklikle: (a) yalnız ekran — açık Türkçe 'Kilit uygulanıyor, bu dosyada yaklaşık yarım dakika sürer' + düğme kilidi; (b) sürenin kısalması — yalnız değişen
  dönem / kartlar (P0'ın kirli küme yöntemi hangi adıma daha uygulanabilir). KESİN KISIT: yazma atomik; işlem ortasında olay döngüsüne sıra verilmez (ders 47).
- HIZ İLKESİ: milisaniye işi YOK. Öneri 'dar' değilse açıkça 'kesilsin' de (kesme çizgisinde ilk çıkan iş).""",
    },
    'oh': {
        'ad': 'Ödeme Hatırlatma (WhatsApp) — vadesi geçmiş FATURA da sayılsın ("hazırsa biner"; ikinci hat)',
        'satir': [satir('2.5.4 ÖNERİ (D BM-253-KAPI-SON-1; ÖNCEDEN VAR'), satir('2.5.4 DEĞERLENDİRME (dk-p1f DÜŞÜK 3'), bas('BM-253-SORU-BIRLESTIR ')],
        'soru': """- Ayrıca oku: `/home/user/ofis---y-netimi/docs/devir/C5C-ILKE-TASLAK.md`, `docs/devir/2.5.1-DEVAM/c5c-kararlar.md`, `c5c2-kararlar.md`, `pc5c-rapor.md` (aynı depoda) ve `docs/GECMIS-KARARLAR.md` içindeki WhatsApp bölümleri (python ile, satır satır).
- Taslağın 2.5.3 koduna göre ESKİYEN yerleri: her biri için taslağın cümlesi AYNEN + bugünkü kod (dosya:satır). Verilmiş kullanıcı kararları ↔ hâlâ açık olanlar ayrı listede.
- 'Sırayı yalnız OKUR' iddiası bugün de doğru mu: Hatırlatma hangi okuyucudan sayı alacak (cari kartındaki Gecikmiş Borç ile aynı yer mi), ne yazacak? Tek borç sırasına, deftere, devre YAZAN bir adım varsa açıkça yaz (o zaman 'hazırsa biner' düşer).
- 'KİME KAÇ KEZ' ilkesi: dönem kaydı bugün taksit kartına mı cariye mi bağlı; fatura eklenince aynı kişiye aynı dönemde ikinci ileti çıkabilir mi? Şüpheli payın iletide kalması aynı soruda.
- Kod başlamadan kullanıcıya sorulacaklar: en çok üç soru, seçenek + örnek + öneri.""",
    },
}

ORTAK = """Sen DestekOfis 2.5.4 sürümünün HAZIRLIK OKUMASINI yapan kıdemli yazılım mimarısın. Paketin: {ad}.
İşin YALNIZ okuma ve tasarım notu: kod yazılmaz, düzeltme denenmez. Not, yayından sonra düzeltmeyi yazacak ana oturumun elinde olacak; o yüzden her iddian koddan gösterilmiş olmalı.

KESİN SINIRLAR
- PROGRAM, TEST, BETİK KOŞMA: bu makinede 2.5.3'ün yayın kapısı koşuyor, ek yük sonuçları bozar. Yalnız okuma: cat, sed -n, grep, git show / log / blame / diff. (python3 -I yalnız belge okumak için.)
- Yazabileceğin TEK dosya: `/root/destek-ortam/254-hazirlik/{k}-tasarim.md`. Depoya, başka klasöre yazma; commit, push, ağaç değiştirme YOK.
- Kod: `/root/destek-ortam/ana-yk/son3` (2.5.3 son adayı, 1b62dd023; SALT OKUNUR). Eski sürüm: `git -C /home/user/ofis---y-netimi show v2.5.2:<dosya>`.
- İş listelerinin ve CLAUDE.md'nin satırları çok uzun: düzenli ifadeli grep takılabilir; python3 -I ile satır satır oku. Müşteri verisine ve anahtar dosyalarına dokunma.

ÖNCE oku: `/home/user/ofis---y-netimi/docs/devir/2.5.4-DEVAM/hz-{k}-girdi.md` (TAMAMI): planın kapsamı, kararlar ve bulgu kayıtları AYNEN. Karar metinleri kuraldır; kaydın 'kök neden' cümleleri İDDİADIR, koddan doğrula.

YANITLANACAKLAR
{soru}

NOT (en çok ~180 satır, sade Türkçe; her iddianın yanında dosya:satır):
1. KÖK NEDEN — koddan. Okumadığın ya da emin olmadığın her şeyin yanına DOĞRULANMADI yaz.
2. EN KÜÇÜK DÜZELTME — hangi fonksiyon, ne değişir, ne DEĞİŞMEZ; varsa iki seçenek + öneri. 2.5.2 / 2.5.3 ile oluşmuş (güncellenen ya da devredilmiş) dosyada ne olur, göç gerekir mi.
3. KOMŞULAR — aynı fonksiyonu / alanı kullanan bütün yollar (aramanı yaz) ve koşulacak test dosyaları; para çekirdeğinde mutabakat ve güvenilirlik testleri zorunlu (ders 60).
4. KABUL HÜCRELERİ — küçük ve ayırt edici veri (ders 59). Beklenen sayı KARAR METNİNDEN ya da 'devirsiz dosyada aynı işlem'den gelir, programın bugünkü çıktısından DEĞİL. Her hücrede: hangi yanlış kod bunu geçerdi?
5. RİSK — gerileme olasılığı; iki okumaya açık para kuralı varsa KULLANICIYA SORULMALI (iki seçenek + örnek sayı + öneri; kuralı sen koyma — ders 43).
6. SÜRE TAHMİNİ (gün) ve dayanağı; OKUNMADI listesi.
Kapsam dışı fikirler yalnız sonda 'ÖNERİ (kapsam dışı)' başlığında birer satır. HEDEF SÜRE ~20 dk.
"""

for k, v in PAKET.items():
    girdi = f"# 2.5.4 HAZIRLIK — {v['ad']}: PLAN KAPSAMI + KARAR VE BULGU KAYITLARI (AYNEN; ana oturum belgelerden çekti, 22.12.2026)\n\nKod ağacı: 2.5.3 son adayı 1b62dd023.\n\n{KAPSAM}\n\n---\n\n## KAYITLAR (2.5.3 iş listesinden AYNEN)\n\n" + '\n\n'.join(v['satir']) + '\n'
    open(f'{DEV}/hz-{k}-girdi.md', 'w', encoding='utf-8').write(girdi)
    istem = ORTAK.format(ad=v['ad'], k=k, soru=v['soru'])
    open(f'{DEV}/hz-{k}-istem.txt', 'w', encoding='utf-8').write(istem)
    print(k, len(v['satir']), 'kayıt; girdi', len(girdi), 'istem', len(istem))
