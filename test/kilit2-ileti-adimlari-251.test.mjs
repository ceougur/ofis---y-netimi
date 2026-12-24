// 2.5.1 KİLİT PAKETİ TUR 2 — BM (b) + (c) (BAŞ MİMAR KARARI 28.11 00:40 UTC, AYNEN: "(b) devir iletisinin 'Kilidi Aç / Yeniden Kilitle' adımları ekrandaki 'Kilidi Kaldır / Kilitle' ile uyuşmuyor →
// TUR 2 (kullanıcının gördüğü metin); (c) S-KD-2 iletisinin 'kilidi geriye alın' adımı etkin fiş varken reddedilecek → TUR 2 ('önce Ters Kaydet')"; görev metni: "adımlar EKRANDAKİ düğme adlarıyla
// ('Kilidi Kaldır' / 'Kilitle' — ekranda ne yazıyorsa); S-KD-2 iletisinin 'kilidi geriye alın' adımı etkin düzeltme fişi varken önce 'Ters Kaydet' adımını söyler (BM-T5-3 ile aynı düzen)").
// DEVİR NEDEN DURDU düzeni (kullanıcı 27.11 11:39): ne yapmalı adım adım, ekran adıyla. Ekranın adları ekranın KENDİ kaynağından (client/admin.html — Dönem Kilidi ve Mutabakat kartı) okunur;
// iletiler programın kendi ön denetiminden (saf çağrı — lib/devir/preflight.mjs) ve kilit ucundan (lib/... routes/ledger.mjs, kaynak). Satır bölme /\r?\n/ (ders 27).
// ESKİ KOD (taban t251-kilit-tur1) beklenen nedenle KIRMIZI: alt defter iletisi "Kilidi Aç'ı seçin" / "(Yeniden Kilitle)", S-KD-2 iletisi "kilidi 30.12.2026 gününe alın" ve etkin fişte Ters Kaydet adımı YOK.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { devirPreflight } from "../server/lib/devir/preflight.mjs";

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const html = read("client/admin.html");
const card = html.slice(html.indexOf('id="adm-period"'), html.indexOf("</form>", html.indexOf('id="adm-period"')));
const buttonText = id => (card.match(new RegExp(`id="${id}"[^>]*>([^<]+)<`)) || [])[1] || "";
const fieldText = (card.match(/<label class="hof-field"><span>([^<]+)<\/span><input type="date" id="adm-period-date"/) || [])[1] || "";
const K = "2026-12-31";
const voucher = { kimlik: "v1", no: "Fiş 2026-000001", tarih: "2026-12-01" };
const facts = extra => ({ K, kuralFarki: { satir: 1, altDefter: 0, tutarMinor: 300000, dondurmaSuruyor: false, kilit: K, kapsam: K, fisTarihi: "2027-01-01", kaynakSayisi: 1, kOncesiFark: true, fisSatirlari: [{ hesap: "659", alt: "", borc: 300000, alacak: 0 }], altDefterSatirlari: [], eskiYil: { fisTarihi: K, tutarMinor: 300000, karEtkisiMinor: -300000, satirlar: [] }, yeniYilFisleri: [], etkinFisler: [], ...extra } });
const stepsOf = (out, kod) => (out.durdurur || out.stop || []).find(row => row.kod === kod)?.neYapmali || null;
const run = f => devirPreflight(f, null, { isRoot: true, today: "2027-01-10" });

describe("BM (b) — Dönem Kilidi adımları ekrandaki adlarla", () => {
  it("ekranın adları kaynağında: alan 'Son Kapalı Gün (Dahil)', düğmeler 'Kilitle' ve 'Kilidi Kaldır'", () => {
    assert.deepEqual([fieldText, buttonText("adm-period-save"), buttonText("adm-period-clear")], ["Son Kapalı Gün (Dahil)", "Kilitle", "Kilidi Kaldır"]);
  });
  it("ön denetimin ve kilit ucunun kaynağında ekranda OLMAYAN adlar yok ('Kilidi Aç'ı', 'Yeniden Kilitle', 'kilidi … gününe alın', 'Dönem Kilidi'ni yeniden')", () => {
    for (const rel of ["server/lib/devir/preflight.mjs", "server/routes/ledger.mjs"]) {
      const code = read(rel).split(/\r?\n/).filter(line => !line.trim().startsWith("//")).join("\n");
      for (const bad of [/Kilidi Aç'ı/, /\(Yeniden Kilitle\)/, /kilidi \$\{[^}]+\} gününe alın/, /Dönem Kilidi'ni yeniden/, /kilidi yeni güne alın/]) assert.doesNotMatch(code, bad, `${rel}: ${bad}`);
    }
  });
  it("S-KD-1 (alt defter farkı) iletisi: Kilidi Kaldır → Son Kapalı Gün (Dahil) alanına gün → Kilitle (ekranın adları AYNEN)", () => {
    const steps = stepsOf(run(facts({ satir: 0, altDefter: 1, altDefterSatirlari: [{ hesap: "120", alt: "", cari: "c1", cariAd: "Cari 1", minor: -1000 }], kOncesiFark: false, eskiYil: null })), "kural-farki-alt-defter");
    assert.deepEqual(steps, [
      `Yönetim › Sistem › Dönem Kilidi'nde ${buttonText("adm-period-clear")}'ı seçin.`,
      `Sonra ${fieldText} alanına 31.12.2026 yazıp ${buttonText("adm-period-save")}'yi seçin; kilitli dönem güncel kuralla yeniden donar.`,
      "Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın.",
    ]);
  });
  it("S-KD-2 (fiş yeni yıla düşecek) iletisi: kilit geriye 'Son Kapalı Gün (Dahil) … Kilitle' ile, fiş, sonra yeniden K", () => {
    assert.deepEqual(stepsOf(run(facts()), "kural-farki-kilit"), [
      `Yönetim › Sistem › Dönem Kilidi'nde ${fieldText} alanına 30.12.2026 yazıp ${buttonText("adm-period-save")}'yi seçin (kilit geriye alınır).`,
      "Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde ön izlemedeki fişi kaydedin (tarihi 31.12.2026, tutarı 3.000,00 TL).",
      `Dönem Kilidi'nde yeniden ${fieldText} alanına 31.12.2026 yazıp ${buttonText("adm-period-save")}'yi seçin.`,
      "Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın.",
    ]);
  });
});

