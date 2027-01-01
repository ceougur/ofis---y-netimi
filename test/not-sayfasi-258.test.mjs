// 2.5.8 ET-30 (S-258-21 = A, belge S-258-82) — Aynı Dosya No ofisin iki sayfasında iki ayrı kişinin olabilir: yeni yazılan not, telefon, haciz ve belge yalnız yazıldığı sayfadaki kişinin kartında
// görünür. Eski satırın sayfası yazılmamıştır: iki kişide de kalır, yanında "kime ait olduğu belli değil". 2.5.7'nin görev çözümüyle (gorev-sayfasi-257) aynı kural; göç yok.
// Nasıl bozulur?: satır yazılırken sayfa saklanmaz · sayfa adı ya da tablosu değişince kendi satırı "başkasının" olur · sayfa ya da kayıt silinince satır hiçbir kartta görünmez ·
// silinip geri yüklenen satır sayfasını unutur · bir sayfada numara değişince öbür kişinin satırı da gider · devirde denetim kaydı taşınmaz · tek sayfalı ofiste yazı çıkar.
// Hangi yanlış kod geçerdi?: yalnız "Mehmet'in kartında Nil'in notu yok" diyen sınama, eski satırı da gizleyen (bilgi kaybettiren) kodu geçirirdi; her adımda iki kartın
// TAM listesi ve işareti birlikte sınanır.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, it } from "node:test";
import vm from "node:vm";
import { createLogger } from "../server/lib/logger.mjs";
import { readZip } from "../server/lib/zip.mjs";
import { boot, must } from "./banka-210-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { saat } from "./fixtures/para-254-ortak.mjs";
import { W, kisi, sirketten, tabloYukle } from "./fixtures/yetki-258-ortak.mjs";

const NO = "2026/12";
const ek = (url, sorgu) => `${url}${url.includes("?") ? "&" : "?"}${sorgu}`;
/** Bir şirketin sayfaları ve kayıt geçmişi; istek, pencerenin sayfasını taşır (?hofPage=). */
const defter = api => {
  const d = {
    sayfalar: async () => (await must("sayfalar", api.get(`${W}/sessions`))).sessions,
    sayfa: async ad => (await d.sayfalar()).find(item => item.name === ad)?.key,
    gecmis: async (page, no = NO, kim = api) => {
      const oku = yol => must(yol, kim.get(ek(`${W}/cases/${encodeURIComponent(no)}/${yol}`, `hofPage=${encodeURIComponent(page)}`)));
      const [{ items }, { documents }] = await Promise.all([oku("activity"), oku("documents")]);
      return [...items, ...documents].map(item => `${item.text || item.phone || item.title || item.name || `${item.type} ${item.amount}`}${item.unsure ? " ?" : ""}`).sort();
    },
    yaz: async (page, kim, tel, { no = NO, istemci = api } = {}) => {
      const kayit = yol => ek(`${W}/cases/${encodeURIComponent(no)}/${yol}`, `hofPage=${encodeURIComponent(page)}`);
      return {
        note: (await must("not", istemci.post(kayit("notes"), { note: `${kim} notu` }))).id,
        phone: (await must("telefon", istemci.post(kayit("phones"), { phone: tel, label: "Cep" }))).id,
        lien: (await must("haciz", istemci.post(kayit("liens"), { title: `${kim} haczi`, placedAt: "2026-10-01" }))).id,
        document: (await must("belge", istemci.raw("POST", kayit(`documents?name=${encodeURIComponent(`${kim} belgesi.txt`)}`), { body: Buffer.from(`${kim} sözleşmesi`), headers: { "content-type": "application/octet-stream", "x-hof-upload": "1" } }))).data.id,
      };
    },
  };
  return d;
};
/** 2.5.8'den önce yazılmış satır: denetim kaydında sayfa yok. */
const eskit = (db, ids) => { for (const id of Object.values(ids)) db.prepare("UPDATE audit_events SET payload_json = json_remove(payload_json, '$.caseSource') WHERE entity_id = ? AND type LIKE 'case.%.created'").run(id); };
const NIL = ["05001112233", "Nil belgesi.txt", "Nil haczi", "Nil notu"];
const MEHMET = ["05321234567", "Mehmet belgesi.txt", "Mehmet haczi", "Mehmet notu"];
const ESKI = ["05321112233", "Eski belgesi.txt", "Eski haczi", "Eski notu"];
const soru = satirlar => satirlar.map(satir => `${satir} ?`);
const hepsi = (...listeler) => listeler.flat().sort();

