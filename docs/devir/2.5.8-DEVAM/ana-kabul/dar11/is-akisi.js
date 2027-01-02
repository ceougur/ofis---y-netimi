export const meta = {
  name: 'dar-kontrol-258-onuncu-dalga',
  description: '2.5.8: hazır bekleyen üç düzeltmeye, programa girmeden önce dar kontrol; üç bağımsız inceleme',
  phases: [{ title: 'İnceleme', detail: 'her parça için bir bağımsız göz; yalnız hata arar, kod değiştirmez' }],
}
const KLASOR = '/home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar11'
const CALISMA = '/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar11'
const SIRALAR = [['gider-sirasi'], ['ilk-acilis'], ['kalan-dugme']]
const metin = { type: 'string' }
const liste = { type: 'array', items: metin }
const SEMA = {
  type: 'object',
  properties: {
    bulgular: {
      type: 'array',
      description: 'Yalnız YENİDEN ÜRETİLMİŞ bulgular; yoksa boş',
      items: {
        type: 'object',
        properties: {
          baslik: metin,
          sinif: { type: 'string', enum: ['YÜKSEK', 'ORTA', 'DÜŞÜK'] },
          ornek: { type: 'string', description: 'Günlük işten örnek: kişi, tutar, gün, adımlar' },
          eski: { type: 'string', description: '2.5.7 ağacında çıkan sayı / davranış' },
          onceki: { type: 'string', description: 'ÖNCEKİ ağaçta (farktan hemen önce) çıkan sayı / davranış' },
          yeni: { type: 'string', description: 'yeni ağaçta çıkan sayı / davranış' },
          dogru: { type: 'string', description: 'elle hesaplanmış doğru sayı ve nedeni (karar numarası)' },
          nerede: { type: 'string', enum: ['yalnız yenide', 'ikisinde de', 'yenide düzeldi ama eksik'] },
          yer: { type: 'string', description: 'dosya:satır' },
          betik: { type: 'string', description: 'betiğin tam yolu ve koşu komutu' },
          cikti: { type: 'string', description: 'çıktıdan kanıt satırları' },
          kok: metin,
          duzeltme: { type: 'string', description: 'en küçük düzeltme' },
          ucDurum: { type: 'boolean' },
          kullaniciyaSorulmali: { type: 'boolean' },
          celiski: { type: 'string', description: 'bakılan eski kararlar ve sonuç' },
        },
        required: ['baslik', 'sinif', 'ornek', 'eski', 'onceki', 'yeni', 'dogru', 'nerede', 'yer', 'betik', 'cikti', 'kok', 'duzeltme', 'ucDurum', 'kullaniciyaSorulmali', 'celiski'],
      },
    },
    okunan: { type: 'string', description: 'hangi farklar, dosyalar ve çağıranlar okundu' },
    denenen: { ...liste, description: 'betikle denenen durumlar ve sonuçları (kısa)' },
    dogrulanmadi: { ...liste, description: 'üretilemeyen kuşkular' },
    denenmeyen: liste,
    testDisi: { ...liste, description: 'yeni testlerdeki zayıflıklar (rastlantı, programdan kopyalanmış beklenti, kolay veri)' },
    yorumDegerlendirmesi: { ...liste, description: 'baş mimar yorumlarından karar metnine uymayan varsa' },
    sonrakiSurume: liste,
  },
  required: ['bulgular', 'okunan', 'denenen', 'dogrulanmadi', 'denenmeyen', 'testDisi', 'yorumDegerlendirmesi', 'sonrakiSurume'],
}
phase('İnceleme')
const incele = paket => agent(
  `Adınız "dar11-${paket}". Bağımsız incelemecisiniz; yalnız hata ararsınız, kod değiştirmezsiniz.
Önce \`${KLASOR}/ORTAK.md\` dosyasını TAMAMEN okuyup aynen uygulayın, sonra \`${KLASOR}/${paket}.md\` paket metnini okuyun.
Çalışma klasörünüz \`${CALISMA}/${paket}\` (bu klasör adları ORTAK.md'dekilerle aynıdır); betikleriniz, çıktılarınız ve bulgular.md yalnız orada durur. Betikler yalnız \`bash ${KLASOR}/kos.sh ${paket} …\` ile koşar.
Makine yüklü (ekran sınamaları da koşuyor): önce farkın tamamını ve çağıranları okuyun, betiklere sonra geçin; "YER YOK" derse okumaya devam edin.
Bir bulguyu üç ağaçta da koşun: YENİ, ÖNCEKİ, ESKİ. Depoda commit, push, dal ya da dosya değişikliği yapmayın. Kendi arka plan işiniz sürerken rapor vermeden bitirmeyin.
Sonucu istenen alanlarla verin; bulgu yoksa liste boş kalır.`,
  { label: `inceleme:${paket}`, phase: 'İnceleme', agentType: 'destek-ajan', effort: 'high', schema: SEMA },
)
const sonuclar = {}
await parallel(SIRALAR.map(sira => async () => {
  for (const paket of sira) {
    try { sonuclar[paket] = await incele(paket) } catch (e) { sonuclar[paket] = { hata: String(e && e.message || e) } }
    log(`${paket}: ${sonuclar[paket] && sonuclar[paket].bulgular ? sonuclar[paket].bulgular.length + ' bulgu' : 'sonuç yok'}`)
  }
}))
return sonuclar