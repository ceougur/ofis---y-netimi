export const meta = {
  name: '258-eksik-taramasi',
  description: 'Eski sürüm listelerinde açık kalan her kalemi 2.5.8 listesiyle karşılaştırır, ayrı gözle denetler (yalnız okuma)',
  phases: [
    { title: 'Tarama', detail: 'dört kaynak öbeği satır satır okunur' },
    { title: 'Denetim', detail: 'her tablo ayrı bir gözle çürütülmeye çalışılır' },
  ],
}
const S = '/tmp/claude-0/s/464153500745/scratchpad/plan258'
const R = '/home/user/ofis---y-netimi'
const SATIR = {
  type: 'object',
  properties: {
    kaynak: { type: 'string' },
    kalem: { type: 'string', description: 'günlük işten, en çok 220 karakter' },
    tur: { type: 'string', enum: ['sayı', 'ekran', 'ileti', 'yetki', 'hız', 'test', 'belge', 'dış servis', 'kural'] },
    sayiYanlisi: { type: 'boolean' },
    isaret: { type: 'string', description: 'YENİ ADAY / BELİRSİZ: … / N. iş' },
    neden: { type: 'string', description: 'neden açık sayıldığı; bugünkü kodda var mı (dosya:satır); karar arandı mı; en çok 300 karakter' },
  },
  required: ['kaynak', 'kalem', 'tur', 'sayiYanlisi', 'isaret', 'neden'],
}
const TARAMA = {
  type: 'object',
  properties: {
    dosya: { type: 'string' },
    toplamKalem: { type: 'number' }, kapandi: { type: 'number' }, disarida: { type: 'number' }, listede: { type: 'number' },
    acik: { type: 'array', items: SATIR, description: 'YENİ ADAY ve BELİRSİZ satırlar' },
    okunmayan: { type: 'array', items: { type: 'string' } },
  },
  required: ['dosya', 'toplamKalem', 'kapandi', 'disarida', 'listede', 'acik', 'okunmayan'],
}
const DENETIM = {
  type: 'object',
  properties: {
    dosya: { type: 'string' },
    acik: { type: 'array', items: SATIR, description: 'denetimden sonra kalan bütün YENİ ADAY / BELİRSİZ satırlar (düşenler çıkarılmış, yeni bulunanlar eklenmiş)' },
    duzeltilen: { type: 'array', items: { type: 'string' }, description: 'işareti değiştirilen satırlar: eski → yeni, kanıtıyla' },
    bakilanKapandi: { type: 'number', description: 'kanıtı açılıp bakılan KAPANDI / DIŞARIDA satır sayısı' },
    okunmayan: { type: 'array', items: { type: 'string' } },
  },
  required: ['dosya', 'acik', 'duzeltilen', 'bakilanKapandi', 'okunmayan'],
}
const bas = `DestekOfis 2.5.8 eksik taraması. Önce ortak yönergeyi baştan sona okuyun ve aynen uygulayın: ${S}/girdi/ORTAK-TARAMA.md
Depo (yalnız okunur): ${R}. `
const OBEK = [
  ['T1', `KAYNAKLARINIZ (2.5.4 öbeği): docs/devir/2.5.4-IS-LISTESI.md — B (satır 36-49), B.2 (50-148), C (149-181) tamamı; D'de (182-708) yalnız "SONRAKİ SÜRÜM", "2.5.5", "bilinen sınır", "BİLİNEN SINIR", "sonraya" geçen satırlar · docs/devir/2.5.4-IS-LISTESI-KAYIT.md'de aynı sözler · docs/2.5.4-DEGISIKLIKLER.md "Teslim notu" ve "BİLİNEN SINIRLAR" (128-174) · docs/devir/2.5.4-DEVAM/TESLIM-NOTU.md (DENENMEYEN).`],
  ['T2', `KAYNAKLARINIZ (2.5.5 öbeği): docs/devir/2.5.5-IS-LISTESI.md — A, B, C (1-83) tamamı; D'de (84-727) "SONRAKİ SÜRÜM", "2.5.6", "bilinen sınır", "BİLİNEN SINIR", "sonraya" geçen satırlar · docs/devir/2.5.5-IS-LISTESI-KAYIT.md'de aynı sözler · docs/2.5.5-DEGISIKLIKLER.md "BİLİNEN SINIRLAR" (171-267) ve "Mali müşavirle kontrol edilecekler" (268-278) · docs/devir/2.5.5-DEVAM içindeki teslim notu ve DENENMEYEN bölümleri.`],
  ['T3', `KAYNAKLARINIZ (2.5.6 ve 2.5.7 listeleri): docs/devir/2.5.6-IS-LISTESI.md tamamı (özellikle §4 TAM LİSTE 366-466, E 467-472, F 473-606) · docs/devir/2.5.7-IS-LISTESI.md tamamı · docs/2.5.6-DEGISIKLIKLER.md ve docs/2.5.7-DEGISIKLIKLER.md "Bilinen Sınırlar" · docs/devir/2.5.6-HAZIRLIK ve 2.5.6-DEVAM içindeki notların açık kalemleri.`],
  ['T4', `KAYNAKLARINIZ (notlar, kurallar, kullanıcı sözleri): docs/devir/2.5.7-DENETIM/notlar/*.md tamamı (.patch hariç; "DENENMEYEN", "BİLİNEN SINIRLAR", "BULGU", "Küçük seçimler", "Soru" bölümleri özellikle) · docs/devir/2.5.7-DENETIM/dar-kontrol/*.md ve OKU.md · CLAUDE.md'nin "Açık iş" bölümü (SIRADA, BEKLEYEN / KISA NOTLAR, WHATSAPP satırları) · docs/devir/SONRAKI-SURUM-AKTARIM.md · docs/devir/sonraki-surum/ içindeki dizin ve açık listeler · docs/devir/2.6.0-IS-LISTESI.md · docs/2.0.24-*.md ve docs/2.1.0-DEGISIKLIKLER.md'de "DENENMEYEN" / "BİLİNEN SINIRLAR" · kullanıcının sözleri: ${S}/girdi/kullanici-sozleri.md (19–30.12.2026, tamamı) ve ${S}/girdi/kullanici-sonraki-surum.md. Kullanıcının her isteği için: bir listeye yazılmış mı, yapılmış mı? · kodda TODO / FIXME / "sonraki sürüm" / "2.5.8" geçen yorumlar (server, client, tools).`],
]
log('Tarama: 4 kaynak öbeği, sonra her tabloya ayrı göz')
const sonuc = await pipeline(OBEK,
  ([ad, metin]) => agent(`${bas}Tablonuz: ${S}/tarama/${ad}.md\n\n${metin}`,
    { label: `tarama:${ad}`, phase: 'Tarama', schema: TARAMA, agentType: 'destek-ajan', effort: 'high' }),
  (t, [ad, metin]) => t && agent(`${bas}Bir başka ajan ${S}/tarama/${ad}.md tablosunu yazdı. Göreviniz onu ÇÜRÜTMEYE çalışmaktır; sonucu ${S}/tarama/${ad}-denetim.md'ye yazın (ilk tabloyu değiştirmeyin).
1) Açık satırlar (YENİ ADAY ve BELİRSİZ, aşağıda): her biri bugünkü kodda gerçekten var mı, kullanıcı kararı var mı, 2.5.8 listesindeki bir işe zaten giriyor mu? Kesin işaret verin; kod okuyarak ya da küçük bir betikle gösterin.
2) KAPANDI ve DIŞARIDA satırları: türü sayı, yetki ya da ileti olanların HEPSİNİN gösterdiği kanıtı (dosya:satır, test, karar) açıp bakın; ötekilerden en az üçte birine bakın. Kanıt tutmuyorsa işareti düzeltin.
3) KAÇAN KALEM: aşağıdaki kaynakları başlık başlık sayın, tabloda karşılığı olmayan kalemi ekleyin.
Kaynaklar: ${metin}
Açık satırlar: ${JSON.stringify(t.acik)}
İlk ajanın okumadığını söylediği yerler: ${JSON.stringify(t.okunmayan)}`,
    { label: `denetim:${ad}`, phase: 'Denetim', schema: DENETIM, agentType: 'destek-ajan', effort: 'high' })
    .then(d => ({ ad, tarama: { toplamKalem: t.toplamKalem, kapandi: t.kapandi, disarida: t.disarida, listede: t.listede }, ilkAcik: t.acik, denetim: d })),
)
return sonuc.map((r, i) => r || { ad: OBEK[i][0], hata: 'sonuç yok' })
