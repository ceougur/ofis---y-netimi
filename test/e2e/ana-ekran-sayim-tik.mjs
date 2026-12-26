// ANA EKRAN SAYIMI — tıklamalar: ana ekrandaki her denetim tıklanır; gönderdiği istekler (yöntem + adres → yanıt kodu), açtığı pencere / menü / sayfa / dosya ve yazdığı kişisel ayar yazılır.
// Tıklayınca açılan menünün satırları ve üstüne gelince çıkan düğmeler ikinci turda tek tek tıklanır. Veri yazan istek sunucuya gitmez ("tutuldu").
const ORNEK_SINIR = 2; // aynı sınıftan, kendi kimliği olmayan çok sayıda denetimden (kart kalemi, ödeme hapı) ilk ikisi
const TIKLANMAZ = "[data-action=logout]"; // oturumu kapatır
const IC_SINIR = 60; // tıklayınca bundan çok denetim çıkıyorsa menü değil yeni ekrandır (sekme, sayfa)

export async function tikSay(s, { hazirla, yalniz, kalem }, yardim) {
  const { say, imza, isaretle, kapatHepsi, acilanlar, istekOzeti, bekle, anahtarOf, parca: [parcaNo, parcaSay], ayrinti } = yardim;
  const cek = () => s.mouse.move(2, 2).then(() => bekle(120)).catch(() => {}); // üstüne gelince çıkanlar "ekran değişti" sayılmasın
  const adlar = () => s.evaluate(([sec, yal]) => window.__sayim.denetimler(document.body).filter(d => d.n.closest(sec) || (yal && !d.n.closest(yal))).map(d => `${d.kimlik}|${d.ad}|${d.erisim}|${d.kez}`), [TIKLANMAZ, yalniz]);
  const oku = () => s.evaluate(() => {
    const ust = window.__sayim.ustPencere();
    const kutu = window.__sayimKutu;
    const p = kutu && ust && (ust === kutu || (ust.id && ust.id === kutu.id)) ? null : ust; // içinde tıklanan açılır kutu yeni pencere sayılmaz
    return {
      pencere: p ? window.__sayim.pencere(p) : null,
      bildirim: [...document.querySelectorAll(".hof-toast:not([data-sayim-eski]),[data-sonner-toast]:not([data-sayim-eski])")].map(n => window.__sayim.duz(n.innerText)).filter(Boolean),
      acik: window.__sayim.denetimler(document.body).filter(d => d.gorunur === "açık" && d.etkin).map(({ n, ...x }) => x),
      yer: [location.pathname + location.search, window.HOF?.activeTab?.() || "", document.querySelector(".detail-panel")?.dataset.hofKey || "", document.querySelector(".hof-page.is-current b")?.textContent || "", document.querySelector(".dynamic-table tbody tr")?.dataset.hofKey || ""].map(window.__sayim.duz),
      ayar: Object.fromEntries(Object.entries({ ...localStorage }).sort()),
    };
  }).catch(() => ({ pencere: null, bildirim: [], acik: [], yer: [], ayar: {} }));
  await cek();
  let temel = await imza(s);
  let temelAyar = JSON.stringify((await oku()).ayar);
  const ayniMi = async () => (await imza(s).catch(() => "")) === temel && JSON.stringify((await oku()).ayar) === temelAyar;
  const kayitlar = [];

  const yenile = async () => {
    await s.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }).catch(() => {});
    await s.tazele();
    if (hazirla) { await hazirla(s); await s.dur(); await bekle(500); }
    await cek();
    // Yeni açılmış sayfa başlangıç sayılır (açılışın kendi yazdığı tarayıcı ayarları her seferinde yeniden yükletmesin).
    temel = await imza(s);
    temelAyar = JSON.stringify((await oku()).ayar);
  };
  /** x tıklanır ve ölçülür; ac: denetimi görünür yapan hazırlık (menüyü açmak, üstüne gelmek). Dönüş: tıklayınca çıkan yeni denetimler. */
  async function olc(x, { ac = null, ust = "" } = {}) {
    const kayit = { kimlik: ust ? `${ust} › ${x.kimlik}` : x.kimlik, ad: x.ad, erisim: x.erisim, kez: x.kez };
    s.iz.tut = true;
    if (!yalniz) await s.bosalt();
    if (ac) { await ac(); await s.dur(120, 4000); await bekle(120); }
    await s.evaluate(() => { window.__sayimKutu = window.__sayim.ustPencere() || undefined; });
    const basla = Date.now();
    let yenilendi = false;
    let cikan = [];
    let menu = false; // açtığı menünün / kutunun içi de tıklanır
    const yer = await isaretle(s, x);
    if (!yer) kayitlar.push({ ...kayit, sonuc: ["denetim bulunamadı"], istekler: [] });
    else {
      await s.evaluate(() => document.querySelectorAll(".hof-toast,[data-sonner-toast]").forEach(n => n.setAttribute("data-sayim-eski", "1")));
      s.iz.istekler.length = 0; s.iz.hatalar.length = 0; s.iz.acilan.length = 0;
      const once = await oku();
      const acar = await yer.getAttribute("aria-haspopup").catch(() => null);
      const onceImza = await imza(s);
      // "Tabloya / Menüye Atla" yalnız klavye odağında görünür.
      const atla = /^\[skip=/.test(x.kimlik);
      const hata = await (atla ? yer.focus().then(() => s.keyboard.press("Enter")) : yer.click({ timeout: 2500 })).then(() => null, e => (/intercepts pointer events/.test(e.message) ? "başka öğe üstünü örtüyor" : "tıklanamadı"));
      await bekle(120);
      await s.dur(400, 6000);
      await s.clock.runFor(700).catch(() => {});
      await s.dur(400, 6000);
      const sonra = await oku();
      const { pencere } = sonra;
      const sonuc = [hata && `HATA ${hata}`, pencere && `pencere: ${pencere.baslik}`, pencere?.ust && `üst yazı: ${pencere.ust}`, ...sonra.bildirim.map(b => `bildirim: ${b}`), ...(await acilanlar(s)), ...s.iz.hatalar].filter(Boolean);
      if (atla) sonuc.push(`odak: ${await s.evaluate(() => document.activeElement?.tagName.toLowerCase()).catch(() => "")}`);
      for (const k of new Set([...Object.keys(once.ayar), ...Object.keys(sonra.ayar)])) if (sonra.yer[0] === once.yer[0] && once.ayar[k] !== sonra.ayar[k]) sonuc.push(`kişisel ayar: ${k}`);
      const eskiler = new Set(once.acik.map(anahtarOf));
      menu = Boolean(acar && acar !== "false");
      if (pencere && menu && (await yer.getAttribute("aria-expanded").catch(() => null)) === "true") cikan = sonra.acik.filter(d => !eskiler.has(anahtarOf(d)));
      if (!pencere) {
        await cek();
        if ((await imza(s).catch(() => "")) !== onceImza) {
          cikan = sonra.acik.filter(d => !eskiler.has(anahtarOf(d)));
          const ad = [...new Set(cikan.map(d => d.ad || d.erisim).filter(Boolean))].sort((a, b) => a.localeCompare(b, "tr"));
          sonuc.push(`ekran: ${sonra.yer.join(" · ")}`, ...(ad.length ? [`çıkan: ${ad.join(", ")}`] : []));
          if (sonra.yer.join() !== once.yer.join() || cikan.length > IC_SINIR) cikan = [];
        }
      }
      kayitlar.push({ ...kayit, sonuc: sonuc.length ? sonuc : ["görünür değişiklik yok"], istekler: istekOzeti(s.iz.istekler, x.kimlik) });
    }
    await s.evaluate(() => { window.__sayimKutu = undefined; }).catch(() => {});
    await kapatHepsi(s).catch(() => {});
    await cek();
    if (!(await ayniMi())) { await s.keyboard.press("Escape").catch(() => {}); await cek(); }
    if (!(await ayniMi())) {
      yenilendi = true;
      await yenile();
    }
    if (ayrinti) { const k = kayitlar.at(-1); console.log(`    ${k.kimlik} “${k.ad || k.erisim}”: ${k.sonuc.join("; ")} | ${k.istekler.length} istek | ${Date.now() - basla} ms${yenilendi ? " (sayfa yenilendi)" : ""}`); }
    return { cikan, menu };
  }
  const ACILIR_DERINLIK = 3; // sayfa kutusu › + Sayfa › Excel'den Aktar
  async function gez(x, ust = "", yol = []) {
    const ac = yol.length ? async () => { for (const u of yol) { await (await isaretle(s, u))?.click({ timeout: 2500 }).catch(() => {}); await bekle(150); } } : null;
    const { cikan, menu } = await olc(x, { ust, ac });
    if (yol.length && (!menu || yol.length + 1 > ACILIR_DERINLIK - 1)) return;
    const icteki = cikan.filter(d => !/^input|^textarea|^select|^th/.test(d.tur) && !/action=logout/.test(d.kimlik));
    for (const y of icteki) await gez(y, ust ? `${ust} › ${x.kimlik}` : x.kimlik, [...yol, x]);
    if (!yol.length && menu && icteki.length && !yalniz) await yenile(); // menüden açılan pencerelerin hatırladığı sekme sonraki tıklamayı etkilemesin
  }

  const haric = new Set(await adlar());
  const sayac = new Map();
  let adaylar = (await say(s)).denetimler.filter(x => x.gorunur !== "kapalı" && x.etkin && (!/^input|^textarea|^select|^th/.test(x.tur) || x.tur === "input:checkbox") && !haric.has(anahtarOf(x)) && !/hof-float/.test(x.kimlik));
  adaylar = adaylar.filter(x => { const k = x.satirda ? x.kimlik.replace(/=[^ \]]+/g, "") : x.kimlik; const n = (sayac.get(k) || 0) + 1; sayac.set(k, n); return n <= ORNEK_SINIR; });
  if (kalem) adaylar = adaylar.filter(x => new RegExp(kalem, "u").test(x.kimlik));
  adaylar = adaylar.filter((_, i) => i % parcaSay === parcaNo - 1);
  for (const x of adaylar) await gez(x);
  // Üstüne gelince çıkanlar (değeri düzenle, kaydı sil, kolon ekle / sırala / sil) ve satıra tıklama: yalnız ilk parçada.
  if (parcaNo === 1 && !yalniz && !kalem) {
    for (const [ad, secici, dugmeler] of [["hücre", ".dynamic-table tbody tr td:nth-child(2)", ".hof-float"], ["kolon başlığı", ".dynamic-table thead th:nth-child(3)", "[data-colop]"]]) {
      const yer = s.locator(secici).filter({ visible: true }).first();
      if (!(await yer.count())) continue;
      const ac = () => yer.hover({ timeout: 2000 }).then(() => bekle(350)).catch(() => {});
      await ac();
      const cikan = await s.evaluate(sec => window.__sayim.denetimler(document.body).filter(d => d.gorunur === "açık" && d.n.matches(sec)).map(({ n, ...x }) => x), dugmeler);
      await cek();
      for (const y of cikan) await olc(y, { ust: ad, ac });
    }
    const satir = s.locator(".dynamic-table tbody tr").filter({ visible: true }).nth(1);
    if (await satir.count()) {
      if (!yalniz) await s.bosalt();
      s.iz.istekler.length = 0; s.iz.hatalar.length = 0;
      await satir.locator("td").nth(1).click({ timeout: 2500 }).catch(() => {});
      await s.dur(200, 6000);
      await s.clock.runFor(700).catch(() => {});
      await s.dur(300, 6000);
      const { yer } = await oku();
      kayitlar.push({ kimlik: "tablo satırı", ad: "ikinci satır", erisim: "", kez: 1, sonuc: [`ekran: ${yer.join(" · ")}`, ...s.iz.hatalar], istekler: istekOzeti(s.iz.istekler) });
    }
  }
  return { tiklamalar: kayitlar };
}
