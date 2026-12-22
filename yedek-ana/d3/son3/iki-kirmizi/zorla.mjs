// Ders 20: iki ekran senaryosunun kırmızısının ÖN KOŞULUNU bilerek kurar (test dosyasına ve programa dokunmadan; node --import ile önce yüklenir).
//   ZORLA=gecis  : bütün CSS geçişleri dört kat yavaş (Animation.setPlaybackRate 0.25) → "renk, geçiş bitmeden okunur"
//   ZORLA=yanit  : yeni cari kaydının yanıtı ekrana 700 ms geç ulaşır (sunucu kaydı hemen yazar) → "Esc, yanıt gelmeden basılır"
import { createRequire } from "node:module";
const kip = process.env.ZORLA || "";
const { chromium } = createRequire(`${process.cwd()}/package.json`)("playwright");
const say = { sayfa: 0, yanit: 0 };
const bekle = ms => new Promise(r => setTimeout(r, ms));
const acilis = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const b = await acilis(...a);
  const yeni = b.newContext.bind(b);
  b.newContext = async (...x) => {
    const c = await yeni(...x);
    if (kip === "yanit") {
      await c.route(u => u.pathname === "/api/workspace/accounts", async route => {
        if (route.request().method() !== "POST") return route.fallback();
        const r = await route.fetch();
        say.yanit += 1;
        await bekle(700);
        return route.fulfill({ response: r });
      });
    }
    if (kip === "gecis") {
      const sayfa = c.newPage.bind(c);
      c.newPage = async (...y) => {
        const p = await sayfa(...y);
        const s = await c.newCDPSession(p);
        await s.send("Animation.enable");
        await s.send("Animation.setPlaybackRate", { playbackRate: 0.25 });
        say.sayfa += 1;
        return p;
      };
    }
    return c;
  };
  return b;
};
process.on("exit", () => console.log(`[zorla] kip ${kip || "yok"}: geçişi yavaşlatılan sayfa ${say.sayfa}, geciktirilen cari kaydı yanıtı ${say.yanit}`));
