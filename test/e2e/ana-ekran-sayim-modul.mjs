// ANA EKRAN SAYIMI — modüller: menünün her kalemi, Ayarlar, kutular, yeni menüleri ve kullanıcı menüsü açılır; açılan pencerenin bütün sekmeleri / raporları tek tek gezilir.
const IC_GEZINTI = "[role=tab],.hof-rep-chip,.hof-rep-tab,.hof-rc-item,[data-report],[data-view],[data-integ-tab],[data-staff-tab]";
const DERINLIK = 3;
/** İlk ekrandaki düğmeleri ve ilk satırı da tıklanan modüller (açılan alt pencereler; yazma istekleri tutulur). */
const DUGMELI = new Set(["tasks", "accounts", "cash", "stock", "invoices", "cheques", "plans", "bank", "reports", "liens"]);
const EN_COK = 120; // bir modülde gezilen iç ekran (sonsuz döngüye karşı; aşılırsa hata yazılır)

/** Giriş noktaları: ad → açma işlevi (false: bu yetkide yok). */
function girisler(s, kalem, { bekle }) {
  const tikla = async secici => {
    const yer = s.locator(secici).filter({ visible: true }).first();
    if (!(await yer.count())) return false;
    await yer.click({ timeout: 4000 });
    return true;
  };
  /** Denetim kapalı bir menüdeyse (yeni düzende kullanıcı menüsü, sayfa seçici) içinde durduğu kabı açan düğme bulunup tıklanır. */
  const menuyle = async secici => {
    if (await tikla(secici)) return true;
    if (!(await s.locator(secici).count())) return false;
    const acicilar = s.locator("[aria-haspopup=menu],[aria-haspopup=true],[aria-expanded=false],[role=tab][aria-selected=false]:not(.hof-page-pick):not(.category-tab)").filter({ visible: true });
    for (let i = 0; i < Math.min(12, await acicilar.count()); i += 1) {
      await acicilar.nth(i).click({ timeout: 1500 }).catch(() => {});
      await bekle(150);
      if (await tikla(secici)) return true;
      await s.keyboard.press("Escape");
    }
    return false;
  };
  if (kalem === "ayarlar") return { ayarlar: () => menuyle("#hof-side-settings") };
  if (kalem === "kutular") return Object.fromEntries([...["cash", "bank", "stock", "receivable", "payable"].map(k => [`kutu ${k}`, () => tikla(`[data-pulse-go=${k}]`)]), ["Rapor Al", () => menuyle("[data-pulse=report]")], ["özet para", () => tikla("[data-kpi=money]")], ["özet teslim", () => tikla("[data-kpi=deadline]")]]);
  if (kalem === "yeni") return { "Yeni Kayıt": () => menuyle("#hof-toolbar-new"), "Dışa Aktar": () => menuyle("#hof-toolbar-export"), "Veri Sağlığı": () => menuyle("#hof-toolbar-health"), Bildirimler: () => tikla(".topbar .icon-button[aria-label^=Bildirimler],[aria-label^=Bildirimler]"), ...Object.fromEntries(["excel", "sheets", "blank"].map(k => [`+ Sayfa ${k}`, async () => (await menuyle("[data-add]")) && (await bekle(200), tikla(`[data-add-source=${k}]`))])), "+ Yeni Şirket": () => menuyle("#hof-company [data-new]"), "Şirketleri Yönet": () => menuyle("#hof-company [data-manage]") };
  if (kalem === "kullanici") return Object.fromEntries(["profile", "password", "gettingStarted"].map(k => [k, () => menuyle(`[data-action=${k}]`)]));
  return { [kalem]: () => menuyle(`.hof-side-item[data-action=${kalem}],[data-action=${kalem}]`) };
}

