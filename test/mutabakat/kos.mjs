// Uzun mutabakat koşusu: npm run test:mutabakat -- --islem 5000 --tohum 7 --her 1 --tohumlar 3
// 2.2.0: POS ekseni açık (motor bir POS tanımlar, POS tahsilatı/iadesi/silme); --pos-yok ile 2.1.0 sırası.
// 2.5.7: iade yolları açık (peşin + taksitli satış, iade parasının geri verilmesi, stok kartından alıştan iade); --iade-yollari-yok ile 2.5.6 sırası.
// Geçici bir veritabanında programı başlatır, dört çekirdeği (Kasa, Stok, Cari, Taksit) rastgele ama tekrarlanabilir
// işlemlerle sürer, her işlemden sonra (--her N: her N işlemde bir) bağımsız modelle ve programın mutabakat kapısıyla
// karşılaştırır. Uyuşmazlıkta çıkış kodu 1 ve hangi işlemde, hangi hesapta, ne kadar fark olduğu yazılır.
import { loginAdmin, startTestServer } from "../helpers.mjs";
import { sigmaReader } from "./sigma.mjs";
import { motorNow, runReconciliation } from "./motor.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? Number(process.argv[i + 1]) : fallback;
};
// Varsayılan planın alt sınırı (docs/BANKA-MODULU-PLAN.md §10.7: --islem 5000 --tohumlar 2); üst sınır yok.
const operations = arg("islem", 5000);
const firstSeed = arg("tohum", 1);
const seeds = arg("tohumlar", 2);
const every = arg("her", 1);
const burst = arg("eszamanli", 60);
// --bolum 5001-7000: aynı dizi (işlem sayısı ve tohum aynı) baştan yürür, yalnız bu aralık her işlemde doğrulanır, 7000'de durur. Uzun Doğrulama'da tek işe sığmayan dizi böyle bölünür; aralıkların
// boşluksuz birleşimi test/ci-kapi-listesi.test.mjs'te tutulur. Eşzamanlı istek yağmuru yalnız son bölümdedir.
const part = process.argv.includes("--bolum") ? process.argv[process.argv.indexOf("--bolum") + 1] : "";
const [verifyFrom, stopAt] = part ? part.split("-").map(Number) : [1, operations];
if (!(verifyFrom >= 1 && verifyFrom <= stopAt && stopAt <= operations)) throw new Error(`--bolum geçersiz: ${part} (1-${operations} içinde, örnek 1-${operations})`);
let failed = 0;
for (let seed = firstSeed; seed < firstSeed + seeds; seed++) {
  // bankPickLegacy (2.1.0 Aşama 5–6): motorun havalelerinin bir kısmı eski sürüm gibi hesap seçmeden yazılır (Hesabı Atanmamış). Aşama 7–8: cari
  // tahsilat/ödeme, taksit tahsilatı ve çek tahsilinde havalelerin %60'ı bir hesaba bağlanır; hesap bakiyesi ve K7 (bağlı cari ödemesi) modelde.
  const server = await startTestServer({ bankPickLegacy: true, now: motorNow() });
  const started = performance.now();
  try {
    const admin = await loginAdmin(server);
    const report = await runReconciliation({ client: admin, seed, operations, verifyEvery: every, verifyFrom, stopAt, burst, pos: !process.argv.includes("--pos-yok"), iadeYollari: !process.argv.includes("--iade-yollari-yok"), sigmaOf: sigmaReader(server), log: line => console.log(line) });
    const seconds = (performance.now() - started) / 1000;
    const ms = report.integrityMs.slice().sort((a, b) => a - b);
    console.log(`\nTohum ${seed}: ${report.operations} işlem, ${report.checks} doğrulama, ${report.rejectedAsExpected} beklenen ret (eksiye düşürme / aşım), eşzamanlı ${report.burst?.requests || 0} istek · ${seconds.toFixed(1)} sn`);
    console.log(`  Beklenen retler: ${Object.entries(report.rejections || {}).sort((a, b) => b[1] - a[1]).map(([code, n]) => `${code} ${n}`).join(", ")}`);
    console.log(`  İşlem türleri: ${Object.entries(report.byKind).map(([k, v]) => `${k} ${v}`).join(", ")}`);
    console.log(`  Model: ${JSON.stringify(report.model)}`);
    console.log(`  Fatura: ${JSON.stringify(report.invoices)} · seriler ${JSON.stringify(report.invoiceSeries || {})} · tekil ETTN ${report.ettn ?? "-"}`);
    console.log(`  Kilitliyken iadesi yazılmış faturayı içine alabilecek Mevcut Borç kartına tahsilat: ${report.heldCover.candidates} aday, ${report.heldCover.shown} tanesinde sınır görünen Kalan`);
    console.log(`  Birden çok Mevcut Borç kartında fatura iptaliyle küçülme: ${report.coverCancel.cut} kez, ${report.coverCancel.adopted} tanesinde programın sayısı sınırlar içinde benimsendi (kuruşu kuruşuna karşılaştırılamadı)`);
    console.log(`  Birden çok Mevcut Borç kartında stok iadesiyle küçülme: ${report.coverReturn.cut} kez, ${report.coverReturn.adopted} tanesi ölçülemedi (iadenin kapattığı borçtaki para başka karta kaydı; programın sayısı sınırlar içinde benimsendi)`);
    console.log(`  Borç Yaz azalınca / silinince küçülme: ${report.coverDebt.single} kez kuruşu kuruşuna, ${report.coverDebt.cut} kez başka kart da varken (${report.coverDebt.adopted} tanesinde programın sayısı sınırlar içinde benimsendi); geri yüklemede büyüyen kart ${report.coverDebt.restored}, ${report.coverDebt.partial} tanesi kısmen`);
    console.log(`  İade yolları (kabul edilen): ${JSON.stringify(report.iadeYollari)}`);
    console.log(`  Mutabakat kapısı süresi: ortanca ${ms[Math.floor(ms.length / 2)] ?? 0} ms, en çok ${ms.at(-1) ?? 0} ms`);
    if (report.mismatches.length) {
      failed += 1;
      console.log(`  ✗ UYUŞMAZLIK (${report.mismatches.length}):`);
      for (const m of report.mismatches.slice(0, 10)) console.log(`    ${m.at}\n      ${m.problems.join("\n      ")}`);
    } else console.log(`  ✓ Her işlemden sonra${part ? ` (${verifyFrom}–${stopAt}. işlemler)` : ""} Kasa, cariler, stok, taksit kartları, faturalar, çek/senet ve ana defter kuruşu kuruşuna tutarlı.`);
  } finally {
    await server.close();
  }
}
process.exit(failed ? 1 : 0);
