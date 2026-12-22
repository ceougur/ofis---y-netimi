// KABUL 3/4 — MI-1 ekrandan: sıra ve 'Sütunları Sırala' penceresi. Koş: kos.sh tablo kabul-ekran.mjs [--bugun]
import { bolum, hucre, bitir, createUser, yukle, kayit, sirala, ekranSira, excelSira, duzelt, satir, gorunum, gun, sheets, sheetsBagla, iste } from "./ortak.mjs";
import { P, tarayici, ac, gor, dene, tablo, kart, sec, formAc, formAlan, kapat, yeniKayit, cubuk, siralaAc, oge, dugme, yeri } from "./ekran-ortak.mjs";
const S = "SATILIK", B = ["TARİH", "TİP", "METRE", "ODA", "KAT"], R = [[gun(-3), "DAİRE", "157", "4+1", "1"], [gun(-4), "VİLLA", "300", "5+2", "0"]];
const br = await tarayici(); const PERS = ["personel1", "Personel-2026!"];
await bolum(["101", "102", "103", "104", "105", "106", "107", "108", "109", "110"], async (a, sv) => {
  await createUser(sv, a, { username: "personel1" }); await yukle(a, { [S]: [B, ...R] });
  const p = await ac(br, sv.base), q = await ac(br, sv.base, PERS); const uc = async (x, m) => { await sec(x, m); const k = await kart(x); const f = await formAc(x); await kapat(x); return [await tablo(x), k, f.filter(y => y !== "Kayıt Adı")]; };
  await yeniKayit(p, { ODA: "2+1" }); await gor(async () => (await p.locator(".dynamic-table tbody tr", { hasText: "2+1" }).count()) > 0, true);
  hucre("101", "formdan yalnız ODA dolu yeni kayıt: tablo = kart = form = Excel sırası", [B, B, B], await gor(() => uc(p, "DAİRE"), [B, B, B], 4000));
  hucre("102", "başlığın üstündeki çubuk: yöneticide üç düğme", ["+ Ekle", "⇄ Sırala", "× Sil"], await gor(() => cubuk(p, "TİP"), ["+ Ekle", "⇄ Sırala", "× Sil"], 1500));
  await gor(() => cubuk(q, "TİP"), ["?"], 700);
  hucre("103", "DEĞİŞMEZ personelde çubuk çıkmaz", 0, await q.locator(".hof-colops.is-visible").count());
  const D = ["KAT", "TARİH", "TİP", "METRE", "ODA"], d = await dene(async () => { await siralaAc(p); await oge(p, "KAT").locator("button", { hasText: "Başa Al" }).click(); });
  const once = await ekranSira(a, S); await dene(() => dugme(p, "Vazgeç").click()); await kapat(p);
  hucre("104", "pencerede 'Başa Al' sonra Vazgeç: hiçbir şey değişmez", ["oldu", once, B], [d, await ekranSira(a, S), await tablo(p)]);
  const e = await dene(async () => { await siralaAc(p); await oge(p, "KAT").locator("button", { hasText: "Başa Al" }).click(); await dugme(p, "Sırayı Kaydet").click(); }); await dene(() => p.waitForSelector(P, { state: "detached", timeout: 1500 })); await kapat(p);
  hucre("105", "KAT 'Başa Al' + Sırayı Kaydet: tablo = kart = form, Excel çıktısı", ["oldu", [D, D, D], D], [e, await gor(() => uc(p, "DAİRE"), [D, D, D], 3000), await excelSira(a, S)]);
  hucre("106", "açık duran ikinci bilgisayar (personel) yenilemeden yeni sırayı görür", D, await gor(() => tablo(q), D, 5000));
  const g = await dene(() => p.locator(".hof-toast button", { hasText: "Geri Al" }).last().click({ timeout: 1500 }));
  hucre("107", "bildirimdeki Geri Al önceki sıraya döner", ["oldu", B], [g, await gor(() => tablo(p), B, 3000)]);
  const D2 = ["TARİH", "METRE", "TİP", "KAT", "ODA"], h = await dene(async () => { await siralaAc(p); await oge(p, "METRE").focus(); await p.keyboard.press("Alt+ArrowUp"); await oge(p, "ODA").locator('button[aria-label="Aşağı Al"]').click(); await dugme(p, "Sırayı Kaydet").click(); }); await kapat(p);
  hucre("108", "klavye Alt+↑ ve 'Aşağı Al'", ["oldu", D2], [h, await gor(() => tablo(p), D2, 2500)]);
  const i = await dene(async () => { await siralaAc(p); await dugme(p, "Excel'deki Sıraya Dön").click(); }); await dene(() => p.waitForSelector(P, { state: "detached", timeout: 1500 })); await kapat(p);
  hucre("109", "'Excel'deki Sıraya Dön'", ["oldu", B], [i, await gor(() => tablo(p), B, 2500)]);
  const k = await dene(async () => { await p.click(".hof-side-settings"); await p.waitForSelector(P); await p.locator(`${P} button`, { hasText: "Sütunları Sırala" }).click({ timeout: 1500 }); await p.locator(`${P} h2`, { hasText: "Sütunları Sırala" }).waitFor(); return p.$$eval(`${P} li[data-column]`, l => l.map(x => x.dataset.column)); }); await kapat(p);
  hucre("110", "Ayarlar → 'Sütunları Sırala' (dokunmatikte tek yol) aynı pencereyi açar", B, k);
});
await bolum(["111"], async (a, sv) => {
  await yukle(a, { [S]: [B, ...R] }); const p = await ac(br, sv.base), D = ["ODA", "TARİH", "TİP", "METRE", "KAT"];
  const d = await dene(async () => { await siralaAc(p); await iste(sirala(a, S, D), "öbür yönetici"); await oge(p, "KAT").locator("button", { hasText: "Başa Al" }).click(); await dugme(p, "Sırayı Kaydet").click(); await p.getByText(/Siz bakarken sütunlar değişti/).first().waitFor(); });
  hucre("111", "pencere açıkken öbür yönetici dizer: uyarı çıkar, onun sırası durur", ["oldu", D], [d, await ekranSira(a, S)]);
});
await bolum(["112", "113", "114"], async (a, sv) => {
  const G = [...B, "MÜLK SAHİBİ"]; await yukle(a, { [S]: [G, ...R.map((r, i) => [...r, `Örnek Sahip ${i}`])] }); const p = await ac(br, sv.base);
  const en = () => p.$$eval(".dynamic-table thead th", l => Math.round(l.find(t => t.textContent.trim().startsWith("TİP")).getBoundingClientRect().width));
  await gor(() => p.locator(".dynamic-table.hof-sized .hof-col-grip").count().then(x => x > 0), true); await yeri(p.locator(".dynamic-table thead")); const once = await en();
  const t = await yeri(p.locator(".dynamic-table thead th", { hasText: /^TİP/ }).locator(".hof-col-grip")), y = t.y + t.height - 5; /* üst kenarda çubuk var */ await p.mouse.move(t.x + t.width / 2, y); await p.mouse.down(); await p.mouse.move(t.x + t.width / 2 + 200, y, { steps: 6 }); await p.mouse.up();
  const elle = await gor(en, once + 200, 1500); hucre("112", "DEĞİŞMEZ başlığın kenarından elle genişletme çalışır", true, elle - once > 180);
  await kayit(a, S, { ODA: "2+1" }); const r = await sirala(a, S, ["KAT", "ODA", "MÜLK SAHİBİ", "TARİH", "TİP", "METRE"]); await p.reload(); await p.waitForSelector(".dynamic-table.hof-sized");
  hucre("113", "sütunlar dizilince elle verilen genişlik durur", [200, elle], [r.status, await gor(en, elle, 2000)]);
  await duzelt(a, (await gorunum(a)).rows.find(x => !x.__hofRecord).__hofKey, "Kayıt Adı", "Köşe Portföy"); await p.reload(); await p.waitForSelector(".dynamic-table.hof-sized");
  hucre("114", "ilk Kayıt Adı yazılıp yeni sütun gelince de genişlik durur", [true, elle], [await gor(async () => (await tablo(p)).includes("Kayıt Adı"), true, 1500), await gor(en, elle, 2000)]);
});
await bolum(["115", "116"], async (a, sv) => {
  await yukle(a, { [S]: [B, ...R] }); await iste(a.post("/api/workspace/free", { name: "SERBEST", names: B, columns: 5, rows: 3 }), "serbest sayfa"); const p = await ac(br, sv.base);
  await p.locator(".category-bar button", { hasText: "SERBEST" }).first().click(); await gor(() => p.locator(".category-tab.active", { hasText: "SERBEST" }).count(), 1);
  await dene(() => cubuk(p, "TİP")); hucre("115", "DEĞİŞMEZ serbest sayfada çubuk çıkmaz (kapsam dışı)", 0, await p.locator(".hof-colops.is-visible").count());
  await p.locator(".category-bar button", { hasText: S }).first().click(); hucre("116", "DEĞİŞMEZ veri sekmesine dönünce sütunlar yerinde", B, await gor(() => tablo(p), B));
});
await bolum(["117"], async (a, sv) => { await sheetsBagla(a); const p = await ac(br, sv.base); hucre("117", "DEĞİŞMEZ sekme adı okunamayan Sheets: tablo ve kart bütün sütunları gösterir", [B, B], await gor(async () => { await sec(p, "DAİRE"); return [await tablo(p), await kart(p)]; }, [B, B])); }, sheets(() => [B, ...R], ""));
await bolum(["118"], async (a, sv) => {
  const K = ["AD SOYAD", "TELEFON", "TARİH", "TUTAR", "NOT"]; await yukle(a, { [S]: [K, ...Array.from({ length: 12 }, (_, i) => [`Örnek${i} Kişi`, `0500 101 11 ${10 + i}`, gun(-i), `${i + 1}00,00`, "x"]), ["Kayık", "", "0500 101 11 99", gun(-1), "500,00"]] });
  const D = [...K].reverse(), n = (await gorunum(a)).rows.filter(x => x.__hofFlag).length, r = await sirala(a, S, D), p = await ac(br, sv.base); await p.locator(".category-tab", { hasText: "İşaretlenen hatalar" }).first().click();
  hucre("118", "'⚠ İşaretlenen hatalar' sekmesi de asıl sekmenin sırasıyla", [1, 200, D], [n, r.status, await gor(() => tablo(p), D, 2500)]);
});
await br.close();
const BUGUN_TUTMAZ = ["101", "102", "104", "105", "106", "107", "108", "109", "110", "111", "113", "114", "118"];
bitir(BUGUN_TUTMAZ);
