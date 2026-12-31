process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const agac = process.argv[2]; const { boot, must } = await import(`${agac}/test/banka-210-ortak.mjs`);
const W = "/api/workspace"; const side = await boot(); const api = side.api;
const ben = (await must("ben", api.get("/api/auth/me"))).id;
const yukle = async (name, sheets, mode) => { const s = await api.post(`${W}/dataset/stage`, { kind: "excel", fileName: `${name}.xlsx`, sheets }); if (s.status !== 200) return s; const c = await api.post(`${W}/dataset/commit`, { stageId: s.data.stageId, mode, name, confirm: true }); if (c.status !== 200) console.log("yükleme", c.status, JSON.stringify(c.data).slice(0, 300)); return c; };
const tablo = (name, ...rows) => ({ name, matrix: [["Dosya No", "Müvekkil", "Durum"], ...rows.map(([no, kisi]) => [no, kisi, "Açık"])] });
const sayfalar = async () => (await must("sayfalar", api.get(`${W}/sessions`))).sessions; const sayfa = async ad => (await sayfalar()).find(i => i.name === ad)?.key;
const gorev = async (title, caseKey, caseTab) => (await must(title, api.post(`${W}/tasks`, { title, caseKey, caseTab, assigneeId: ben, priority: "normal" }))).id;
const yer = async id => (await must("görevler", api.get(`${W}/tasks?status=open`))).find(i => i.id === id)?.place;
const satir = (key, k) => JSON.stringify(side.store.all("SELECT tab, case_key AS k, substr(values_json,1,90) AS v FROM dataset_rows WHERE dataset_key = ? AND case_key = ?", key, k));
const T1 = [tablo("Bizim İşler", ["2026/12", "Nil Er"], ["2026/40", "Lale Uz"]), tablo("Karşı Taraf", ["2026/40", "Can Ak"], ["2026/41", "Ece Koç"])];
try { console.log("kolonlar", side.store.all("PRAGMA table_info(dataset_rows)").map(c => c.name).join()); } catch (e) { console.log(e.message); }
await yukle("Dosyalar", T1, "replace"); const ilk = await sayfa("Dosyalar") || (await sayfalar())[0].key;
const lale = await gorev("Lale'yi ara", "2026/40", "Bizim İşler"); const nil = await gorev("Nil'i ara", "2026/12", "Bizim İşler");
const cariId = (await must("cari", api.post(`${W}/accounts`, { name: "Lale Uz", type: "customer", caseKey: "2026/40", caseSource: ilk, caseTitle: "2026/40 · Lale Uz" }))).id;
console.log("1. başta: Lale görevi →", JSON.stringify(await yer(lale)));
await yukle("Dosyalar", [tablo("Bizim İşler", ["2026/12", "Nil Er"]), T1[1]], "replace"); 
console.log("2. tablo yenilendi, Lale'nin satırı dosyadan çıkmış →", JSON.stringify(await yer(lale)), "| o anahtardaki kayıtlar:", JSON.stringify(side.store.all("SELECT tab, case_key FROM dataset_rows WHERE dataset_key = ? AND case_key = '2026/40'", ilk)), "sayfalar", JSON.stringify((await sayfalar()).map(s => [s.key, s.name])));
// sayfa sil + yeniden yükle
await yukle("Dosyalar", T1, "replace"); console.log("3. eski tablo geri yüklendi →", JSON.stringify(await yer(lale)));
await yukle("Rehber", [tablo("Rehber", ["2026/40", "Mehmet Başka"])], "session"); const reh = await sayfa("Rehber"); const reh1 = await gorev("Mehmet'i ara", "2026/40", "Rehber");
let d = await api.post(`${W}/sessions/delete`, { key: reh, confirm: true }); console.log("4. ikinci sayfa (Rehber) silindi", d.status, JSON.stringify(await yer(reh1)));
await yukle("Rehber", [tablo("Rehber", ["2026/40", "Mehmet Başka"])], "session"); console.log("5. Rehber yeniden yüklendi: görev →", JSON.stringify(await yer(reh1)), JSON.stringify((await sayfalar()).map(s => [s.key, s.name])));
d = await api.post(`${W}/dataset/remove`, { confirm: true }); console.log("6. ilk sayfanın tablosu kaldırılır", d.status, JSON.stringify(d.data).slice(0, 200));
d = await api.post(`${W}/sessions/delete`, { key: ilk, confirm: true }); console.log("7. ilk sayfa silinir", d.status, JSON.stringify(d.data).slice(0, 250));
const k = (await must("cari", api.get(`${W}/accounts/${cariId}`))); console.log("cari bağı", JSON.stringify([k.caseKey, k.caseSource, k.caseTitle, k.account?.caseSource]));
await side.server.close(); process.exit(0);
