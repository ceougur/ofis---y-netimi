// para-1 ÖLÇÜM KAPISI. Hazır dosyada devir + devirden sonraki ilk okumalar + dosya boyu. Kullanım: node olc.mjs <kod kökü> <veri klasörü (hazir'ın kopyası)> <çıktı.json>
// (a) devirden sonra programın açılışından sonraki İLK Cari Listesi: yeni − eski < 1 sn · (b) yeni yıl dosyası en çok %10 büyür · (c) devrin toplam süresi yazılır.
import { statSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { ac, bekle, govde, orta, loop, yuk, K, CO } from "./ortak.mjs";
const [root, dir, cikti] = process.argv.slice(2);
if (!cikti) throw new Error("kullanım: node olc.mjs <kod kökü> <veri> <çıktı.json>");
const out = { kod: root, yukBasta: yuk(), olcum: {}, cari: {} };
const yaz = (ad, ms, ek = {}) => { out.olcum[ad] = { ms, ilk: ms[0], orta: orta(ms), dongu: Math.round(loop.max / 1e6), ...ek }; console.log(`${ad}: ${ms.join(" / ")} ms · döngü en çok ${out.olcum[ad].dongu} ${JSON.stringify(ek).slice(0, 300)}`); };
const oku = async (client, ad, url, n = 3) => {
  const l = []; let r; loop.reset();
  for (let i = 0; i < n; i += 1) { const s = performance.now(); r = await client.get(url); l.push(Math.round(performance.now() - s)); }
  yaz(ad, l, { durum: r.status }); return govde(r);
};
// Cari Listesi'nin cari cari sayıları (devirden önce ↔ sonra, eski ↔ yeni karşılaştırması ayrı betikte).
const cariler = veri => Object.fromEntries((veri?.accounts || []).map(a => [a.id, { ad: a.name, bakiye: a.balance ?? a.balanceMinor ?? null, gecikmis: a.overdue ?? null, adet: a.overdueCount ?? null, kart: a.planRemaining ?? null, taksit: a.overdueInstallments ?? null }]));
let { app, client, ms, dongu } = await ac(root, dir);
console.log(`kod ${root} · açılış ${ms} ms · şema ${app.store.get("PRAGMA user_version").user_version} · yük ${out.yukBasta}`);
out.cari.once = cariler(await oku(client, "once-cariListesi", "/api/workspace/accounts?limit=100000", 2));
const basla = async (url, govdeIstek) => govde(await client.post(url, govdeIstek)), taban = { company: CO, cutoff: K, option: "borc-alacak" };
loop.reset(); let s = performance.now();
const on = await basla("/api/admin/devir/preview", taban), onSon = on?.id ? await bekle(client, `/api/admin/devir/preview/${on.id}`) : { state: JSON.stringify(on) };
yaz("devir-onIzleme", [Math.round(performance.now() - s)], { state: onSon.state, durdurur: (onSon?.result?.onDenetim?.durdurur || []).map(x => x.kod) });
if (onSon.state !== "done") throw new Error("ön izleme");
loop.reset(); s = performance.now();
const uy = await basla("/api/admin/devir/uygula", { ...taban, previewId: on.id }), is = uy?.id ? await bekle(client, `/api/admin/devir/uygula/${uy.id}`) : { state: JSON.stringify(uy) };
yaz("devir-uygula", [Math.round(performance.now() - s)], { state: is.state, nedenler: is.nedenler || is.error || null });
if (is.state !== "done") throw new Error("devir");
await app.close();
({ app, client, ms, dongu } = await ac(root, dir));
yaz("devirli-acilis", [ms], { dongu });
// 1. sıra: açılıştan sonraki İLK Cari Listesi (kapının (a) ölçüsü).
out.cari.sonra = cariler(await oku(client, "devirli-cariListesi", "/api/workspace/accounts?limit=100000", 3));
const buyuk = app.store.get("SELECT account_id AS id FROM account_entries GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1").id;
for (const [ad, url] of [
  ["devirli-cariKarti", `/api/workspace/accounts/${buyuk}`], ["devirli-acikFaturalar", "/api/workspace/report-center/acik-faturalar"], ["devirli-yaslandirma", "/api/workspace/report-center/alacak-yaslandirma"],
  ["devirli-takvim", "/api/workspace/dues"], ["devirli-nakitAkisi", "/api/workspace/overview/nakit-akisi?preset=next30&overdue=1"], ["devirli-mizanGecikmis", "/api/workspace/overview/mizan?preset=all&side=overdue"], ["devirli-anlikDurum", "/api/workspace/overview"],
]) await oku(client, ad, url);
const tablo = app.store.get("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'devir_history'");
if (tablo) {
  const g = app.store.get("SELECT COUNT(*) AS satir, COALESCE(SUM(LENGTH(data)), 0) AS harf, COALESCE(SUM(CASE WHEN substr(data, 1, 1) = '+' THEN 1 ELSE 0 END), 0) AS okunur, COALESCE(MAX(LENGTH(data)), 0) AS enUzun FROM devir_history");
  out.gecmis = { ...g }; console.log(`geçmiş: ${g.satir} satır · ${(g.harf / 1e6).toFixed(2)} MB metin · hep okunan ${g.okunur} · en uzun ${g.enUzun}`);
}
await app.close();
const boy = f => (existsSync(f) ? statSync(f).size : 0), canli = path.join(dir, "data", "destekofis.sqlite");
out.dosya = { canli: boy(canli), wal: boy(`${canli}-wal`) };
console.log(`yeni yıl dosyası ${(out.dosya.canli / 1e6).toFixed(2)} MB (+ günlük ${(out.dosya.wal / 1e6).toFixed(2)})`);
out.yukSonda = yuk();
writeFileSync(cikti, JSON.stringify(out));
console.log(`bitti · yük ${out.yukBasta} → ${out.yukSonda}`);
process.exit(0);
