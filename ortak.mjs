// MI-2 denemelerinin ortak parçası: programı açar, örnek tabloyu yükler, resim üretir (hepsi uydurma veri).
import net from "node:net"; import path from "node:path"; import os from "node:os"; import fs from "node:fs";
import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
export const KOK = process.env.KOK || "/root/destek-ortam/ana-yk/son3";
export const H = await import(pathToFileURL(path.join(KOK, "test/helpers.mjs")).href);
export const { chromium } = createRequire("/home/user/ofis---y-netimi/package.json")("playwright");
export const SEKME = "SATILIK DAİRE";
export const BASLIK = ["İLAN TARİHİ", "EMLAK TİPİ", "ODA SAYISI", "FİYAT", "EV SAHİBİ", "TELEFON"];
export const SATIR = [["19.12.2026", "Daire", "3+1", "4750000", "Örnek Kişi A", "0500 111 22 33"], ["20.12.2026", "Villa", "5+2", "9100000", "Örnek Kişi B", "0500 444 55 66"]];
export async function ac() {
  const server = await H.startTestServer(); const admin = await H.loginAdmin(server);
  const st = (await admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "ornek.xlsx", sheets: [{ name: SEKME, matrix: [BASLIK, ...SATIR] }] })).data.data;
  const c = await admin.post("/api/workspace/dataset/commit", { stageId: st.stageId, mode: "replace" }); if (c.status !== 200) throw Error("yükleme " + c.status);
  // Deneme sunucusu yalnız 127.0.0.1 dinler: ofis ağı adresi (http, güvenli olmayan bağlam) için düz aktarıcı.
  const ic = Number(new URL(server.base).port); const ag = net.createServer(a => { const y = net.connect(ic, "127.0.0.1"); a.pipe(y).pipe(a); a.on("error", () => y.destroy()); y.on("error", () => a.destroy()); });
  await new Promise(z => ag.listen(0, "0.0.0.0", z)); const lan = `http://${lanIp}:${ag.address().port}`;
  const veri = (await admin.get("/api/dataset")).data?.data || (await admin.get("/api/workspace/dataset")).data?.data;
  return { server, admin, lan, veri, kapat: async () => { ag.close(); await server.close(); } };
}
export const lanIp = Object.values(os.networkInterfaces()).flat().find(a => a.family === "IPv4" && !a.internal)?.address;
export async function giris(page, base, ad = "admin", par = H.ADMIN_PASSWORD) {
  await page.goto(base); await page.fill("#hof-auth input[name=username]", ad); await page.fill("#hof-auth input[name=password]", par);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]); await page.waitForSelector(".dynamic-table thead th");
}
// EXIF yön etiketi (APP1) eklenmiş JPEG.
export function exifli(jpg, yon) {
  const t = Buffer.alloc(26); t.write("MM\0*", 0, "latin1"); t.writeUInt32BE(8, 4); t.writeUInt16BE(1, 8); t.writeUInt16BE(0x112, 10); t.writeUInt16BE(3, 12); t.writeUInt32BE(1, 14); t.writeUInt16BE(yon, 18);
  const g = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), t]); const b = Buffer.alloc(4); b.writeUInt16BE(0xffe1, 0); b.writeUInt16BE(g.length + 2, 2);
  return Buffer.concat([jpg.subarray(0, 2), b, g, jpg.subarray(2)]);
}
// Tarayıcıda fotoğrafa benzer (gürültülü geçişli) resim çizer; tur image/jpeg | image/png | image/webp.
export async function ciz(page, w, h, tur = "image/jpeg", { saydam = false, renk = 0, kalite = 0.9 } = {}) {
  const b64 = await page.evaluate(async ([w, h, tur, saydam, renk, kalite]) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    if (!saydam) { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, `hsl(${renk} 60% 70%)`); g.addColorStop(1, `hsl(${renk + 120} 50% 25%)`); x.fillStyle = g; x.fillRect(0, 0, w, h);
      const n = document.createElement("canvas"); n.width = n.height = 512; const nx = n.getContext("2d"), d = nx.createImageData(512, 512); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = v; d.data[i + 1] = v * .8; d.data[i + 2] = 255 - v; d.data[i + 3] = 26; } nx.putImageData(d, 0, 0); x.fillStyle = x.createPattern(n, "repeat"); x.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) { x.fillStyle = `hsla(${(renk + i * 7) % 360} 50% ${20 + i % 60}% / .5)`; x.fillRect(Math.random() * w, Math.random() * h, w / 12 * Math.random(), h / 12 * Math.random()); } }
    x.fillStyle = "#f00"; x.fillRect(0, 0, w / 4, h / 4);             // sol üst köşe kırmızı: yön denetimi
    const b = await new Promise(z => c.toBlob(z, tur, kalite)); const u = new Uint8Array(await b.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s);
  }, [w, h, tur, saydam, renk, kalite]);
  return Buffer.from(b64, "base64");
}
export async function yukle(cl, key, ad, govde) {
  const r = await cl.raw("POST", `/api/workspace/cases/${encodeURIComponent(key)}/documents?name=${encodeURIComponent(ad)}&title=x`, { body: govde, headers: { "content-type": "application/octet-stream", "x-hof-upload": "1" } });
  if (r.status !== 200) return { hata: r.status, ileti: r.data?.error }; return r.data.data;
}
export const SOHBET = `<!doctype html><meta charset=utf-8><title>sohbet</title><div id=alan contenteditable style="height:80vh"></div><script>window.gelen=[];document.addEventListener('paste',async e=>{e.preventDefault();const f=[...e.clipboardData.files],t=[...e.clipboardData.types],k=[];for(const x of f){try{const m=await createImageBitmap(x);k.push({tur:x.type,bayt:x.size,boy:m.width+'x'+m.height})}catch{k.push({tur:x.type,boy:'açılamadı'})}}gelen.push({t,k})});</script>`;
