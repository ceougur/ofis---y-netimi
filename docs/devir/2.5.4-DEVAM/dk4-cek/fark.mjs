// Kullanım: node fark.mjs <ağaç> <etiket> <çıktı.json>   (DK4 bağımsız fark testi; aynı tohum → aynı senaryolar)
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [, , ROOT, TAG, OUT] = process.argv;
const { bootBank, must, openAccount, BANK } = await import(pathToFileURL(`${ROOT}/test/banka-210-hesap-ortak.mjs`)).then(async m => ({ ...m, must: (await import(pathToFileURL(`${ROOT}/test/banka-210-ortak.mjs`))).must }));
const W = "/api/workspace";
let seed = 20261223;
const rnd = n => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return Math.floor((seed / 0x7fffffff) * n) % n; };
const pick = list => list[rnd(list.length)];
const { api, store, server } = await bootBank();
const out = [];
try {
  const musteri = await must("m", api.post(`${W}/accounts`, { name: "Alıcı", type: "customer" }));
  const digerM = await must("m2", api.post(`${W}/accounts`, { name: "Öbür Alıcı", type: "customer" }));
  const ted = await must("t", api.post(`${W}/accounts`, { name: "Satıcı", type: "supplier" }));
  await must("kasa", api.post(`${W}/cash/opening`, { amount: "900.000", date: "2026-09-01" }));
  const mal = await must("ü", api.post(`${W}/stock`, { name: "Mal", unit: "Adet", salePrice: "500" }));
  await must("sg", api.post(`${W}/stock/${mal.id}/moves`, { kind: "in", qty: "100000", pay: "none", date: "2026-09-15" }));
  const opening = { date: "2026-10-01", amount: "100.000", confirmed: true };
  const flag = { kind: "commercial", useCheque: true, useNote: true, opening };
  const H1 = await openAccount(api, { bankName: "Ziraat", name: "Bir", ...flag });
  const H2 = await openAccount(api, { bankName: "Garanti", name: "İki", ...flag });
  const hAd = { [H1.id]: "Ziraat · Bir", [H2.id]: "Garanti · İki", "": "" };
  const canli = id => store.all("SELECT id, instrument, amount, serial_no AS no, bank, bank_account_id AS hesap FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL ORDER BY rowid", id).map(r => ({ ...r }));
  const tables = store.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").map(r => r.name).filter(n => !/session|login|idempot|request|audit/i.test(n));
  const foto = () => tables.map(n => { try { return `${n}:${JSON.stringify(store.all(`SELECT * FROM "${n}"`))}`; } catch { return `${n}:?`; } });
  const kalem = [{ itemId: mal.id, qty: 10, unitPrice: 100, vatRate: 0 }];
  let no = 0;
  const N = Number(process.env.N || 260);
  for (let k = 0; k < N; k++) {
    const alis = k % 2 === 1;
    const P = `S${k}-`;
    const gun = "2026-10-02";
    const nolar = [`${P}A`, `${P}B`, `${P}a`, `${P}C`, ""];
    const bankalar = ["Akbank", "akbank", "İş", "iş", ""];
    const adet = 2 + rnd(2);
    const yeniSatir = i => ({ instrument: rnd(4) ? "cheque" : "note", amount: 100 + i, dueDate: "2026-12-15", serialNo: pick(nolar), ...(alis ? { bankAccountId: pick([H1.id, H2.id]) } : { bank: pick(bankalar) }), drawer: "K" });
    // ilk fatura: ayrık no'lar
    const ilk = Array.from({ length: adet }, (_, i) => ({ ...yeniSatir(i), serialNo: `${P}ilk${i}` }));
    const govde = (cheques, extra = {}) => ({ scenario: alis ? "goods_purchase" : "goods_sale", accountId: alis ? ted.id : musteri.id, ...(alis ? { number: `F-${k}` } : {}), issueDate: gun, lines: kalem, payment: { rest: "open", dueDate: "2026-11-01", cash: [{ amount: 50, method: "cash", lineKey: "i0" }], cheques, endorse: extra.endorse || [] } });
    let endorse = [];
    if (alis && rnd(3) === 0) {
      const c = await must("müşteri çeki", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: 77, issueDate: "2026-10-01", dueDate: "2026-12-01", accountId: digerM.id, serialNo: `${P}A`, bank: hAd[H1.id] }));
      endorse = [c.id || c.cheque?.id];
    }
    const f = await must("fatura", api.post(`${W}/invoices`, govde(ilk, { endorse })));
    // komşu evrak: ayrı faturada
    const komsu = await must("komşu", api.post(`${W}/invoices`, { ...govde([{ ...yeniSatir(9), serialNo: pick(nolar) || `${P}D` }]), ...(alis ? { number: `G-${k}` } : {}) }));
    // çek kartından no verme (bir bölümü "Yine de")
    const kart = [];
    for (const c of canli(f.id)) {
      const s = pick(nolar);
      let r = await api.put(`${W}/cheques/${c.id}`, { serialNo: s, ...(alis ? {} : { bank: pick(bankalar) }) });
      let onay = false;
      if (r.status === 409 && rnd(3)) { onay = true; const h = canli(f.id).find(x => x.id === c.id); r = await api.put(`${W}/cheques/${c.id}`, { serialNo: s, ...(alis ? {} : { bank: h.bank }), allowDuplicate: true }); }
      kart.push([r.status, onay]);
    }
    const once = canli(f.id);
    const komsular = store.all("SELECT direction, instrument, serial_no AS no, bank, bank_account_id AS hesap FROM cheques WHERE deleted_at IS NULL AND (invoice_id <> ? OR invoice_id IS NULL) AND serial_no LIKE ?", f.id, `${P}%`).map(r => ({ ...r }));
    // değişiklik (formun gövdesi: kimlik + bugünkü hâl)
    let satir = once.map(c => ({ id: c.id, instrument: c.instrument, amount: c.amount, dueDate: "2026-12-15", serialNo: c.no, bank: alis && c.instrument === "cheque" ? "" : c.bank, drawer: "K", ...(alis ? { bankAccountId: c.hesap } : {}) }));
    const islem = [];
    for (let t = 0, m = 1 + rnd(3); t < m; t++) {
      const i = rnd(satir.length || 1);
      const op = pick(["yok", "no", "tur", "banka", "takas", "dondur", "silEkle", "ekle", "ikiKez", "sira", "bosluk", "sil", "tutar"]);
      islem.push(`${op}${i}`);
      if (!satir[i] && op !== "ekle") continue;
      if (op === "no") satir[i] = { ...satir[i], serialNo: pick([...nolar, ...satir.map(s => s.serialNo)]) };
      if (op === "tur") satir[i] = { ...satir[i], instrument: satir[i].instrument === "note" ? "cheque" : "note", ...(alis && !satir[i].bankAccountId ? { bankAccountId: H1.id } : {}) };
      if (op === "banka") satir[i] = alis ? { ...satir[i], bankAccountId: pick([H1.id, H2.id]) } : { ...satir[i], bank: pick(bankalar) };
      if (op === "takas" && satir.length > 1) { const j = (i + 1) % satir.length; const a = satir[i].serialNo; satir[i] = { ...satir[i], serialNo: satir[j].serialNo }; satir[j] = { ...satir[j], serialNo: a }; }
      if (op === "dondur") { const s = satir.map(x => x.serialNo); satir = satir.map((x, q) => ({ ...x, serialNo: s[(q + 1) % s.length] })); }
      if (op === "silEkle") { const { id, ...kalan } = satir[i]; satir = [...satir.filter((_, q) => q !== i), { ...kalan, amount: 33 }]; }
      if (op === "ekle") satir = [...satir, yeniSatir(20 + t)].slice(0, 6);
      if (op === "ikiKez") satir = [...satir, { ...satir[i], amount: 11 }].slice(0, 6);
      if (op === "sira") satir = [...satir].reverse();
      if (op === "bosluk") satir[i] = { ...satir[i], serialNo: ` ${satir[i].serialNo}  ` };
      if (op === "sil") satir = satir.filter((_, q) => q !== i);
      if (op === "tutar") satir[i] = { ...satir[i], amount: satir[i].amount + 1 };
    }
    // KÂHİN (karar metninden): son hâl kümesinde aynı yön + tür + no + banka (ASCII harf duyarsız) ikizi olan ve YENİ ya da (tür, no, banka) DEĞİŞMİŞ satır varsa ret.
    const kucuk = s => s.replace(/[A-Z]/g, x => x.toLowerCase());
    const alindi = new Set();
    const eskiler = new Map(once.map(c => [c.id, c]));
    const son = satir.map(s => {
      const e = s.id && !alindi.has(s.id) ? eskiler.get(s.id) : null; if (s.id) alindi.add(s.id);
      const bank = (alis ? (s.instrument === "cheque" ? hAd[s.bankAccountId] : s.bank) : s.bank) || "";
      const x = { instrument: s.instrument, no: s.serialNo.trim(), bank };
      return { ...x, degisti: !e || e.instrument !== x.instrument || e.no !== x.no || e.bank !== x.bank };
    });
    const yon = alis ? "out" : "in";
    const ayni = (a, b) => a.no && a.no === b.no && a.instrument === b.instrument && kucuk(a.bank) === kucuk(b.bank);
    const ikizi = q => son.some((s, w) => w !== q && ayni(son[q], s)) || komsular.some(s => s.direction === yon && ayni(son[q], s));
    const beklenenYeni = son.some((s, q) => s.degisti && ikizi(q)) ? 409 : 200;
    const beklenenEski = son.some((_, q) => ikizi(q)) ? 409 : 200;
    const f0 = foto();
    const r = await api.post(`${W}/invoices/${f.id}/edit`, govde(satir, { endorse }));
    let kalinti = [];
    if (r.status !== 200) { const f1 = foto(); kalinti = f0.map((s, i) => (s === f1[i] ? "" : tables[i])).filter(Boolean); }
    out.push({ k, alis, islem, status: r.status, code: r.code || "", err: r.status === 200 ? "" : r.error, beklenenYeni, beklenenEski, kalinti, ciro: endorse.length, once: once.map(c => [c.instrument, c.no, c.bank]), istenen: satir.map(s => [s.id ? "eski" : "yeni", s.instrument, s.serialNo, alis ? hAd[s.bankAccountId] || "" : s.bank]), sonra: canli(f.id).map(c => [c.instrument, c.no, c.bank, c.amount, hAd[c.hesap || ""]]), komsu: komsular.map(c => [c.direction, c.instrument, c.no, c.bank]), kart });
    void komsu; no++;
  }
  const son = await api.get(`${W}/ledger/integrity`);
  out.push({ mutabakat: son.data.ok, hata: (son.data.failures || []).slice(0, 3) });
} finally {
  writeFileSync(OUT, JSON.stringify(out));
  await server.close();
}
const s = out.filter(x => x.status);
console.log(TAG, "senaryo", s.length, "200:", s.filter(x => x.status === 200).length, "409dup:", s.filter(x => x.code === "cheque-duplicate").length, "başka:", JSON.stringify(s.filter(x => x.status !== 200 && x.code !== "cheque-duplicate").reduce((m, x) => ({ ...m, [`${x.status} ${x.code}`]: (m[`${x.status} ${x.code}`] || 0) + 1 }), {})), "kalıntı:", s.filter(x => x.kalinti.length).length, "mutabakat:", out.at(-1).mutabakat);
for (const ad of ["beklenenYeni", "beklenenEski"]) console.log(" ", ad, "uyuşmaz:", s.filter(x => (x.status === 200 ? 200 : 409) !== x[ad] && (x.status === 200 || x.code === "cheque-duplicate")).length);
