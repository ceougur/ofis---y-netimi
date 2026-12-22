// Banka Ayarları yarışını ZORLA üretmek için ön yükleme (ders 20; CI #1179 senaryo-banka-h1-253 'Id', 13.12.2026). Senaryo dosyasına ve ürün koduna
// dokunmadan açılan her sayfada: Banka Ayarları formu (form[data-settings]) DOM'a her eklendiğinde HOF_ZORLA_GECIKME ms (varsayılan 600) display:none tutulur —
// yüklü makinede sekme içeriğinin çizimi bitmeden okunan an. Bu arada formdaki her öğenin offsetParent'ı null'dır; Gelişmiş Ayarlar açık olsa da.
// Her zorlama "[ayar-zorla]" ile günlüğe yazılır; yeşil yalnız bu satırların göründüğü koşuda sayılır.
//
//   HOF_AYAR_ZORLA=1 node --disable-warning=ExperimentalWarning --import ./test/e2e/banka-ayar-yaris-zorla.mjs test/e2e/senaryo-banka-h1-253.mjs
//
// HOF_AYAR_ZORLA yoksa hiçbir şey yapmaz.
import { chromium } from "playwright";

if (process.env.HOF_AYAR_ZORLA === "1") {
  const delay = Number(process.env.HOF_ZORLA_GECIKME || 600);
  const launch = chromium.launch.bind(chromium);
  chromium.launch = async (...args) => {
    const browser = await launch(...args);
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (...contextOptions) => {
      const context = await newContext(...contextOptions);
      await context.addInitScript(install, { delay });
      context.on("page", page =>
        page.on("console", message => {
          const text = message.text();
          if (text.startsWith("[ayar-zorla]")) console.log(text);
        }),
      );
      return context;
    };
    return browser;
  };
  console.log(`[ayar-zorla] Banka Ayarları formu eklenince ${delay} ms gizli`);
}

// Sayfada çalışır (init betiği): yalnız kendi parametresini görür.
function install({ delay }) {
  const held = new WeakSet();
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        const forms = node.matches("form[data-settings]") ? [node] : [...node.querySelectorAll("form[data-settings]")];
        for (const form of forms) {
          if (held.has(form)) continue;
          held.add(form);
          form.style.display = "none";
          console.log(`[ayar-zorla] Banka Ayarları formu ${delay} ms gizli`);
          setTimeout(() => (form.style.display = ""), delay);
        }
      }
    }
  }).observe(document, { subtree: true, childList: true });
}