export async function modulSay(s, kalemler, yardim) {
  const { bekle, kapatHepsi, istekOzeti, acilanlar, taban } = yardim;
  const ekranlar = [];
  let oncekiAdlar = new Set();
  const acikAdlar = () => s.evaluate(() => window.__sayim.denetimler(document.body).filter(d => d.gorunur === "açık").map(d => d.ad || d.erisim).filter(Boolean)).catch(() => []);
  const temizle = async () => { await s.bosalt(4000); s.iz.istekler.length = 0; s.iz.hatalar.length = 0; s.iz.acilan.length = 0; s.iz.tut = true; };
  const dur = async () => {
    await bekle(120);
    await s.dur(280, 12000);
    await s.waitForFunction(() => { const p = window.__sayim?.ustPencere() || document.querySelector(".adm-panel:not([hidden])"); return !p || !/(hazırlanıyor|yükleniyor|okunuyor)…?$/i.test(p.innerText.trim()); }, null, { timeout: 6000 }).catch(() => {});
    await bekle(120);
  };
  const oku = yonetim => s.evaluate(y => window.__sayim.pencere(y ? document.querySelector(".adm-panel:not([hidden])") : window.__sayim.ustPencere()), yonetim);
  /** Pencerenin içindeki gezinti düğmeleri: kimlik + ad (yinelenen "×2" ile). */
  const gezinti = yonetim => s.evaluate(([y, sec]) => {
    const kok = y ? document.querySelector(".adm-panel:not([hidden])") : window.__sayim.ustPencere();
    if (!kok) return [];
    const say = new Map();
    return [...kok.querySelectorAll(sec)].filter(n => window.__sayim.gorunur(n) && n.matches("button,a,[role=tab]") && !n.closest("tbody") && !n.disabled).map(n => {
      const ad = `${window.__sayim.kimlik(n)} ${window.__sayim.duz(n.textContent)}`;
      const kez = (say.get(ad) || 0) + 1;
      say.set(ad, kez);
      return { ad: kez > 1 ? `${ad} (${kez})` : ad, secili: n.getAttribute("aria-selected") === "true" || n.getAttribute("aria-current") === "true" || n.classList.contains("is-on") };
    });
  }, [yonetim, IC_GEZINTI]);
  const icTikla = (yonetim, ad) => s.evaluate(([y, sec, hedef]) => {
    const kok = y ? document.querySelector(".adm-panel:not([hidden])") : window.__sayim.ustPencere();
    const say = new Map();
    for (const n of kok?.querySelectorAll(sec) || []) {
      if (!window.__sayim.gorunur(n) || !n.matches("button,a,[role=tab]") || n.closest("tbody") || n.disabled) continue;
      const a = `${window.__sayim.kimlik(n)} ${window.__sayim.duz(n.textContent)}`;
      const kez = (say.get(a) || 0) + 1;
      say.set(a, kez);
      if ((kez > 1 ? `${a} (${kez})` : a) === hedef) { n.click(); return true; }
    }
    return false;
  }, [yonetim, IC_GEZINTI, ad]);
  const kaydet = async (yol, yonetim) => {
    const p = await oku(yonetim);
    const ac = await acilanlar(s);
    if (!p) {
      // Pencere açmayan düğme: açtığı sayfa ya da menünün satırları.
      const yer = await s.evaluate(() => location.pathname).catch(() => "?");
      if (yer !== "/") ac.push(`sayfa: ${yer}`);
      else { const cikan = (await acikAdlar()).filter(a => !oncekiAdlar.has(a)); if (cikan.length) ac.push(`çıkan: ${[...new Set(cikan)].sort((a, b) => a.localeCompare(b, "tr")).join(", ")}`); }
    }
    const { yazi, ...kisa } = p || { baslik: "", dugmeler: [], alanlar: [], satirda: [], kolonlar: [], satir: 0, bos: [], bekliyor: 0, yazi: [] };
    ekranlar.push({ yol, acildi: Boolean(p) || ac.length > 0, dolu: Boolean(p && (kisa.satir > 0 || yazi.join(" ").length > (kisa.bos.length ? 400 : 80))), ...kisa, yazi, acilan: ac, istekler: istekOzeti(s.iz.istekler, yol.join(" ")), hatalar: [...new Set(s.iz.hatalar)] });
  };
  const pencereImzasi = () => s.evaluate(() => { const p = window.__sayim.ustPencere(); return [window.__sayim.pencereler().length, p ? window.__sayim.pencere(p).yazi.join(" ") : ""].join("|"); }).catch(() => "yok");
  /** Modülün ilk ekranındaki her düğme ve listenin ilk satırı tıklanır; açılan pencere ve onun sekmeleri yazılır. */
  async function dugmeler(ad, yoluAc) {
    if (!(await yoluAc([], false))) return;
    const temel = await pencereImzasi();
    const liste = await s.evaluate(sec => {
      const kok = window.__sayim.ustPencere();
      return window.__sayim.denetimler(kok).filter(d => d.gorunur === "açık" && d.etkin && !d.satirda && !/^(input|select|textarea|th|summary)/.test(d.tur) && !d.n.matches(`${sec},.hof-modal-close,[data-close]`)).map(d => `${d.kimlik}|${d.ad}|${d.erisim}|${d.kez}`);
    }, IC_GEZINTI);
    for (const hedef of ["satır", ...liste]) {
      if ((await pencereImzasi()) !== temel && !(await yoluAc([], false))) break;
      await temizle();
      const oldu = await s.evaluate(h => {
        const kok = window.__sayim.ustPencere();
        const n = h === "satır" ? [...(kok?.querySelectorAll("tbody tr") || [])].filter(x => window.__sayim.gorunur(x) && x.tabIndex === 0)[0]?.cells[1] : window.__sayim.denetimler(kok || document.body).find(d => `${d.kimlik}|${d.ad}|${d.erisim}|${d.kez}` === h)?.n;
        n?.click();
        return Boolean(n);
      }, hedef);
      if (!oldu) continue;
      await dur();
      await s.clock.runFor(500).catch(() => {});
      await s.dur(200, 6000);
      const isim = hedef === "satır" ? "ilk satır" : `düğme ${hedef.split("|").slice(0, 3).filter(Boolean).slice(0, 2).join(" ")}`;
      if (await s.evaluate(() => location.pathname !== "/").catch(() => true)) { ekranlar.push({ yol: [ad, isim], acildi: true, dolu: true, dugmeler: [], alanlar: [], satirda: [], kolonlar: [], bos: [], baslik: "", satir: 0, yazi: [], acilan: [`sayfa: ${await s.evaluate(() => location.pathname).catch(() => "?")}`], istekler: istekOzeti(s.iz.istekler), hatalar: [...new Set(s.iz.hatalar)] }); await s.tazele(); continue; }
      const degisti = (await pencereImzasi()) !== temel;
      if (degisti || s.iz.istekler.length || s.iz.acilan.length || s.iz.hatalar.length) await kaydet([ad, isim], false);
      else ekranlar.push({ yol: [ad, isim], acildi: true, etkisiz: true, dugmeler: [], alanlar: [], satirda: [], kolonlar: [], bos: [], baslik: "", satir: 0, dolu: false, yazi: [], acilan: [], istekler: [], hatalar: [] });
      if (degisti && (hedef === "satır" || (await s.evaluate(() => window.__sayim.pencereler().length)) > 1)) {
        for (const g of (await gezinti(false)).filter(x => !x.secili).slice(0, 12)) {
          await temizle();
          if (!(await icTikla(false, g.ad))) continue;
          await dur();
          await kaydet([ad, isim, g.ad], false);
        }
      }
      // Alt pencere kapanır, modül kalır; kalmazsa bir sonraki adımda baştan açılır.
      if (degisti && (await s.evaluate(() => window.__sayim.pencereler().length)) > 1) { await s.keyboard.press("Escape"); await bekle(300); }
    }
  }
  for (const kalem of kalemler) {
    if (kalem === "yonetim") {
      const bag = await s.locator('a[href="/admin.html"]').count();
      if (!bag) { ekranlar.push({ yol: ["yonetim"], yok: true }); continue; }
      await s.goto(`${taban}/admin.html`);
      await dur();
      const sekmeler = await s.locator(".adm-tabs [data-tab]").evaluateAll(l => l.filter(n => n.getBoundingClientRect().width).map(n => n.dataset.tab));
      for (const sekme of sekmeler) {
        await temizle();
        await s.locator(`.adm-tabs [data-tab=${sekme}]`).click();
        await dur();
        await kaydet(["yonetim", sekme], true);
        for (const { ad, secili } of await gezinti(true)) {
          if (secili) continue;
          await temizle();
          if (!(await icTikla(true, ad))) continue;
          await dur();
          await kaydet(["yonetim", sekme, ad], true);
        }
      }
      await s.tazele();
      continue;
    }
    for (const [ad, ac] of Object.entries(girisler(s, kalem, yardim))) {
      const yoluAc = async (yol, olc) => {
        await kapatHepsi(s);
        if (!(await ac())) return false;
        await dur();
        for (const adim of yol) {
          if (olc && adim === yol.at(-1)) await temizle();
          if (!(await icTikla(false, adim))) return false;
          await dur();
        }
        return true;
      };
      await temizle();
      oncekiAdlar = new Set(await acikAdlar());
      if (!(await ac())) { ekranlar.push({ yol: [ad], yok: true }); await kapatHepsi(s); continue; }
      await dur();
      await kaydet([ad], false);
      const gorulen = new Set();
      const sira = [];
      const topla = async yol => { for (const g of await gezinti(false)) { const k = g.ad.replace(/ \d+$/, ""); if (gorulen.has(k)) continue; gorulen.add(k); if (!g.secili && yol.length < DERINLIK) sira.push([...yol, g.ad]); } };
      // Kutular, menüdeki modüllerin aynı pencerelerini açar: iç sekmeler orada gezildi, burada yalnız doğru pencerenin açıldığı yazılır.
      if (!/^(kutu |Rapor Al$)/.test(ad)) await topla([]);
      let gezilen = 0;
      while (sira.length) {
        const yol = sira.shift();
        if ((gezilen += 1) > EN_COK) { ekranlar.push({ yol: [ad, "…"], hatalar: [`${EN_COK} iç ekrandan sonra durduruldu, kalan ${sira.length + 1}`] }); break; }
        await temizle();
        const hedef = (await gezinti(false)).find(g => g.ad === yol.at(-1));
        let oldu = Boolean(hedef) && (await icTikla(false, yol.at(-1)));
        if (oldu) await dur();
        else oldu = await yoluAc(yol, true);
        if (!oldu) { ekranlar.push({ yol: [ad, ...yol], acildi: false, hatalar: ["iç sekme açılamadı"] }); continue; }
        await kaydet([ad, ...yol], false);
        await topla(yol);
      }
      if (DUGMELI.has(kalem)) await dugmeler(ad, yoluAc);
      await kapatHepsi(s);
      if (await s.evaluate(() => window.__sayim.pencereler().length > 0 || location.pathname !== "/").catch(() => true)) await s.tazele();
    }
  }
  return { ekranlar };
}
