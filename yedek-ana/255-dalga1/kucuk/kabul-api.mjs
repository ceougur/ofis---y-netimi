// 2.5.5 kucuk — sunucu ve kural hücreleri: E1 (görev listeleri), E4 (kilit iletisi), E5 (numara), E7 (Depozito biçimi), E12 (şirket yetkisi). Beklenenler karardan ELLE (dökümü yanında).
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { KOK, defter, imp, must } from "./ortak.mjs";
const BUGUN_TUTMAZ = ["E1-1", "E1-2", "E1-3", "E4-1", "E4-2", "E5-1", "E5-2", "E5-3", "E5-4", "E5-5", "E7-1", "E7-2", "E12-2", "E12-3", "E12-4", "E12-5", "E12-6", "E12-7"];
const { hucre, bolum, bitir } = defter(BUGUN_TUTMAZ);
const { startTestServer, loginAdmin, createUser, ADMIN_PASSWORD } = await imp("test/helpers.mjs");

// ---------- E5: üç okuyucu (kartın düğmesi, 'Kime?' kutusu, sunucu) ----------
// '+49 (0) 1512 3456789': ülke kodundan hemen sonra parantez içinde TEK 0 yurt içi başlangıcıdır, uluslararası numarada çevrilmez → 49 + 15123456789 = 4915123456789 (13 hane).
const { kartNumaralari, kutuNumarasi, sunucuNumarasi } = await imp("test/fixtures/numara-okuyucular.mjs");
const uc = yazi => [kartNumaralari(yazi)[0] || "", kutuNumarasi(yazi), sunucuNumarasi(yazi)];
await hucre("E5-1", "+49 (0) 1512 3456789 (kart, kutu, sunucu)", Array(3).fill("4915123456789"), () => uc("+49 (0) 1512 3456789"));
await hucre("E5-2", "+44 (0)7500 123456", Array(3).fill("447500123456"), () => uc("+44 (0)7500 123456"));
await hucre("E5-3", "+90 (0) 500 111 22 33 (Türk numarası)", Array(3).fill("905001112233"), () => uc("+90 (0) 500 111 22 33"));
await hucre("E5-4", "0049 (0) 1512 3456789 (kutu, sunucu; kart 00'ı ülke kodu saymaz)", Array(2).fill("4915123456789"), () => uc("0049 (0) 1512 3456789").slice(1));
await hucre("E5-5", "+90 (0) 500 111 22 33 / +49 (0) 1512 3456789 (kart ikisini, sunucu ilkini)", ["905001112233,4915123456789", "905001112233"], () => [kartNumaralari("+90 (0) 500 111 22 33 / +49 (0) 1512 3456789").join(), sunucuNumarasi("+90 (0) 500 111 22 33 / +49 (0) 1512 3456789")]);
// DEĞİŞMEZ: 0 parantezde tek değilse ya da ülke kodu yoksa atlanmaz. İtalya'nın 0'ı numaranın parçasıdır: 39 + 0612345678.
for (const [no, yazi, beklenen] of [["E5-6", "+39 (06) 1234 5678", "390612345678"], ["E5-7", "+39 06 1234 5678", "390612345678"], ["E5-8", "0 (500) 111 22 33", "905001112233"], ["E5-9", "(0500) 111 22 33", "905001112233"], ["E5-10", "+1 (505) 123-4567", "15051234567"], ["E5-11", "+49 1512 3456789", "4915123456789"]])
  await hucre(no, `DEĞİŞMEZ ${yazi}`, Array(3).fill(beklenen), () => uc(yazi));

