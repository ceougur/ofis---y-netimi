// Devirli ≠ devirsiz kalan rastgele carilerin sınıfı (alış faturası / Mevcut Borç kartı / devirden sonra iade / şüpheli …). ETIKET=t2 node sinif.mjs
import { readFileSync } from "node:fs"; process.env.ROOT ||= "/root/destek-ortam/ana-yk/para254"; const { uret } = await import("/root/destek-ortam/dk-d1b/betik/rastgele-uret.mjs");
const G = ["2027-01-12", "2027-02-05", "2027-03-05", "2027-05-05"], E = process.env.ETIKET || "t2", C = "/root/destek-ortam/ana-yk/para254-tmp/dkr", T = (process.env.T || "1,2,3,5,6,7,8,9,10,11").split(",");
const al = o => ({ para: [o.bakiye, o.gb, o.ga, o.sup].join("/"), kart: o.kart.split(" ").map(k => k.split("/").slice(0, 4).join("/")).join(" "), acik: JSON.stringify(o.acik.map(r => (Array.isArray(r) ? r : Object.values(r)).map(x => (typeof x === "object" && x ? x.value ?? x.text ?? "" : x)).join("|")).sort()) });
const n = {};
for (const s of T) { const S = uret(Number(s), 60), Y = JSON.parse(readFileSync(`${C}/r${s}-${E}.json`));
  Y.devirsiz.C.forEach((c, i) => { const d = Y.devirli.C[i], a = S[i].s, f = [];
    if (a.some(x => x.kind === "purchase")) f.push("alış"); if (a.some(x => x.t === "kart")) f.push("MevcutBorç"); if (a.some(x => x.t === "iade" && x.g > "2027-01-05")) f.push("sonraİade"); if (a.some(x => x.t === "supheli")) f.push("şüpheli");
    if (a.some(x => x.t === "iptal" && x.g > "2027-01-05")) f.push("sonraİptal"); if (a.some(x => x.t === "mahsup")) f.push("mahsup"); if (a.some(x => x.t === "cek")) f.push("çek");
    for (const k of ["para", "kart", "acik"]) if (G.some(g => al(c.oku[g])[k] !== al(d.oku[g])[k])) ((n[k] ??= {})[f.join("+") || "HİÇBİRİ"] ??= []).push(c.ad); }); }
for (const k in n) { console.log("==", k); for (const [f, l] of Object.entries(n[k]).sort((a, b) => b[1].length - a[1].length)) console.log(String(l.length).padStart(4), f, /alış/.test(f) ? "" : l.slice(0, 12).join(" ")); }
