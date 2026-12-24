K='/root/destek-ortam/ana-yk/kucuk-e-255/'
def isle(p,ciftler):
    s=open(K+p,encoding='utf-8').read()
    for a,b in ciftler:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(K+p,'w',encoding='utf-8').write(s)
isle('client/assets/hof-boot.js',[
('''  async function pushNotes(previousJson, nextJson) {''','''  // Merkeze gidemeyen notlar (bağlantı kesik). Notu Kaydet, kutu son basıştan beri değişmediyse göndermez (derlenmiş paket, dt); ama o basış merkeze ulaşmadıysa aynı yazı yeniden gönderilir.
  const unsentNotes = new Set();
  /** Kayıt no'nun notu merkeze gidemedi mi; gidemediyse tarayıcıdaki değeri de çıkar (aynı yazı yeniden yazılınca pushNotes onu değişmiş görsün). */
  HOF.noteUnsent = key => {
    if (!unsentNotes.has(String(key))) return false;
    const local = parseNotes(localGet(NOTES_KEY));
    delete local[key];
    localSet(NOTES_KEY, JSON.stringify(local));
    return true;
  };
  async function pushNotes(previousJson, nextJson) {'''),
('''        await HOF.api(`/api/workspace/case-notes/${encodeURIComponent(key)}`, { method: "PUT", body: { note: String(after[key] ?? "") } });
      } catch (error) {
''','''        await HOF.api(`/api/workspace/case-notes/${encodeURIComponent(key)}`, { method: "PUT", body: { note: String(after[key] ?? "") } });
        unsentNotes.delete(key);
      } catch (error) {
        unsentNotes.add(key);
'''),
])
isle('client/assets/app-b419c601a3.js',[
('if(B===hofB0.current)return ja.info("Not değişmedi"','if(B===hofB0.current&&!window.HOF?.noteUnsent?.(Z.id))return ja.info("Not değişmedi"'),
])
isle('client/assets/hof-workspace.js',[
('''  // F4: görev hangi sayfada verildiğini saklamaz; aynı Dosya No başka sayfada başka kişinin olabilir. Dosya No'lu görevde düğme yalnız tek çalışma sayfası varken çizilir.
''','''  // F4: görev hangi sayfada, hangi sekmede verildiğini saklamaz; aynı Dosya No başka yerde başka kişinin olabilir. Dosya No'lu görevde düğme yalnız tek çalışma sayfası varken ve o sayfada
  // numara tek satırdaysa çizilir (recordsByKey).
'''),
('''  // Tek çalışma sayfası mı? Liste henüz okunmadıysa''','''  /** Anahtar → açık tablodaki satırı; anahtar birden çok satırdaysa (çok sekmeli Excel) null. */
  const recordsByKey = rows => {
    const out = new Map();
    for (const row of rows) out.set(row.__hofKey, out.has(row.__hofKey) ? null : row);
    return out;
  };
  // Tek çalışma sayfası mı? Liste henüz okunmadıysa'''),
('''        const records = new Map((HOF.data?.rows || []).map(row => [row.__hofKey, row]));''','''        const records = recordsByKey(HOF.data?.rows || []);'''),
])
isle('test/e2e/senaryo-kucuk-255.mjs',[
('''  const veliKart = await kart(veliKey);
  ok(/Veli Dosyasız/.test(veliKart), `F4-3 açılan kart: ${veliKart.slice(0, 60)}`);
  await p.context().close();
  await s.app.close();
});''','''  const veliKart = await kart(veliKey);
  ok(/Veli Dosyasız/.test(veliKart), `F4-3 açılan kart: ${veliKart.slice(0, 60)}`);
  await p.context().close();
  await s.app.close();
});
await step("F4 tek sayfa, çok sekmeli Excel: iki sekmede geçen Dosya No'da Kayda Git yok, tek sekmedekinde var", async () => {
  const s = await sunucu("f4s");
  const sheets = [
    { name: "Dosyalar", matrix: [["Dosya No", "Müvekkil", "Durum"], ["2026/12", "Nil Er", "Açık"], ["2026/40", "Lale Uz", "Açık"]] },
    { name: "Arşiv", matrix: [["Dosya No", "Müvekkil", "Durum"], ["2026/12", "Mehmet Başka", "Kapalı"], ["2026/41", "Can Ak", "Kapalı"]] },
  ];
  const staged = await must("çok sekmeli", s.api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "cok.xlsx", sheets }));
  await must("onay", s.api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace", confirm: true }));
  const admin = await must("ben", s.api.get("/api/auth/me"));
  for (const caseKey of ["2026/12", "2026/40", "2026/41"]) await must(caseKey, s.api.post("/api/workspace/tasks", { title: `Görev ${caseKey}`, caseKey, assigneeId: admin.id, priority: "normal" }));
  const p = await giris(s, "admin", PASS);
  await p.waitForFunction(() => window.HOF?.data?.rows?.filter(row => row.__hofKey === "2026/12").length === 2 && window.HOF.plans?.recordLabel, null, { timeout: 30000 });
  await p.evaluate(() => { window.HOF.workspace.openTasks("mine"); });
  await p.waitForSelector(`${TOP} [data-list] article`);
  const dugmeler = await p.$$eval(`${TOP} [data-list] article`, nodes => Object.fromEntries(nodes.map(node => [node.querySelector("b").textContent.trim(), Boolean(node.querySelector("[data-go]"))])));
  ok(JSON.stringify([dugmeler["Görev 2026/12"], dugmeler["Görev 2026/40"], dugmeler["Görev 2026/41"]]) === "[false,true,true]", `F4-5 ${JSON.stringify(dugmeler)}`);
  await shot(p, "f4-iki-sekme");
  await p.click(`${TOP} [data-go="2026/41"]`);
  await p.waitForSelector("table tr.selected", { timeout: 8000 });
  ok(/Can Ak/.test(await text(p, "table tr.selected")), "F4-5 tek sekmedeki kayıt açılır");
  await p.context().close();
  await s.app.close();
});'''),
('''  await b.fill(KUTU, "Not C");
  await kaydet(b);
  ok(not() === "Not C", `F5-2 öbürü yazınca: ${not()}`);
''','''  await b.fill(KUTU, "Not C");
  await kaydet(b);
  ok(not() === "Not C", `F5-2 öbürü yazınca: ${not()}`);

  // F5-3: bağlantı kesikken kaydedilemeyen not, bağlantı gelince aynı kutuda yeniden basınca yazılır. (1) arada eşitleme dönmez, (2) döner ve tarayıcıya merkezdeki eski notu geri yazar.
  const NOTLAR = /\\/api\\/workspace\\/case-notes/;
  const surum = () => s.app.store.get("SELECT version AS n FROM case_notes").n;
  for (const [metin, esitle] of [["Müvekkil 5.000 TL ödeyecek", false], ["Müvekkil 6.000 TL ödeyecek", true]]) {
    const onceki = not();
    await b.route(NOTLAR, route => route.abort());
    await b.fill(KUTU, metin);
    const hata = await kaydet(b);
    ok(not() === onceki && /merkezi sunucuya kaydedilemedi/.test(hata), `F5-3 ön koşul: bağlantı kesik, not yazılmadı (${not()})`);
    await b.unroute(NOTLAR);
    // Eşitleme merkezdeki eski notu tarayıcıya geri yazar (setItem'ı izleyen köprüye değmeden).
    if (esitle) await b.evaluate(([key, eski]) => { const map = JSON.parse(localStorage.getItem("hukuk-ofisi-notlar") || "{}"); map[key] = eski; localStorage["hukuk-ofisi-notlar"] = JSON.stringify(map); }, ["2026/21", onceki]);
    ok((await b.inputValue(KUTU)) === metin, "F5-3 yazılan kutuda durur");
    await kaydet(b);
    ok(not() === metin, `F5-3 ${esitle ? "eşitlemeden sonra " : ""}yeniden basınca yazıldı: ${not()}`);
    const n = surum();
    const son = await kaydet(b);
    ok(/Not değişmedi/.test(son) && surum() === n, `F5-3 yazıldıktan sonra bir daha basmak kayıt doğurmaz: ${son.slice(0, 80)}`);
  }
'''),
])