// ---------- E7: tablonun ve müşteriye giden görselin AYNI biçimi (derlenmiş paket ile kopyası) ----------
const govde = (metin, ad) => {
  const bas = metin.indexOf(`function ${ad}(`);
  let derin = 0;
  for (let i = metin.indexOf("{", metin.indexOf(")", bas)); i < metin.length; i += 1) {
    if (metin[i] === "{") derin += 1;
    else if (metin[i] === "}" && (derin -= 1) === 0) return metin.slice(bas, i + 1);
  }
  throw new Error(`${ad} bulunamadı`);
};
const paketAdi = readdirSync(path.join(KOK, "client/assets")).find(name => /^app-[0-9a-f]{10}\.js$/.test(name));
const oku = rel => readFileSync(path.join(KOK, rel), "utf8");
const bicimci = metin => {
  const id = /const hofIdHeader=.*?\.trim\(\)\);/.exec(metin)?.[0] || /hofIdHeader=n=>.*?\.trim\(\)\)/.exec(metin)[0].replace(/^/, "const ").concat(";");
  const parca = ["od", "T0", "sT", "oT", "cT", "hf", "hfCell"].map(ad => govde(metin, ad)).join("\n");
  return vm.runInNewContext(`(() => { ${id}\n${parca}\nreturn (ad, liste) => { const tur = cT(ad, liste); return [tur, hfCell(liste[0], tur)]; }; })()`);
};
const ikisi = (ad, liste) => [bicimci(oku(`client/assets/${paketAdi}`)), bicimci(oku("client/assets/hof-doc-share.js"))].map(f => f(ad, liste).join(" "));
await hucre("E7-1", "DEPOZİTO 25000 (tablo, görsel)", ["money 25.000,00", "money 25.000,00"], () => ikisi("DEPOZİTO", ["25000", "40000"]));
await hucre("E7-2", "Depozito 1250,5", ["money 1.250,50", "money 1.250,50"], () => ikisi("Depozito", ["1250,5"]));
await hucre("E7-3", "DEĞİŞMEZ FİYAT 4750000", ["money 4.750.000,00", "money 4.750.000,00"], () => ikisi("FİYAT", ["4750000"]));
await hucre("E7-4", "DEĞİŞMEZ SATIŞ ve ADET sayı kalır (başka ad para sayılmaz)", ["number", "number", "number", "number"], () => [...ikisi("SATIŞ", ["2500000"]), ...ikisi("ADET", ["12"])].map(s => s.split(" ")[0]));
await hucre("E7-5", "DEĞİŞMEZ DEPOZİTO TARİHİ tarih, DEPOZİTO NO metin", ["date", "date", "text", "text"], () => [...ikisi("DEPOZİTO TARİHİ", ["01.12.2026"]), ...ikisi("DEPOZİTO NO", ["17"])].map(s => s.split(" ")[0]));