describe("ET-30: aynı Dosya No iki sayfada", { concurrency: false }, () => {
  let side;
  let api;
  let d;
  let ilk;
  let rehber;
  let nil;

  beforeEach(async () => {
    side = await boot({ log: createLogger("silent") });
    api = side.api;
    d = defter(api);
    await tabloYukle(api, "Dosyalar", [[NO, "Nil Er"], ["2026/40", "Lale Uz"]]);
    ilk = (await d.sayfalar())[0].key;
    eskit(side.db, await d.yaz(ilk, "Eski", "05321112233"));
    nil = await d.yaz(ilk, "Nil", "0500 111 22 33");
    assert.deepEqual(await d.gecmis(ilk), hepsi(NIL, ESKI), "numara tek sayfada: işaret yok");
    await tabloYukle(api, "Rehber", [[NO, "Mehmet Başka"]], "session");
    rehber = await d.sayfa("Rehber");
    await d.yaz(rehber, "Mehmet", "05321234567");
  });
  const kapat = () => side.server.close();

  it("yeni yazılan yalnız kendi kişisinde; eskisi ikisinde de, işaretiyle; hangi pencerenin yazdığı sayılır, son seçilen sayfa değil", async () => {
    try {
      assert.deepEqual([await d.gecmis(ilk), await d.gecmis(rehber)], [hepsi(NIL, soru(ESKI)), hepsi(MEHMET, soru(ESKI))]);
      // Aynı kullanıcının iki penceresi: seçili sayfa Rehber iken Dosyalar penceresinden yazılan not Nil'indir.
      await must("Rehber seçilir", api.post(`${W}/sessions/select`, { key: rehber }));
      await must("not", api.post(ek(`${W}/cases/${encodeURIComponent(NO)}/notes`, `hofPage=${encodeURIComponent(ilk)}`), { note: "İkinci pencere" }));
      assert.deepEqual([(await d.gecmis(ilk)).includes("İkinci pencere"), (await d.gecmis(rehber)).includes("İkinci pencere")], [true, false]);
      // Toplu indirme de açık sayfanın kişisine göre.
      for (const [page, kim] of [[ilk, "Nil"], [rehber, "Mehmet"]]) {
        const zip = await api.raw("GET", ek(`${W}/cases/${encodeURIComponent(NO)}/documents/archive`, `hofPage=${encodeURIComponent(page)}`));
        assert.deepEqual(readZip(zip.buffer).map(dosya => dosya.name).sort(), ["Eski belgesi.txt", `${kim} belgesi.txt`]);
      }
      // Numarası tek sayfada olan kişide eski satır da işaretsiz.
      eskit(side.db, await d.yaz(ilk, "Lale", "05321234567", { no: "2026/40" }));
      assert.deepEqual(await d.gecmis(ilk, "2026/40"), ["05321234567", "Lale belgesi.txt", "Lale haczi", "Lale notu"]);
    } finally { await kapat(); }
  });

  // S-258-88 = A. Hangi yanlış kod geçerdi?: notu her zaman son sayfanın adıyla yazan kod Mehmet'in satırını doğru çıkarırdı; bu yüzden iki kişi, eski satır ve tek sayfadaki numara birlikte.
  it("Kayıt Notları ve Görevler raporu: satır, yazıldığı sayfadaki kişinin adıyla; sayfası bilinmeyende numara ve 'belli değil'", async () => {
    try {
      const rapor = async id => (await must(id, api.get(`${W}/report-center/${id}?preset=all`))).rows;
      const notlar = async () => Object.fromEntries((await rapor("notlar")).map(row => [row[2], row[1]]));
      const gorevler = async () => Object.fromEntries((await rapor("gorevler")).map(row => [row[0], row[1]]));
      const gorev = (page, title, caseKey = NO) => must("görev", api.post(ek(`${W}/tasks`, `hofPage=${encodeURIComponent(page)}`), { title, caseKey }));
      await gorev(ilk, "Nil görevi");
      await gorev(rehber, "Mehmet görevi");
      await gorev(ilk, "Eski görev");
      await gorev(ilk, "Lale görevi", "2026/40");
      side.db.prepare("UPDATE tasks SET case_source = '' WHERE title IN ('Eski görev', 'Lale görevi')").run();
      eskit(side.db, { note: (await d.yaz(ilk, "Lale", "05321112234", { no: "2026/40" })).note });
      const BELLI_DEGIL = `${NO} · kime ait olduğu belli değil`;
      assert.deepEqual(await notlar(), { "Eski notu": BELLI_DEGIL, "Nil notu": `${NO} · Nil Er`, "Mehmet notu": `${NO} · Mehmet Başka`, "Lale notu": "2026/40 · Lale Uz" });
      assert.deepEqual(await gorevler(), { "Nil görevi": `${NO} · Nil Er`, "Mehmet görevi": `${NO} · Mehmet Başka`, "Eski görev": BELLI_DEGIL, "Lale görevi": "2026/40 · Lale Uz" });
      // Karttaki kural: aynı adlı kişi öbür sayfada da varsa (adı büyük harfle, durumu başka) aynı kişidir; silinmiş kaydın sayfası sayılmaz, o kayda yazılmış not kişisini korur.
      await tabloYukle(api, "Yeni Liste", [["2026/40", "LALE UZ"], ["2026/50", "Ece Koç"]], "session");
      const liste = await d.sayfa("Yeni Liste");
      await gorev(liste, "Ece görevi", "2026/50");
      eskit(side.db, { note: (await d.yaz(liste, "Ece", "05321112234", { no: "2026/50" })).note });
      await must("aynı numara Rehber'de başka kişi", api.post(ek(`${W}/records`, `hofPage=${encodeURIComponent(rehber)}`), { sourceName: "Rehber", values: { "Dosya No": "2026/50", "Müvekkil": "Can Ak" } }));
      assert.deepEqual([(await notlar())["Lale notu"], (await notlar())["Ece notu"]], ["2026/40 · Lale Uz", "2026/50 · kime ait olduğu belli değil"]);
      await must("Can Ak'ın notu", api.post(ek(`${W}/cases/${encodeURIComponent("2026/50")}/notes`, `hofPage=${encodeURIComponent(rehber)}`), { note: "Can notu" }));
      await must("Can Ak'ın kaydı silinir", api.post(ek(`${W}/deleted`, `hofPage=${encodeURIComponent(rehber)}`), { caseKey: "2026/50" }));
      assert.deepEqual([(await notlar())["Ece notu"], (await notlar())["Can notu"], (await gorevler())["Ece görevi"]], ["2026/50 · Ece Koç", "2026/50 · Can Ak", "2026/50 · Ece Koç"]);
      await must("Yeni Liste silinir", api.post(`${W}/sessions/delete`, { key: liste, confirm: true }));
      // Mehmet'in sayfası silinince notu Nil'in adını almaz; eski not tek kişiye kalır.
      await must("Rehber silinir", api.post(`${W}/sessions/delete`, { key: rehber, confirm: true }));
      assert.deepEqual(await notlar(), { "Eski notu": `${NO} · Nil Er`, "Nil notu": `${NO} · Nil Er`, "Mehmet notu": BELLI_DEGIL, "Lale notu": "2026/40 · Lale Uz", "Ece notu": "2026/50", "Can notu": "2026/50" });
    } finally {
      await kapat();
    }
  });

  it("her rol aynı ayrımı görür; kutusu boş kişi hiçbirini", async () => {
    try {
      for (const role of ["muhasebe", "avukat", "personel"]) {
        const { client, id } = await kisi(side.server, api, role, role);
        assert.deepEqual([await d.gecmis(ilk, NO, client), await d.gecmis(rehber, NO, client)], [hepsi(NIL, soru(ESKI)), hepsi(MEHMET, soru(ESKI))], role);
        await must("kutu", api.put(`/api/companies/access/${id}`, { companies: [] }));
        assert.equal((await client.get(`${W}/cases/${encodeURIComponent(NO)}/activity`)).status, 403, role);
      }
      // Sayfa, yazan kişinin penceresinden: personel Rehber'de yazar.
      const { client } = await kisi(side.server, api, "yazan", "avukat");
      await d.yaz(rehber, "Derya", "05321112233", { istemci: client });
      assert.deepEqual([(await d.gecmis(ilk)).some(satir => /Derya/.test(satir)), (await d.gecmis(rehber)).filter(satir => /Derya/.test(satir))], [false, ["Derya belgesi.txt", "Derya haczi", "Derya notu"]]);
    } finally { await kapat(); }
  });

  it("düzelt, sil, geri yükle: satır sayfasını korur; Kayıt Tahsilatı kalır ve Toplam Tahsilat değişmez", async () => {
    try {
      await must("düzelt", api.put(`${W}/notes/${nil.note}`, { note: "Nil notu" }));
      for (const [yol, id] of [["notes", nil.note], ["phones", nil.phone], ["liens", nil.lien], ["documents", nil.document]]) await must("sil", api.del(`${W}/${yol}/${id}`));
      assert.deepEqual(await d.gecmis(ilk), soru(ESKI));
      for (const satir of (await must("silinenler", api.get("/api/admin/trash"))).filter(item => /^Nil|Cep/.test(item.title))) await must("geri yükle", api.post("/api/admin/trash/restore", { id: satir.id }));
      assert.deepEqual([await d.gecmis(ilk), await d.gecmis(rehber)], [hepsi(NIL, soru(ESKI)), hepsi(MEHMET, soru(ESKI))]);
      side.db.prepare("INSERT INTO payments (id, case_key, amount, date, note, method, created_by, created_at) VALUES ('eski-tahsilat', ?, 250, '2026-01-05', 'Eski sürüm', 'cash', 'eski', '2026-01-05T09:00:00.000Z')").run(NO);
      for (const page of [ilk, rehber]) {
        const { items, paidTotal } = await must("geçmiş", api.get(ek(`${W}/cases/${encodeURIComponent(NO)}/activity`, `hofPage=${encodeURIComponent(page)}`)));
        assert.deepEqual([items.filter(item => item.type === "payment").map(item => [item.amount, item.unsure]), paidTotal], [[[250, true]], 250]);
      }
    } finally { await kapat(); }
  });

  it("sayfanın adı değişir, tablosu yeniden yüklenir: satırlar yerinde", async () => {
    try {
      await must("ad", api.post(`${W}/sessions/rename`, { key: ilk, name: "Süren Dosyalar" }));
      await must("ad", api.post(`${W}/sessions/rename`, { key: rehber, name: "Kişiler" }));
      await tabloYukle(api, "Süren Dosyalar", [["2026/41", "Can Ak"], [NO, "Nil Er"], ["2026/40", "Lale Uz"]], "replace", `?hofPage=${encodeURIComponent(ilk)}`);
      assert.deepEqual((await d.sayfalar()).map(item => item.key), [ilk, rehber]);
      assert.deepEqual([await d.gecmis(ilk), await d.gecmis(rehber)], [hepsi(NIL, soru(ESKI)), hepsi(MEHMET, soru(ESKI))]);
    } finally { await kapat(); }
  });

  it("yazıldığı sayfa bugün yoksa (silindi ya da numara o sayfadan çıktı) satır kaybolmaz: 'belli değil'", async () => {
    try {
      await tabloYukle(api, "Rehber", [["2026/90", "Ece Koç"]], "replace", `?hofPage=${encodeURIComponent(rehber)}`);
      assert.deepEqual(await d.gecmis(ilk), hepsi(NIL, soru(MEHMET), ESKI), "numara Rehber'de kalmadı");
      await must("Rehber silinir", api.post(`${W}/sessions/delete`, { key: rehber, confirm: true }));
      assert.deepEqual(await d.gecmis(ilk), hepsi(NIL, soru(MEHMET), ESKI), "sayfa silindi");
      await tabloYukle(api, "Rehber", [[NO, "Mehmet Başka"]], "session");
      const yeni = await d.sayfa("Rehber");
      assert.notEqual(yeni, rehber);
      assert.deepEqual([await d.gecmis(ilk), await d.gecmis(yeni)], [hepsi(NIL, soru(MEHMET), soru(ESKI)), hepsi(soru(MEHMET), soru(ESKI))], "yeniden yüklenen sayfa yeni sayfadır");
    } finally { await kapat(); }
  });

  it("Kayıt Sil: silinen kişinin satırları kaybolmaz, öbür kişide 'belli değil'; eski satır işaretsiz (tek canlı kişi); geri alınınca yine ayrılır", async () => {
    try {
      const sil = (yol, page) => must(yol, api.post(ek(`${W}/${yol}`, `hofPage=${encodeURIComponent(page)}`), { caseKey: NO }));
      await sil("deleted", ilk);
      assert.deepEqual(await d.gecmis(rehber), hepsi(MEHMET, soru(NIL), ESKI), "Nil Er silindi");
      await sil("deleted/restore", ilk);
      assert.deepEqual([await d.gecmis(ilk), await d.gecmis(rehber)], [hepsi(NIL, soru(ESKI)), hepsi(MEHMET, soru(ESKI))]);
      // Programda eklenmiş kayıt da öyle; başka numaranın silinmesi etkilemez.
      await must("yeni kayıt", api.post(ek(`${W}/cases`, `hofPage=${encodeURIComponent(rehber)}`), { caseKey: "2026/40", client: "Derya Dal" }));
      await d.yaz(rehber, "Derya", "05321234567", { no: "2026/40" });
      assert.deepEqual(await d.gecmis(ilk, "2026/40"), []);
      await must("sil", api.post(ek(`${W}/deleted`, `hofPage=${encodeURIComponent(rehber)}`), { caseKey: "2026/40" }));
      assert.deepEqual([await d.gecmis(ilk, "2026/40"), await d.gecmis(ilk)], [soru(["05321234567", "Derya belgesi.txt", "Derya haczi", "Derya notu"]), hepsi(NIL, soru(ESKI))]);
    } finally { await kapat(); }
  });

  it("aylık liste: iki sayfadaki kaydın adı aynıysa aynı kişidir; notları iki sayfada da görünür, işaretsiz; adı başka olan ayrı kalır", async () => {
    try {
      await tabloYukle(api, "Aralık", [[NO, "NİL ER"], ["2026/40", "Can Ak"]], "session");
      const aralik = await d.sayfa("Aralık");
      await d.yaz(aralik, "Ek", "05321234567");
      const NILIN = hepsi(NIL, soru(ESKI), ["05321234567", "Ek belgesi.txt", "Ek haczi", "Ek notu"]);
      assert.deepEqual([await d.gecmis(ilk), await d.gecmis(aralik), await d.gecmis(rehber)], [NILIN, NILIN, hepsi(MEHMET, soru(ESKI))]);
      await d.yaz(ilk, "Lale", "05321112233", { no: "2026/40" });
      assert.deepEqual(await d.gecmis(aralik, "2026/40"), [], "Lale Uz ile Can Ak");
    } finally { await kapat(); }
  });

  // Aşağıdakiler gerçek tabloların düzenleriyle: kişi, ekranda görünen adıyla ve kendi sekmesinin kolonundan okunur.
  const yukle = async (name, sheets) => {
    const stage = await must(`${name} oku`, api.post(`${W}/dataset/stage`, { kind: "excel", fileName: `${name}.xlsx`, sheets: sheets.map(([ad, matrix]) => ({ name: ad, matrix })) }));
    await must(`${name} yükle`, api.post(`${W}/dataset/commit`, { stageId: stage.stageId, mode: "session", name, confirm: true }));
    return d.sayfa(name);
  };
  const notYaz = (page, no, note) => must("not", api.post(ek(`${W}/cases/${encodeURIComponent(no)}/notes`, `hofPage=${encodeURIComponent(page)}`), { note }));

  it("aylık liste: ad programda düzeltilmişse ekrandaki ad sayılır; telefonu değişmiş aynı adlı kişide not 'belli değil' ile kalır", async () => {
    try {
      const H = ["Dosya No", "Müvekkil", "Telefon"];
      const kasim = await yukle("Kasım", [["K", [H, ["2026/61", "Nil Er", "05321112233"], ["2026/62", "Lale Uz", "05001112233"], ["2026/63", "Can Ak", "05001112240"], ["2026/64", "Ece Koç", "05001112241"]]]]);
      const aralik = await yukle("Aralık", [["A", [H, ["2026/61", "Nill Er", "05321112233"], ["2026/62", "Lale Uz", "05001112242"], ["2026/63", "Can Ak", "05001112240"], ["2026/64", "Ece Koç", "05001112241"]]]]);
      const duzelt = (caseKey, field, value) => must("düzelt", api.post(ek(`${W}/overrides`, `hofPage=${encodeURIComponent(aralik)}`), { caseKey, field, value }));
      await duzelt("2026/61", "Müvekkil", "Nil Er");
      await duzelt("2026/63", "Müvekkil", "Mehmet Başka");
      const goren = [];
      for (const no of ["2026/61", "2026/62", "2026/63", "2026/64"]) {
        await notYaz(kasim, no, `${no} notu`);
        goren.push([await d.gecmis(kasim, no), await d.gecmis(aralik, no)]);
      }
      assert.deepEqual(goren, [
        [["2026/61 notu"], ["2026/61 notu"]], // yazım hatası programda düzeltilmiş: aynı kişi
        [["2026/62 notu"], ["2026/62 notu ?"]], // adı aynı, telefonu başka
        [["2026/63 notu"], []], // satır programda başka kişiye çevrilmiş
        [["2026/64 notu"], ["2026/64 notu"]],
      ]);
    } finally { await kapat(); }
  });

  it("raporlar programda düzeltilmiş adı yazar, düzeltme yalnız kendi sayfasında (S-258-106); eklenen 'Baba Adı' sütunu kişinin adı sayılmaz", async () => {
    try {
      const [H, TEL] = [["Dosya No", "Müvekkil", "Telefon"], "05001112233"];
      const kasim = await yukle("Kasım", [["K", [H, ["2026/61", "Ayşe Yılmz", TEL], ["2026/62", "Lale Uz", TEL], ["2026/63", "Can Ak", TEL], ["2026/64", "", TEL], ["2026/65", "Ece Koç", TEL]]]]);
      const aralik = await yukle("Aralık", [["A", [H, ["2026/61", "Mehmet Başka", "05001112234"], ["2026/63", "Can Ak", TEL]]]]);
      const [adli, adli2] = [await yukle("Adlı", [["B", [["Dosya No", "ADI", "Telefon"], ["2026/71", "Ali Kaya", TEL]]]]), await yukle("Adlı 2", [["C", [["Dosya No", "ADI", "Telefon"], ["2026/71", "Ali Kaya", TEL]]]])];
      const adSoyad = await yukle("Ad Soyad", [["D", [["Adı", "Soyadı", "Telefon"], ["Ayşe", "Yılmz", TEL], ["Yıldız Ticaret Ltd. Şti.", "", TEL]]]]);
      const [ayse, yildiz] = side.db.prepare("SELECT case_key AS k FROM dataset_rows WHERE dataset_key = ? ORDER BY position").all(adSoyad).map(row => row.k);
      const sayfada = (page, yol, body) => must(yol, api.post(ek(`${W}/${yol}`, `hofPage=${encodeURIComponent(page)}`), body));
      const duzelt = (page, caseKey, value, field = "Müvekkil") => sayfada(page, "overrides", { caseKey, field, value });
      const yaz = async (page, no, ad = no) => { await notYaz(page, no, ad); await sayfada(page, "tasks", { title: ad, caseKey: no }); };
      await sayfada(kasim, "records", { sourceName: "K", values: { __sheet: "K", "Dosya No": "2026/90", "Müvekkil": "Yeni Kisi" } });
      for (const no of ["2026/61", "2026/62", "2026/64", "2026/65", "2026/90"]) await yaz(kasim, no);
      await yaz(aralik, "2026/61", "Aralık 61");
      await notYaz(kasim, "2026/63", "2026/63");
      side.db.prepare("UPDATE audit_events SET payload_json = json_remove(payload_json, '$.caseSource') WHERE entity_id IN (SELECT id FROM notes WHERE note = '2026/63') AND type = 'case.note.created'").run();
      await yaz(adli, "2026/71");
      await sayfada(adli, "columns/add", { tab: "B", name: "Baba Adı", after: "ADI" });
      await duzelt(adli, "2026/71", "Veli Kaya", "Baba Adı");
      await duzelt(kasim, "2026/61", "Ayşe Yılmaz");
      await yaz(adSoyad, ayse, "Ayşe");
      await yaz(adSoyad, yildiz, "Yıldız");
      await duzelt(adSoyad, ayse, "Yılmaz", "Soyadı");
      await duzelt(kasim, "2026/62", "");
      await duzelt(aralik, "2026/63", "Mehmet Başka");
      await duzelt(kasim, "2026/64", "Boşken Yazılan");
      await duzelt(kasim, "2026/65", "Ece Koçak");
      await duzelt(kasim, "2026/90", "Yeni Kişi");
      await sayfada(kasim, "deleted", { caseKey: "2026/65" });
      const rapor = async id => (await must(id, api.get(`${W}/report-center/${id}?preset=all`))).rows;
      const AD = { "2026/61": "2026/61 · Ayşe Yılmaz", "Aralık 61": "2026/61 · Mehmet Başka", "2026/62": `2026/62 · ${TEL}`, "2026/64": "2026/64 · Boşken Yazılan", "2026/65": "2026/65 · Ece Koçak", "2026/71": "2026/71 · Ali Kaya", Ayşe: "Ayşe · Yılmaz", Yıldız: "Yıldız Ticaret Ltd. Şti.", "2026/90": "2026/90 · Yeni Kişi" };
      const notlar = async () => { const { "Eski notu": e, "Nil notu": n, "Mehmet notu": m, ...kalan } = Object.fromEntries((await rapor("notlar")).map(row => [row[2], row[1]])); return kalan; };
      // Sayfası yazılmamış notta numara iki sayfada; biri programda başka kişiye çevrilmiş.
      const NOTLAR = { ...AD, "2026/63": "2026/63 · kime ait olduğu belli değil" };
      assert.deepEqual(await notlar(), NOTLAR);
      assert.deepEqual(Object.fromEntries((await rapor("gorevler")).map(row => [row[0], row[1]])), AD);
      await sayfada(kasim, "deleted/restore", { caseKey: "2026/65" });
      assert.deepEqual(await notlar(), NOTLAR, "silinen kayıt geri yüklenince");
      // Not iki sayfadaki aynı kişide, görev yalnız kendi sayfasında (gorev-sayfasi-257).
      assert.deepEqual([await d.gecmis(adli, "2026/71"), await d.gecmis(adli2, "2026/71")], [["2026/71", "2026/71"], ["2026/71"]]);
    } finally { await kapat(); }
  });

  // Dar kontrol (01.01.2027). Hangi yanlış kod geçerdi?: ilk iki dolu hücreyi yazan → "Açık", telefon; kişi sütununu hep ikinci sıraya koyan → "Karşı Taraf"; kayıt başına sayfaları yeniden okuyan → sorgu sayısı.
  it("raporda kişinin adı: ikinci sütunu Durum olan tabloda, adı karta sonradan yazılan kayıtta, Dosya No'suz satırda; aylık liste iki sayfadayken kayıt başına sorgu açılmaz", async () => {
    try {
      const [H, TEL, ADET] = [["Dosya No", "Durum", "Müvekkil", "Telefon"], "05001112233", 120];
      const kisi = i => `Kişi ${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + Math.floor(i / 26))} Soyadı`;
      const liste = (durum, yaz = ad => ad) => [H, ...Array.from({ length: ADET }, (_, i) => [`2025/${i + 1}`, durum, yaz(kisi(i)), TEL])];
      const ekim = await yukle("Ekim Liste", [["E", liste("Açık")]]);
      await yukle("Aralık Liste", [["A", liste("Kapalı", ad => ad.toLocaleUpperCase("tr-TR"))]]);
      const dava = await yukle("Dava", [["D", [["Dosya No", "Müvekkil", "Karşı Taraf"], ["2024/1", "Nur Tan", "Deniz İnşaat Ltd. Şti."], ["2024/2", "Eren Tan", "Ada Yapı A.Ş."], ["2024/3", "Ziya Ok", "Kaya Gıda Ltd. Şti."]]]]);
      const nosuz = await yukle("No'suz", [["N", [["Kayıt Günü", "Durum", "Müvekkil"], ["10.10.2026", "Açık", "Can Ak"], ["11.10.2026", "Açık", "Ece Koç"]]]]);
      const sayfada = (yol, body) => must(yol, api.post(ek(`${W}/${yol}`, `hofPage=${encodeURIComponent(ekim)}`), body));
      await sayfada("records", { sourceName: "E", values: { __sheet: "E", "Dosya No": "2025/900", Telefon: TEL } });
      await sayfada("overrides", { caseKey: "2025/900", field: "Müvekkil", value: "Zeynep Ak" });
      for (let i = 0; i < ADET; i += 1) await notYaz(ekim, `2025/${i + 1}`, `eski ${i}`);
      side.db.prepare("UPDATE audit_events SET payload_json = json_remove(payload_json, '$.caseSource') WHERE entity_id IN (SELECT id FROM notes WHERE note LIKE 'eski %') AND type = 'case.note.created'").run();
      await notYaz(ekim, "2025/900", "sonradan");
      await notYaz(dava, "2024/1", "dava");
      await notYaz(nosuz, side.store.get("SELECT case_key AS k FROM dataset_rows WHERE dataset_key = ? ORDER BY position", nosuz).k, "no'suz");
      const [oku, sorgular] = [side.store.all, []];
      side.store.all = (sql, ...args) => { sorgular.push(sql); return oku.call(side.store, sql, ...args); };
      let rows;
      try { ({ rows } = await must("notlar", api.get(`${W}/report-center/notlar?preset=all`))); } finally { side.store.all = oku; }
      const ad = Object.fromEntries(rows.map(row => [row[2], row[1]]));
      assert.deepEqual([ad.sonradan, ad.dava, ad["no'suz"]], ["2025/900 · Zeynep Ak", "2024/1 · Nur Tan", "10.10.2026 · Can Ak"]);
      assert.deepEqual(rows.filter(row => row[2].startsWith("eski ")).map(row => row[1].toLocaleUpperCase("tr-TR")), Array.from({ length: ADET }, (_, i) => `2025/${i + 1} · ${kisi(i)}`.toLocaleUpperCase("tr-TR")));
      assert.ok(sorgular.length > 0 && sorgular.length < ADET, `kayıt başına sorgu: ${sorgular.length}`);
    } finally { await kapat(); }
  });

  it("raporda kişinin adı: ikinci sütunu banka, avukat ya da yalnız Adı olan tabloda da düzeltilmiş ad yazar (S-258-106)", async () => {
    try {
      const ADLAR = [["Ayşe", "Yılmz"], ["Mehmet", "Kara"], ["Zeynep", "Ak"], ["Ali", "Demir"], ["Fatma", "Çelik"]];
      // [tablo, başlıklar, satır, düzeltilen alan, yeni değer, ilk iki satırın raporda yazan kaydı]
      const TABLOLAR = [
        ["Banka", ["Dosya No", "Alacaklı", "Borçlu", "Tutar"], (a, i) => [`D/${i + 1}`, "Ziraat Bankası A.Ş.", a.join(" "), 100 + i], "Borçlu", "Ayşe Yılmaz", ["D/1 · Ayşe Yılmaz", "D/2 · Mehmet Kara"]],
        ["Ad Soyad", ["Dosya No", "Adı", "Soyadı", "Durum"], (a, i) => [`E/${i + 1}`, ...a, "Açık"], "Soyadı", "Yılmaz", ["E/1 · Ayşe Yılmaz", "E/2 · Mehmet Kara"]],
        ["Avukatlı", ["Dosya No", "Avukat", "Müvekkil"], (a, i) => [`F/${i + 1}`, i % 2 ? "Selim Er" : "Derya Us", a.join(" ")], "Müvekkil", "Ayşe Yılmaz", ["F/1 · Ayşe Yılmaz", "F/2 · Mehmet Kara"]],
        ["Ad Başta", ["Adı", "Durum", "Soyadı"], a => [a[0], "Açık", a[1]], "Soyadı", "Yılmaz", ["Ayşe Yılmaz", "Mehmet Kara"]],
      ];
      for (const [ad, basliklar, satir, alan, yeni] of TABLOLAR) {
        const sayfa = await yukle(ad, [[ad, [basliklar, ...ADLAR.map(satir)]]]);
        const [ilk, ikinci] = side.store.all("SELECT case_key AS k FROM dataset_rows WHERE dataset_key = ? ORDER BY position", sayfa).map(row => row.k);
        await must("düzelt", api.post(ek(`${W}/overrides`, `hofPage=${encodeURIComponent(sayfa)}`), { caseKey: ilk, field: alan, value: yeni }));
        await notYaz(sayfa, ilk, `${ad} 1`);
        await notYaz(sayfa, ikinci, `${ad} 2`);
      }
      const { rows } = await must("notlar", api.get(`${W}/report-center/notlar?preset=all`));
      const kayitlar = Object.fromEntries(rows.map(row => [row[2], row[1]]));
      for (const [ad, , , , , beklenen] of TABLOLAR) assert.deepEqual([kayitlar[`${ad} 1`], kayitlar[`${ad} 2`]], beklenen, ad);
    } finally { await kapat(); }
  });

  it("çok sekmeli ve tek satırlık sayfa: alacaklısı aynı banka olan iki borçlu ayrı kişidir; borçlu ile kefilin satır sırası değişse de kişi aynıdır", async () => {
    try {
      const H = ["Dosya No", "Alacaklı", "Borçlu", "Tutar"];
      const ADLAR = ["Ali Kaya", "Ayşe Demir", "Mehmet Çelik", "Fatma Şahin", "Hasan Yıldız", "Zeynep Arslan", "Murat Doğan", "Elif Kılıç"];
      const liste = (yil, adet, kay = 0) => [H, ...Array.from({ length: adet }, (_, i) => [`${yil}/${i + 1}`, "Ziraat Bankası", ADLAR[(i + kay) % 8], String(1000 + i * 37)])];
      const takip = await yukle("Takip", [["Liste", liste(2026, 12)]]);
      const ikiSekme = await yukle("İki Yıl", [["2025", liste(2025, 60)], ["2026", liste(2026, 12)]]);
      const baskasi = await yukle("Şube", [["2025", liste(2025, 60)], ["2026", liste(2026, 12, 5)]]);
      const tekSatir = await yukle("Yeni", [["Y", [H, ["2026/3", "Ziraat Bankası", "Zeynep Arslan", "900"]]]]);
      await notYaz(ikiSekme, "2026/3", "Mehmet Çelik'e");
      assert.deepEqual(await Promise.all([takip, ikiSekme, baskasi, tekSatir].map(page => d.gecmis(page, "2026/3"))), [["Mehmet Çelik'e"], ["Mehmet Çelik'e"], [], []]);
      const K = ["Dosya No", "Borçlu", "Sıfat"];
      const [once, sonra] = [await yukle("Kefilli", [["T", [K, ["2024/7", "Nur Tan", "Borçlu"], ["2024/7", "Eren Tan", "Kefil"], ["2024/8", "Ziya Ok", "Borçlu"]]]]), await yukle("Kefilli 2", [["T", [K, ["2024/7", "Eren Tan", "Kefil"], ["2024/7", "Nur Tan", "Borçlu"], ["2024/8", "Ziya Ok", "Borçlu"]]]])];
      await notYaz(once, "2024/7", "Nur'a");
      assert.deepEqual([await d.gecmis(once, "2024/7"), await d.gecmis(sonra, "2024/7")], [["Nur'a"], ["Nur'a"]]);
    } finally { await kapat(); }
  });

  it("tablosu olmayan sayfanın, programda eklenmiş kayıtları da ayrılır", async () => {
    try {
      const ekle = (page, no, borclu) => must("kayıt", api.post(ek(`${W}/records`, `hofPage=${encodeURIComponent(page)}`), { caseKey: no, values: { "Dosya No": no, "Alacaklı": "Ziraat Bankası", "Borçlu": borclu } }));
      const [bir, iki, uc] = [await yukle("Bir", [["B", [["Dosya No", "Alacaklı", "Borçlu"], ["2026/70", "Ziraat Bankası", "Ali Kaya"]]]]), await yukle("İki", [["B", [["Dosya No", "Alacaklı", "Borçlu"], ["2026/70", "Ziraat Bankası", "Ali Kaya"]]]]), await yukle("Üç", [["B", [["Dosya No", "Alacaklı", "Borçlu"], ["2026/70", "Ziraat Bankası", "Ali Kaya"]]]])];
      await ekle(bir, "2026/71", "Ayşe Demir");
      await ekle(iki, "2026/71", "Fatma Şahin");
      await ekle(uc, "2026/71", "Ayşe Demir");
      await notYaz(bir, "2026/71", "Ayşe'ye");
      assert.deepEqual(await Promise.all([bir, iki, uc].map(page => d.gecmis(page, "2026/71"))), [["Ayşe'ye"], [], ["Ayşe'ye"]]);
    } finally { await kapat(); }
  });

  it("numaranın sayfaları tabloyu taramadan bulunur (her kart açılışında okunur)", async () => {
    try {
      const okunan = [];
      const { ownCaseRows } = await import("../server/lib/case-page.mjs");
      const { store, dataset } = side.app.context;
      const { all } = store;
      await must("yeni kayıt", api.post(ek(`${W}/records`, `hofPage=${encodeURIComponent(rehber)}`), { caseKey: "2026/40", values: { "Dosya No": "2026/40", "Müvekkil": "Derya Dal" } }));
      store.all = (sql, ...args) => { okunan.push([sql, args]); return all(sql, ...args); };
      try {
        for (const key of [NO, "2026/40"]) ownCaseRows(store, dataset, { key, page: ilk })([{ id: nil.note }]);
      } finally { store.all = all; }
      assert.ok(okunan.some(([sql]) => sql.includes("FROM overrides")), "hücre düzeltmeleri de okundu");
      const adimlar = okunan.flatMap(([sql, args]) => side.db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...args).map(row => row.detail));
      assert.deepEqual(adimlar.filter(adim => /^SCAN (dataset_rows|records|overrides|r|d|a|deleted_records|audit_events)\b(?!.*INDEX)/.test(adim)), [], adimlar.join("\n"));
      assert.ok(adimlar.some(adim => /SEARCH r (?:EXISTS )?USING .*INDEX .*\(dataset_key=\? AND case_key=\?\)/.test(adim)), adimlar.join("\n"));
    } finally { await kapat(); }
  });

  it("bir sayfada numara değişince öbür kişinin satırları yerinde kalır; değişenin eski numaradaki satırları kaybolmaz ('belli değil') ve numara geri gelince yine kendisinindir", async () => {
    try {
      const yukle = no => tabloYukle(api, "Dosyalar", [[no, "Nil Er"], ["2026/40", "Lale Uz"]], "replace", `?hofPage=${encodeURIComponent(ilk)}`);
      await yukle("2026/77");
      assert.deepEqual([await d.gecmis(rehber), await d.gecmis(ilk, "2026/77")], [hepsi(MEHMET, soru(NIL), ESKI), []]);
      await yukle(NO);
      assert.deepEqual([await d.gecmis(ilk), await d.gecmis(rehber)], [hepsi(NIL, soru(ESKI)), hepsi(MEHMET, soru(ESKI))]);
    } finally { await kapat(); }
  });

  it("öbür sayfanın kaydı tablodan değil programda eklenmişse de ayrılır", async () => {
    try {
      const lale = "2026/40";
      await d.yaz(ilk, "Lale", "05321112233", { no: lale });
      assert.equal((await must("yeni kayıt", api.post(ek(`${W}/cases`, `hofPage=${encodeURIComponent(rehber)}`), { caseKey: lale, client: "Derya Dal" }))).caseKey, lale);
      await d.yaz(rehber, "Derya", "05321234567", { no: lale });
      assert.deepEqual([await d.gecmis(ilk, lale), await d.gecmis(rehber, lale)], [["05321112233", "Lale belgesi.txt", "Lale haczi", "Lale notu"], ["05321234567", "Derya belgesi.txt", "Derya haczi", "Derya notu"]]);
    } finally { await kapat(); }
  });
});

