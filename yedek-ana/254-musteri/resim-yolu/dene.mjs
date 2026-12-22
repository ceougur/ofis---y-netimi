// Kopyala → başka tarayıcıda yapıştır: hangi yol kaç DOSYA getiriyor? Kullanım: node dene.mjs   (PROGRAM_KANAL / SOHBET_KANAL = msedge | chrome | boş = chromium)
import { createRequire } from "node:module";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { baslat, RESIM } from "./sunucu.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const PORT = 5199, lan = Object.values(os.networkInterfaces()).flat().find(a => a.family === "IPv4" && !a.internal)?.address;
const srv = await baslat(PORT);
const ac = (kanal, ek = []) => chromium.launch({ ...(kanal ? { channel: kanal } : {}), headless: false, args: ["--no-proxy-server", ...ek] });
const pk = process.env.PROGRAM_KANAL || "", sk = process.env.SOHBET_KANAL || "";
const bp = await ac(pk), bs = await ac(sk);
console.log(`platform ${os.platform()} ${os.release()} · program: ${pk || "chromium"} ${bp.version()} · sohbet: ${sk || "chromium"} ${bs.version()} · LAN ${lan}`);
const sohbet = await (await bs.newContext()).newPage(); await sohbet.goto(`http://127.0.0.1:${PORT}/sohbet`);
const yapistir = async () => { const n = await sohbet.evaluate(() => gelen.length); await sohbet.bringToFront(); await sohbet.click("#alan"); await sohbet.keyboard.press("Control+V"); try { await sohbet.waitForFunction(k => gelen.length > k, n, { timeout: 15000 }); } catch { return null; } return sohbet.evaluate(() => gelen.at(-1)); };
const yaz = (yer, ad, s, g) => console.log(JSON.stringify({ yer, yol: ad, kopya: s, yapisan_dosya: g ? g.dosya.length : "yapıştırma olayı yok", dosya: g?.dosya, turler: g?.turler, htmlResim: g?.htmlResim }));
if (os.platform() === "win32") { // olumlu kontrol: Windows'un kendi dosya panosu (kullanıcının klasörden yaptığı deneme)
  const k = fs.mkdtempSync(path.join(os.tmpdir(), "resim-")); const f = [1, 2, 3].map(n => { const y = path.join(k, `foto-${n}.png`); fs.writeFileSync(y, RESIM[n]); return y; });
  execFileSync("powershell", ["-NoProfile", "-Command", `Set-Clipboard -Path ${f.map(x => `'${x}'`).join(",")}`]); yaz("windows", "klasorden-uc-dosya (olumlu kontrol)", { ok: true }, await yapistir());
}
for (const [yer, adres] of [["LAN http (öbür bilgisayarlar)", `http://${lan}:${PORT}/`], ["127.0.0.1 (ana bilgisayar)", `http://127.0.0.1:${PORT}/`]]) {
  const sf = await (await bp.newContext()).newPage(); await sf.goto(adres); await sf.waitForFunction(() => document.title === "hazir" || document.title.startsWith("HATA"), null, { timeout: 60000 });
  console.log(`--- ${yer} · güvenli bağlam: ${await sf.evaluate(() => isSecureContext)} · ${await sf.title()}`);
  for (const ad of ["coklu-dosya", "coklu-dosya-html", "html3", "secili-uc-resim", "coklu-item", "tek-gorsel-api", "tek-gorsel-cerceve"]) {
    await sf.bringToFront(); await sf.click("#y-temizle"); await sf.waitForFunction(() => sonuc.temizle); await sf.evaluate(() => { sonuc = {}; });
    await sf.click(`#y-${ad}`); await sf.waitForFunction(a => sonuc[a], ad, { timeout: 20000 }); const s = await sf.evaluate(a => sonuc[a], ad);
    yaz(yer, ad, s, await yapistir());
  }
  await sf.close();
}
await bp.close(); await bs.close(); srv.close();