describe("BM (c) — S-KD-2 iletisi: etkin düzeltme fişi varken ÖNCE Ters Kaydet (BM-T5-3 ile aynı düzen)", () => {
  // BEKLENTİ BİLEREK DEĞİŞTİ (2.5.2 D4a TUR 7 — İş 1 (c) BM-K2-1; d4a7-tasarim.md §0 (c)): S-KLDK-1 = A (KİLİT TUR 4a, kullanıcı 03.12.2026 03:57 UTC) ile sunucu kilidi, etkin fişin
  // DÜZELTTİĞİ günün (fiş tarihi − 1) ÖNCESİNE almayı reddeder; o güne / sonrasına izin verir. 01.12.2026 tarihli fiş 30.11'i düzeltir → kilidi 30.12'ye almak serbest, Ters Kaydet adımı
  // GEREKSİZ (önceki beklenti 2.5.1'in "her geri almayı reddet" kuralıydı). Adım yalnız fiş kilidin gideceği günden SONRAKİ bir günü düzeltiyorsa (fiş yeni yılda) yazılır.
  it("etkin fiş eski yılda (01.12.2026 — 30.11'i düzeltir): kilit 30.12'ye fiş yerinde kalarak alınır; Ters Kaydet adımı YOK, kilit adımları AYNEN", () => {
    const steps = stepsOf(run(facts({ etkinFisler: [voucher] })), "kural-farki-kilit");
    assert.equal(steps[0], `Yönetim › Sistem › Dönem Kilidi'nde ${fieldText} alanına 30.12.2026 yazıp Kilitle'yi seçin (kilit geriye alınır).`);
    assert.equal(steps.length, 4);
  });
  it("etkin fiş yeni yılda (01.01.2027 — 31.12'yi düzeltir): 1. adım YALNIZ o fişin Ters Kaydet'i (eski yıldaki fiş listelenmez); sonra kilidi geriye alma adımları AYNEN", () => {
    const late = { kimlik: "v2", no: "Fiş 2027-000001", tarih: "2027-01-01" };
    const steps = stepsOf(run(facts({ etkinFisler: [voucher, late] })), "kural-farki-kilit");
    assert.equal(steps[0], "Önce Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden Fiş 2027-000001 (01.01.2027) fişini Ters Kaydet ile geri alın; fiş etkinken kilit 30.12.2026 gününe alınamaz.");
    assert.equal(steps[1], `Yönetim › Sistem › Dönem Kilidi'nde ${fieldText} alanına 30.12.2026 yazıp Kilitle'yi seçin (kilit geriye alınır).`);
    assert.equal(steps.length, 5);
  });
  it("fiş yokken Ters Kaydet adımı YOK (ileti yalnız kilit adımları)", () => {
    assert.doesNotMatch(stepsOf(run(facts()), "kural-farki-kilit").join(" "), /Ters Kaydet/);
  });
  it("S-KD-1 iletisinde de etkin fişte 1. adım Ters Kaydet ('kilit kaldırılamaz')", () => {
    const steps = stepsOf(run(facts({ satir: 0, altDefter: 1, altDefterSatirlari: [{ hesap: "120", alt: "", cari: "c1", cariAd: "Cari 1", minor: -1000 }], kOncesiFark: false, eskiYil: null, etkinFisler: [voucher] })), "kural-farki-alt-defter");
    assert.match(steps[0], /^Önce .*Fiş 2026-000001 \(01\.12\.2026\) fişini Ters Kaydet ile geri alın; fiş etkinken kilit kaldırılamaz\.$/);
    assert.equal(steps[1], "Yönetim › Sistem › Dönem Kilidi'nde Kilidi Kaldır'ı seçin.");
  });
});