describe("ET-30: devredilmiş dosya", { concurrency: false }, () => {
  it("gerçek devirden sonra yeni yılda ve arşivde aynı ayrım; yeni yılda yazılan da ayrılır", { timeout: 300_000 }, async () => {
    const s = saat("2026-11-01");
    const side = await boot({ log: createLogger("silent"), now: s.now });
    try {
      const sirket = (await must("şirket", side.api.post("/api/companies", { name: "Devreden" }))).company.id;
      const { api } = sirketten(side, sirket);
      const d = defter(api);
      await tabloYukle(api, "Dosyalar", [[NO, "Nil Er"]]);
      const ilk = (await d.sayfalar())[0].key;
      const eski = await d.yaz(ilk, "Eski", "05321112233");
      const dosya = new DatabaseSync(liveOf(side, sirket));
      eskit(dosya, eski);
      dosya.close();
      await d.yaz(ilk, "Nil", "05001112233");
      await tabloYukle(api, "Rehber", [[NO, "Mehmet Başka"]], "session");
      const rehber = await d.sayfa("Rehber");
      await d.yaz(rehber, "Mehmet", "05321234567");
      s.gun("2027-01-05");
      await devret(side.api, sirket, "2026-12-31");
      for (const arsiv of ["", "2026"]) {
        const y = defter(sirketten(side, sirket, arsiv).api);
        assert.deepEqual([await y.gecmis(ilk), await y.gecmis(rehber)], [hepsi(NIL, soru(ESKI)), hepsi(MEHMET, soru(ESKI))], arsiv || "yeni yıl");
      }
      await d.yaz(rehber, "Yeni", "05321112233");
      assert.deepEqual([await d.gecmis(ilk), (await d.gecmis(rehber)).filter(satir => /Yeni/.test(satir))], [hepsi(NIL, soru(ESKI)), ["Yeni belgesi.txt", "Yeni haczi", "Yeni notu"]]);
    } finally {
      await side.server.close();
    }
  });
});

