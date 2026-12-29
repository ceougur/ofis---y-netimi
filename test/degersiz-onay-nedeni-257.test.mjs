// 2.5.7 P5 — A17: Değersiz Alacak Yaz'da kullanıcının KDV Payı işareti program tarafından kaldırılmışsa (tarih düzeltilirken bağlantı koptu, o günün payı yok) onay penceresi KDV'siz
// açılırken nedenini söyler. Pencerenin kendi kodu, tarayıcısız: kutular EventTarget, sunucunun yanıtı testten.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";

const kaynak = readFileSync(new URL("../client/assets/hof-accounts.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const tl = minor => `${(minor / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL`;
const kapa = "Hiçbir şey bağlı değil";

/** Pencereyi açar. yanit(tarih, tutar) → write-off okuması ya da atılan hata. Dönüş: { kutu, tarih, tutar, yazi(), kaydet() → onayın metni }. */
async function pencere(yanit) {
  const bas = kaynak.indexOf("  function doubtfulWriteOffForm(account, record) {");
  const son = kaynak.indexOf("\n  function doubtfulReleaseForm", bas);
  assert.ok(bas > 0 && son > bas, "Değersiz Alacak Yaz penceresi bulundu");
  const alan = ek => Object.assign(new EventTarget(), { value: "", checked: false, disabled: false, isConnected: true, textContent: "", setAttribute: () => {} }, ek);
  const tarih = alan({ value: "2026-11-05" });
  const tutar = alan({ value: "3000" });
  const ipucu = alan();
  const yazi = alan();
  const kutu = alan({ closest: () => ({ querySelector: () => ({ before: () => {} }) }) });
  const parcalar = { 'input[name="date"]': tarih, 'input[name="amount"]': tutar, 'input[name="vatShare"]': kutu, "[data-dbt-wo-hint]": ipucu };
  const dialog = { querySelector: sel => parcalar[sel] || null };
  const onaylar = [];
  let ayar;
  let tarihDegisti;
  const HOF = {
    requestId: () => "istek", el: () => yazi, formatDate: String, trashHint: () => "Silinenler'den geri yüklenebilir.",
    formModal: secenek => { ayar = secenek; },
    dateEntry: (_, __, fn) => { tarihDegisti = fn; },
    api: async url => { const q = new URL(url, "http://x").searchParams; return yanit(q.get("date"), q.get("amount") || ""); },
    confirm: async ({ message }) => { onaylar.push(message); return false; },
  };
  const ortam = {
    HOF, document: { activeElement: null }, office: () => ({ todayIso: () => "2026-11-05", amountText: n => String(n) }), esc: String, minorMoney: tl, tlText: n => tl(Math.round(n * 100)),
    writeOffHint: () => "", doubtfulUrl: (_, ek) => `/x${ek}`, doubtfulRefresh: async () => {}, setTimeout, clearTimeout,
  };
  vm.runInNewContext(`(() => { ${kaynak.slice(bas, son)}\nreturn doubtfulWriteOffForm; })()`, ortam)({ id: "c", name: "Örnek Müşteri" }, { id: "k", reasonLabel: "Dava", amountMinor: 300000, remainingMinor: 300000, writeOff: { today: { offerMinor: 300000 }, best: null } });
  const dur = () => new Promise(resolve => { setTimeout(resolve, 5); });
  ayar.onOpen(dialog);
  await dur();
  return {
    kutu, yazi: () => yazi.textContent,
    isaretle: durum => { kutu.checked = durum; kutu.dispatchEvent(new Event("change")); },
    gun: async yeni => { tarih.value = yeni; tarihDegisti(tarih); await dur(); },
    yazTutar: async yeni => { tutar.value = yeni; tutar.dispatchEvent(new Event("change")); await dur(); },
    kaydet: async () => { await ayar.onSubmit({ amount: tutar.value, date: tarih.value, vatShare: kutu.checked }, { dialog }); return onaylar.at(-1); },
  };
}
const payli = (minor, why = "") => ({ offerMinor: 300000, vatShareMinor: minor, vatShareWhy: why, vatShareNote: "" });
const NEDEN = /İşaretlediğiniz KDV payı yazılmayacak: (.+?\.) Kayıt sonra silinirse/;

describe("2.5.7 A17 — onay, kalkan KDV Payı işaretinin nedenini yazar", { concurrency: false }, () => {
  it("tarih düzeltilirken bağlantı koptu: neden 'KDV payı okunamadı.'; bağlantı gelince onay payı yazar, neden yok", async () => {
    let bagli = true;
    const p = await pencere(() => { if (!bagli) throw new Error(kapa); return payli(50000); });
    p.isaretle(true);
    bagli = false;
    await p.gun("2026-11-04");
    assert.deepEqual([p.kutu.checked, p.kutu.disabled, p.yazi()], [false, true, "KDV payı okunamadı."]);
    const kopuk = await p.kaydet();
    assert.equal(kopuk.match(NEDEN)?.[1], "KDV payı okunamadı.", kopuk);
    bagli = true;
    const gelen = await p.kaydet();
    assert.match(gelen, /KDV payı 500,00 TL İndirilecek KDV'ye alınacak/);
    assert.doesNotMatch(gelen, /yazılmayacak/);
  });
  it("tutar değişirken bağlantı koptu: aynı neden", async () => {
    let bagli = true;
    const p = await pencere(() => { if (!bagli) throw new Error(kapa); return payli(50000); });
    p.isaretle(true);
    bagli = false;
    await p.yazTutar("2400");
    const onay = await p.kaydet();
    assert.equal(onay.match(NEDEN)?.[1], "KDV payı okunamadı.", onay);
  });
  it("yeni tarihte pay yok: sunucunun nedeni onayda", async () => {
    const p = await pencere(gun => (gun === "2026-11-05" ? payli(50000) : payli(0, "Bu alacağın faturasında KDV yok.")));
    p.isaretle(true);
    await p.gun("2026-11-04");
    const onay = await p.kaydet();
    assert.equal(onay.match(NEDEN)?.[1], "Bu alacağın faturasında KDV yok.", onay);
  });
  it("tutar değişirken kopan bağlantı geri geldi: işaret geri gelmez, neden onayda kalır; kullanıcı kutuya dokununca düşer", async () => {
    let bagli = true;
    const p = await pencere(() => { if (!bagli) throw new Error(kapa); return payli(50000); });
    p.isaretle(true);
    bagli = false;
    await p.yazTutar("24");
    bagli = true;
    await p.yazTutar("2400");
    assert.deepEqual([p.kutu.checked, p.kutu.disabled], [false, false]);
    const onay = await p.kaydet();
    assert.equal(onay.match(NEDEN)?.[1], "işaret kalktı (KDV payı okunamadı); pay için kutuyu yeniden işaretleyin.", onay);
    p.isaretle(true);
    assert.match(await p.kaydet(), /KDV payı 500,00 TL İndirilecek KDV'ye alınacak/);
    p.isaretle(false);
    assert.doesNotMatch(await p.kaydet(), /KDV payı/);
  });
  it("işaret hiç konmadıysa ya da kullanıcı kaldırdıysa onay bugünkü gibi", async () => {
    let bagli = true;
    const p = await pencere(() => { if (!bagli) throw new Error(kapa); return payli(50000); });
    assert.doesNotMatch(await p.kaydet(), /KDV payı/);
    p.isaretle(true);
    p.isaretle(false);
    bagli = false;
    await p.gun("2026-11-04");
    assert.doesNotMatch(await p.kaydet(), /KDV payı/);
  });
});