// ---------- E1: görev listeleri ----------
await bolum("E1", async () => {
  const server = await startTestServer({ now: { time: "2026-10-08T10:00:00+03:00" } });
  try {
    const admin = await loginAdmin(server);
    const T = "/api/workspace/tasks";
    // Görev atayabilip herkesin görevini göremeyen kişi: Personel + kişiye özel tasks.create.
    const yetkiVer = async name => {
      const res = await admin.patch(`/api/admin/users/${kim(name)}`, { grants: { add: ["tasks.create"], remove: [] } });
      if (res.status !== 200) throw new Error(`yetki ${name}: ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
    };
        const derya = await createUser(server, admin, { username: "derya1", name: "Derya Ak" });
    const derya2 = await createUser(server, admin, { username: "derya2", name: "Derya Akın" });
    const users = await must("kullanıcılar", admin.get("/api/admin/users"));
    const kim = name => users.find(user => user.username === name).id;
    await yetkiVer("derya1");
    await yetkiVer("derya2");
    const ver = (client, title, assigneeId, priority = "normal") => must(title, client.post(T, { title, assigneeId, priority }));
    // Derya'nın verdiği 2 (yöneticiye 1, kendine 1), Derya'ya atanan 3 (yöneticiden 2, kendinden 1); öbür Derya'nın verdiği 1 (yöneticiye). Hepsi normal → acil 501'in arkasında.
    await ver(derya, "Derya'dan yöneticiye", kim("admin"));
    await ver(derya, "Derya'dan kendine", kim("derya1"));
    await ver(admin, "Yöneticiden Derya'ya 1", kim("derya1"));
    await ver(admin, "Yöneticiden Derya'ya 2", kim("derya1"));
    await ver(derya2, "Öbür Derya'dan yöneticiye", kim("admin"));
    const biten = await ver(derya, "Derya'nın bitirdiği", kim("derya1"));
    await must("bitir", derya.post(`${T}/${biten.id}/complete`));
    const kalabalik = [];
    for (let i = 0; i < 501; i += 1) kalabalik.push((await ver(admin, `Acil ${i}`, kim("admin"), "urgent")).id);
    const adlar = async (client, query) => (await must(query, client.get(`${T}?${query}`))).map(row => row.title).sort();
    await hucre("E1-1", "Verdiğim Görevler (given=1), 501 acil başkasının", ["Derya'dan kendine", "Derya'dan yöneticiye"], () => adlar(derya, "status=open&given=1"));
    await hucre("E1-2", "Açık Görevlerim (mine=1)", ["Derya'dan kendine", "Yöneticiden Derya'ya 1", "Yöneticiden Derya'ya 2"], () => adlar(derya, "status=open&mine=1"));
    await hucre("E1-5", "DEĞİŞMEZ yönetici 'Tüm Açık Görevler' en çok 500 satır, önce aciller", [500, "urgent"], async () => {
      const rows = await must("tümü", admin.get(`${T}?status=open`));
      return [rows.length, rows[499]?.priority];
    });
    await hucre("E1-6", "DEĞİŞMEZ süzgeçsiz liste başkasının görevini vermez (yetkisiz kişi)", [], async () => (await adlar(derya, "status=open")).filter(title => /^Acil|Öbür/.test(title)));
    for (const id of kalabalik) await must("kapat", admin.post(`${T}/${id}/complete`));
    await hucre("E1-3", "Tamamladıklarım, 501 acil tamamlanmış başkasının", ["Derya'nın bitirdiği"], () => adlar(derya, "status=completed"));
    // Kalabalık kalkınca (500'ün altı): yöneticiye given=1 yalnız kendi verdikleri (Derya'ya 2). Derya'nınkiler ve öbür Derya'nınki girmez. Bugün given okunmaz, 5 görev döner.
    await hucre("E1-4", "DEĞİŞMEZ mine=1 kalabalıksız da aynı", ["Derya'dan kendine", "Yöneticiden Derya'ya 1", "Yöneticiden Derya'ya 2"], () => adlar(derya, "status=open&mine=1"));
  } finally {
    await server.close();
  }
});

// ---------- E12: yetkili olduğu tek şirket silinen kullanıcı ----------
await bolum("E12", async () => {
  const server = await startTestServer({ now: { time: "2026-10-08T10:00:00+03:00" } });
  try {
    const admin = await loginAdmin(server);
    const W = "/api/workspace";
    const ILK = "sirket-001";
    await must("001 cari", admin.post(`${W}/accounts`, { name: "Birinci Şirketin Müşterisi", type: "customer" }));
    const iki = (await must("002", admin.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
    const kisi = {};
    for (const name of ["yalniz2", "ikisi", "kayitsiz"]) kisi[name] = await createUser(server, admin, { username: name, role: "avukat" });
    const users = await must("kullanıcılar", admin.get("/api/admin/users"));
    const kim = name => users.find(user => user.username === name).id;
    await must("yetki", admin.put(`/api/companies/access/${kim("yalniz2")}`, { companies: [iki] }));
    await must("yetki", admin.put(`/api/companies/access/${kim("ikisi")}`, { companies: [ILK, iki] }));
    await must("seç", kisi.ikisi.post("/api/companies/select", { id: iki }));
    const cari = async client => {
      const res = await client.get(`${W}/accounts?limit=50`);
      return [res.status, res.status === 200 ? (res.data.data.accounts || res.data.data.items || res.data.data.rows || []).map(row => row.name).filter(name => name !== "Sızan Cari").join() /* E12-5'in bugünkü sızıntısı öbür hücreleri boyamasın */ : res.data.code || "", res.status === 200 ? "" : res.data.error];
    };
    const YOK = [403, "company-none", "Yetkili olduğunuz şirket yok; yöneticinize başvurun."];
    await hucre("E12-1", "DEĞİŞMEZ silmeden önce kendi şirketi açılır (001'in carisi yok)", [200, "", ""], () => cari(kisi.yalniz2));
    await must("002 sil", admin.post(`/api/companies/${iki}`, {}).then(() => admin.raw("DELETE", `/api/companies/${iki}`, { headers: { "content-type": "application/json" }, body: JSON.stringify({ confirm: "002", password: ADMIN_PASSWORD }) })));
    await hucre("E12-2", "tek şirketi silinen: 001'in carileri gelmez", YOK, () => cari(kisi.yalniz2));
    await hucre("E12-3", "oturum özeti: şirket yok", [200, null, 0], async () => {
      const me = await kisi.yalniz2.get("/api/auth/me");
      return [me.status, me.data.data.company, me.data.data.companies.length];
    });
    await hucre("E12-4", "adrese 001 yazınca (hofCompany) ve 001'i seçince 403", [403, 403], async () => [(await kisi.yalniz2.get(`${W}/accounts?hofCompany=${ILK}`)).status, (await kisi.yalniz2.post("/api/companies/select", { id: ILK })).status]);
    await hucre("E12-5", "yazma isteği de 403; 001'de yeni cari oluşmaz", [403, 1], async () => {
      const res = await kisi.yalniz2.post(`${W}/accounts`, { name: "Sızan Cari", type: "customer" });
      return [res.status, server.app.store.get("SELECT COUNT(*) AS n FROM accounts").n];
    });
    await hucre("E12-6", "yetki tablosunda o kişinin hiçbir kutusu işaretli değil", [], async () => (await must("yetkiler", admin.get("/api/companies/access"))).users.find(user => user.username === "yalniz2").companies);
    const uc2 = (await must("yeni 002", admin.post("/api/companies", { name: "Sonraki Şirket", code: "002" }))).company.id;
    await hucre("E12-7", "aynı kodla açılan yeni şirkete kendiliğinden yetki doğmaz", [403, 403], async () => [(await cari(kisi.yalniz2))[0], (await kisi.yalniz2.get(`${W}/accounts?hofCompany=${uc2}`)).status]);
    // 'Bugün' de 001 görünür: üç kişi etkilenmez.
    for (const [no, ad, client] of [["E12-8", "iki şirketli kullanıcı 001'e döner", kisi.ikisi], ["E12-9", "yetki kaydı hiç olmayan kullanıcı 001'de", kisi.kayitsiz], ["E12-10", "yönetici", admin]]) await hucre(no, `DEĞİŞMEZ ${ad}`, [200, "Birinci Şirketin Müşterisi", ""], () => cari(client));
    await must("yetki ver", admin.put(`/api/companies/access/${kim("yalniz2")}`, { companies: [ILK] }));
    await hucre("E12-11", "yönetici 001'e yetki verince hemen açılır", [200, "Birinci Şirketin Müşterisi", ""], () => cari(kisi.yalniz2));
    await must("yetki boş", admin.put(`/api/companies/access/${kim("ikisi")}`, { companies: [] }));
    await hucre("E12-12", "DEĞİŞMEZ bütün kutuları kaldırılan kullanıcı 001'de (bugünkü kural; mobil-ozet-247)", [200, "Birinci Şirketin Müşterisi", ""], () => cari(kisi.ikisi));
  } finally {
    await server.close();
  }
});

// ---------- E4: düzeltme oturumunda kilitli güne kayıt ----------
await bolum("E4", async () => {
  const { K, NOW, at, boot, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
  const { bitir: bitirIs, oturum, read, yenileBaslat } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
  const { liveOf } = await imp("test/fixtures/devir-d4c1-ortak.mjs");
  const side = await boot({ now: NOW });
  try {
    const { api, server } = side;
    const company = (await must("002", api.post("/api/companies", { name: "Kilitli Şirket" }))).company.id;
    const id = (await must("cari", api.post(at("/api/workspace/accounts", company), { name: "Aralık Müşterisi", type: "customer" }))).id;
    const borc = (url, date) => api.post(url("/api/workspace/accounts/" + id + "/entries"), { kind: "debt", amount: "700", date, note: "Hizmet" });
    await must("borç", borc(u => at(u, company), "2026-12-10"));
    await must("kilit", api.put(at("/api/admin/period-lock", company), { lockedUntil: K }));
    const { job: devir } = await takas(api, { company });
    if (devir.state !== "done") throw new Error(`devir: ${JSON.stringify(devir.nedenler).slice(0, 300)}`);
    const job = await yenileBaslat(api, company);
    const o = u => oturum(u, company, job);
    const adimlar = async date => {
      const res = await borc(o, date);
      return [res.status, res.data.ileti?.neYapmali?.[1] || JSON.stringify(res.data).slice(0, 200)];
    };
    const dogru = ([status, adim]) => status === 409 && /Bitir'e basın/.test(adim) && /Bitir,? .*kilidi .*(alır|koyar)/i.test(adim) && !/yeniden \d\d\.\d\d\.\d{4} gününe alın ve/.test(adim);
    await hucre("E4-1", "kilit 31.12.2026'da, 20.12.2026 kaydı: 2. adım kilidi Bitir'in geri koyduğunu söyler", "Düzeltmeyi yapın ve Bitir'e basın; Bitir, kilidi … geri alır", () => adimlar("2026-12-20"), dogru);
    // Kullanıcı kilidi 25.12'ye çekti, sonra 20.12'ye kayıt denedi. Bitir kilidi 25.12'ye DEĞİL oturumdan önceki güne (31.12) koyar: '25.12.2026 gününe alır' YANLIŞ cümledir.
    await must("oturumda kilit 25.12", api.put(o("/api/admin/period-lock"), { lockedUntil: "2026-12-25" }));
    await hucre("E4-2", "kilit oturumda 25.12'ye çekilmişken: cümlede '25.12.2026 gününe' geçmez", "… Bitir, kilidi … geri alır (25.12.2026 yazmaz)", () => adimlar("2026-12-20"), g => dogru(g) && !g[1].includes("25.12.2026"));
    await must("oturumda kilit 19.12", api.put(o("/api/admin/period-lock"), { lockedUntil: "2026-12-19" }));
    await must("oturumda borç", borc(o, "2026-12-20"));
    const son = await bitirIs(api, job);
    // Kilit elle ileri alınmadan Bitir: 700 + 700 = 1.400; kilit 31.12.2026.
    await hucre("E4-3", "DEĞİŞMEZ kilidi geri koymadan Bitir: kilit 31.12.2026, bakiye 1.400", ["done", K, 1400], async () => [son.state, read(liveOf({ server }, company), "SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")[0]?.value, (cari => cari.balance ?? cari.account?.balance ?? cari.totals?.balance)(await must("cari", api.get(at(`/api/workspace/accounts/${id}`, company))))]);
    await must("001 kilit", api.put("/api/admin/period-lock", { lockedUntil: "2027-01-02" }));
    const bir = (await must("001 cari", api.post("/api/workspace/accounts", { name: "Birinci", type: "customer" }))).id;
    await hucre("E4-4", "DEĞİŞMEZ oturum dışında kilitli gün: yönetici kilidi yeniden 02.01.2027 gününe almalı", "… değişiklikten sonra kilidi yeniden 02.01.2027 gününe almalı", async () => (await api.post(`/api/workspace/accounts/${bir}/entries`, { kind: "debt", amount: "10", date: "2027-01-01" })).data.ileti?.neYapmali?.[1], g => /değişiklikten sonra kilidi yeniden 02\.01\.2027 gününe almalı/.test(g));
  } finally {
    await side.server.close();
  }
});
process.exit(bitir());