describe("ET-30: ekran", () => {
  it("işlem geçmişinde sahibi bilinmeyen satırın yanında 'kime ait olduğu belli değil' yazar, öbürlerinde yazmaz; belge gönderme penceresinin numarasında da", async () => {
    const oku = ad => readFileSync(new URL(`../client/assets/${ad}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
    const metin = oku("hof-workspace.js");
    const kes = (bas, son) => { const a = metin.indexOf(bas); const b = metin.indexOf(son, a); assert.ok(a >= 0 && b > a, bas); return metin.slice(a, b); };
    const satir = (id, text, unsure) => ({ id, type: "note", text, actorName: "Ofis", createdAt: "2026-10-01T09:00:00Z", ...(unsure ? { unsure } : {}) });
    const kutu = { dataset: {}, innerHTML: "" };
    const HOF = { can: () => true, modules: {}, formatDateTime: String, formatDate: String, formatMoney: String, selectedCase: () => ({ key: NO }), detailPanel: () => ({ appendChild() {} }), el: () => kutu, api: async () => ({ items: [satir("n1", "Nil notu"), satir("n2", "Eski notu", true)], paidTotal: 0 }) };
    await vm.runInNewContext(`(async () => { let activityKey = "", activityRequest = 0, activityExpanded = false;
${kes("  const ACTIVITY_ICONS = {", "  let activityItems = new Map();")}
let activityItems = new Map(); const ACTIVITY_SHOWN = 3;
${kes("  const HISTORY_PATH = {", "  async function deleteHistoryItem").replace(/\n {2}(?:async )?function [\s\S]*$/, "")}
${kes("  async function renderActivity() {", "\n  }\n")}\n  }
await renderActivity(); })()`, { HOF, esc: String, caseUrl: (key, son) => `${key}/${son}`, document: { getElementById: () => null }, encodeURIComponent });
    const satirlar = kutu.innerHTML.split("<li ").slice(1).map(html => html.replace(/^[^>]*>/, "").replace(/<[^>]+>/g, ""));
    assert.equal(satirlar.length, 2, kutu.innerHTML);
    assert.match(satirlar[0], /Nil notu/);
    assert.doesNotMatch(satirlar[0], /belli değil/);
    assert.match(satirlar[1], /Eski notuOfis · .* · kime ait olduğu belli değil/);
    const esle = /items\.filter\(item => item\.type === "phone"\)\.map\((item => .*?)\)\]\),\n/.exec(oku("hof-doc-share.js"))[1];
    const ad = vm.runInNewContext(`[{ phone: "1", label: "Cep" }, { phone: "2", label: "Cep", unsure: true }, { phone: "3", label: "" }].map(${esle}).map(item => item.ad)`);
    assert.deepEqual([...ad], ["Cep", "Cep · kime ait olduğu belli değil", ""]);
    // Belgenin alt yazısı (kart, yan yana görünüm, ön izleme aynı işlevden).
    const belge = oku("hof-documents.js");
    const alt = vm.runInNewContext(`${/ {2}const metaOf = .*\n/.exec(belge)[0]} [metaOf({ actorName: "Ofis" }), metaOf({ actorName: "Ofis", unsure: true }), metaOf({ unsure: true }, false)]`, { KIND_LABELS: {}, size: () => "1 KB", HOF: { formatDateTime: () => "1 Ekim" } });
    assert.deepEqual([...alt], ["Dosya · 1 KB · Ofis · 1 Ekim", "Dosya · 1 KB · Ofis · 1 Ekim · kime ait olduğu belli değil", "Dosya · 1 KB · 1 Ekim · kime ait olduğu belli değil"]);
    assert.equal(belge.match(/\bmetaOf\(item/g).length, 3);
    // Toplu indirme bağlantısı da pencerenin şirketini ve sayfasını taşır (HOF.apiUrl).
    assert.match(belge, /clickDownload\(HOF\.apiUrl\(`\$\{listUrl\(key\)\}\/archive/);
  });
});
