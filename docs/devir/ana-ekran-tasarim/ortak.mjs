// Ortak parçalar: simgeler, veri, tablo, kayıt kartı, ajanda, grafikler. Bütün isim ve rakamlar uydurmadır.
import { foto } from "./foto.mjs";
import { readFileSync } from "node:fs";
const D = JSON.parse(readFileSync(new URL("./veri.json", import.meta.url)));
export const SATIR = D.satir, TON = { ...D.ton, "Ölçü Alındı": "h2" };
export const tl = n => n.toLocaleString("tr-TR");
export const BUGUN = "20261228";

const I = {
  ev: '<path d="M4 11.2 12 4.6l8 6.600"/><path d="M6 9.800V19.200h12V9.800"/><path d="M10 19.200v-5h4v5"/>',
  tablo: '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M3.500 9.800h17M9 9.800V19M3.500 14.400h17"/>',
  gorev: '<rect x="4" y="4" width="16" height="16" rx="3.500"/><path d="m8.200 12.200 2.700 2.700 5-5.500"/>',
  mesaj: '<path d="M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-7l-4.500 3.600V16H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5Z"/><path d="M8 9h8M8 12h5"/>',
  cari: '<circle cx="9" cy="8.500" r="3.300"/><path d="M3.200 19c.5-3.400 2.900-5 5.800-5s5.300 1.600 5.800 5"/><path d="M15.600 5.500a3.200 3.200 0 0 1 0 6M17.400 14.300c2 .7 3.100 2.300 3.400 4.700"/>',
  kasa: '<rect x="3" y="6.500" width="18" height="12" rx="2.200"/><circle cx="12" cy="12.500" r="2.700"/><path d="M6.500 10v.010M17.500 15v.010"/>',
  banka: '<path d="M4 9.300 12 4.500l8 4.800v1.300H4Z"/><path d="M6.300 10.600V17M10.100 10.600V17M13.900 10.600V17M17.700 10.600V17M4 19.600h16"/>',
  fatura: '<path d="M6 3.800h12v16.600l-2-1.300-2 1.300-2-1.300-2 1.300-2-1.300-2 1.300Z"/><path d="M9 8h6M9 11.500h6M9 15h3.500"/>',
  cek: '<rect x="3" y="6.500" width="18" height="11.500" rx="2"/><path d="M6.200 10.300h6.600M6.200 14.300h3.600"/><path d="m13 14.900 1.500-2.500 1.500 1.700 1.900-1.900"/>',
  taksit: '<rect x="3.800" y="5.200" width="16.400" height="15" rx="2.400"/><path d="M3.800 10h16.400M8.200 3.400v3.400M15.800 3.400v3.400"/><path d="M8 13.700h.010M12 13.700h.010M16 13.700h.010M8 16.900h.010M12 16.900h.010"/>',
  stok: '<path d="M12 3.600 20 8v8.400l-8 4.400-8-4.400V8Z"/><path d="M4.200 8.100 12 12.400l7.800-4.300M12 12.400v8.200"/>',
  rapor: '<path d="M4 4.500v15h16"/><path d="M8.400 16v-4.500M12.400 16V8M16.400 16v-6.300"/>',
  personel: '<rect x="3.200" y="5.500" width="17.600" height="13.500" rx="2.300"/><circle cx="8.800" cy="10.800" r="1.900"/><path d="M5.900 15.700c.4-1.600 1.500-2.300 2.900-2.300s2.500.7 2.900 2.300M14.400 10h3.500M14.400 13.600h3.500"/>',
  kilavuz: '<path d="M12 6.400C10.200 5 7.600 4.600 4 4.800v13c3.600-.2 6.200.2 8 1.600 1.800-1.400 4.400-1.800 8-1.600v-13c-3.600-.2-6.200.2-8 1.600Z"/><path d="M12 6.400v13"/>',
  ara: '<circle cx="11" cy="11" r="6.200"/><path d="m15.700 15.700 4.300 4.300"/>',
  zil: '<path d="M6.200 10.500a5.800 5.800 0 0 1 11.600 0c0 5 2 6.200 2 6.200H4.200s2-1.200 2-6.200"/><path d="M10 19.600a2.200 2.200 0 0 0 4 0"/>',
  ayar: '<path d="M4 7.500h8.600M17.400 7.500H20M4 16.500h2.600M11.400 16.500H20"/><circle cx="15" cy="7.500" r="2.300"/><circle cx="9" cy="16.500" r="2.300"/>',
  arti: '<path d="M12 5.500v13M5.500 12h13"/>', asagi: '<path d="m7 10 5 5 5-5"/>', sag: '<path d="m9.500 6.500 5.500 5.500-5.500 5.500"/>',
  indir: '<path d="M12 4.500v10M7.800 10.700 12 14.900l4.200-4.200M5 19.300h14"/>', gir: '<path d="M12 5v13M6.500 12.700 12 18.200l5.500-5.500"/>', cik: '<path d="M12 19V6M6.500 11.300 12 5.800l5.500 5.500"/>',
  uyari: '<path d="M12 4.300 21 19.500H3Z"/><path d="M12 10v4.300M12 16.900v.010"/>', telefon: '<path d="M6.500 4.500h3l1.500 4-2 1.500a11 11 0 0 0 5 5l1.500-2 4 1.500v3a1.700 1.700 0 0 1-1.800 1.700C10.700 18.700 5.300 13.300 4.800 6.300A1.700 1.700 0 0 1 6.500 4.500Z"/>',
  not: '<path d="M5 4.500h14v10l-5 5H5Z"/><path d="M14 19.500v-5h5M8.500 9h7M8.500 12.500h4"/>', belge: '<path d="M6.500 3.800h7.200l4.300 4.300v12.100H6.500Z"/><path d="M13.700 3.800v4.300H18M9.300 12.500h5.400M9.300 16h5.400"/>',
  kalem: '<path d="m4.500 19.500 1-4L16.300 4.700a1.400 1.400 0 0 1 2 0l1 1a1.400 1.400 0 0 1 0 2L8.500 18.500Z"/><path d="m14.500 6.500 3 3"/>', bina: '<path d="M5 20V5.500L13 4v16M13 9h6v11M3.500 20h17M8 8.500h2M8 12h2M8 15.500h2M16 12.500h.010M16 16h.010"/>',
  kamyon: '<path d="M3 6.500h11v10H3ZM14 10h4l3 3.300v3.200h-7Z"/><circle cx="7.500" cy="17.500" r="1.900"/><circle cx="17.200" cy="17.500" r="1.900"/>', saat: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>',
  cikis: '<path d="M10 4.500H5.500v15H10M14.500 8l4 4-4 4M18 12H9.500"/>', kisi: '<circle cx="12" cy="8.500" r="3.600"/><path d="M5 19.500c.6-3.600 3.400-5.400 7-5.400s6.400 1.800 7 5.400"/>', yukle: '<path d="M12 15.500v-10M7.800 9.700 12 5.500l4.200 4.200M5 19.300h14"/>',
  daralt: '<path d="M4.500 5h15v14h-15ZM9.500 5v14M16.500 9.500 14 12l2.500 2.500"/>', tik: '<path d="m5.500 12.500 4.300 4.300 8.700-9.300"/>',
  disli: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  nabiz: '<path d="M3.5 12.5h4l2.2-5.5 4 11 2.3-5.5h4.500"/>', yenile: '<path d="M19.8 11a8 8 0 0 0-14.3-3.600L4 9.200M4 4.800v4.400h4.400M4.200 13a8 8 0 0 0 14.300 3.600l1.500-1.800M20 19.200v-4.400h-4.400"/>', sik: '<path d="M5 6.500h14M5 10.200h14M5 13.800h14M5 17.500h14"/>', yukari: '<path d="m7 14.500 5-5 5 5"/>',
  goz: '<path d="M2.800 12S6.200 5.800 12 5.800 21.200 12 21.200 12 17.800 18.200 12 18.200 2.800 12 2.800 12Z"/><circle cx="12" cy="12" r="2.700"/>', yazici: '<path d="M7 9V4h10v5M7 17H4.500v-7.500h15V17H17"/><path d="M7 14h10v6H7z"/>', cop: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7M10.300 10.500v5.500M13.700 10.500v5.500"/>', carpi: '<path d="m7 7 10 10M17 7 7 17"/>', sol: '<path d="m14.500 6.500-5.500 5.500 5.500 5.500"/>', uc: '<path d="M6 12h.010M12 12h.010M18 12h.010"/>'
};
export const ik = (n, s = 20, w = 1.8) => `<svg class="ik" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n].replace(/(\d)\.(\d)00\b/g, "$1.$2")}</svg>`;

export const LOGO = (s = 36) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100" role="img" aria-label="DestekOfis"><defs><linearGradient id="dl${s}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f8465"/><stop offset="1" stop-color="#15473a"/></linearGradient><linearGradient id="dg${s}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dea4"/><stop offset="1" stop-color="#cf9f4b"/></linearGradient></defs><rect width="100" height="100" rx="24" fill="url(#dl${s})"/><path fill="#fff" fill-rule="evenodd" d="M27 22h23c17.700 0 30 12.300 30 28S67.700 78 50 78H27zM40.500 34.500v31H50c10.200 0 16.500-6.600 16.500-15.500S60.200 34.500 50 34.500z"/><circle cx="53.500" cy="50" r="5.400" fill="url(#dg${s})"/></svg>`;

// Bugünkü menünün adları ve sırası
export const M = {
  gorev: { ad: "Görevler", r: "#2b66c9", z: "#e4ecfa" }, mesaj: { ad: "Mesajlar", r: "#0b7f80", z: "#dcf0f0" }, cari: { ad: "Cari", r: "#1d7650", z: "#dcefe5" },
  kasa: { ad: "Kasa", r: "#9c620c", z: "#f8ecd6" }, stok: { ad: "Stok", r: "#b04a1b", z: "#fae5da", rz: 3 }, fatura: { ad: "Fatura", r: "#6a48c0", z: "#ebe5f9", rz: 7 },
  cek: { ad: "Çek / Senet", r: "#b03a68", z: "#f9e2eb" }, taksit: { ad: "Taksitler", r: "#4353b5", z: "#e5e8f8", rz: 3 }, banka: { ad: "Banka", r: "#1f5f93", z: "#dfebf5" },
  rapor: { ad: "Raporlar", r: "#2f6470", z: "#dfecef" }, personel: { ad: "Personel Raporu", r: "#56658f", z: "#e6e9f2" }, kilavuz: { ad: "Kullanım Kılavuzu", r: "#5d6a66", z: "#e8ecea" }
};
export const SIRA = Object.keys(M);
export const cip = (k, s = 26, i = 16) => `<span class="cip" style="width:${s}px;height:${s}px;background:${M[k].r}">${ik(k, i)}</span>`;

const YAZI = { good: ["#17653a", "#dcf2e4"], bad: ["#a12f2f", "#f9dede"], warn: ["#7d5307", "#fbeed0"], h0: ["#2553b0", "#dfe8fb"], h1: ["#5c38a3", "#eae1fa"], h2: ["#0a6262", "#d7f0f0"], h3: ["#96395b", "#f9dfe8"], h4: ["#67500f", "#f1e9cf"], h5: ["#215c43", "#dbeee4"], h6: ["#7c4214", "#f7e3d3"], h7: ["#455179", "#e2e6f3"] };
export const KOL = { no: ["Dosya No", 7.4], mus: ["Müşteri", 10.8], tel: ["Telefon", 9.6], urun: ["Ürün", 10.6], ilce: ["İlçe", 7.6], sip: ["Sipariş Tarihi", 8.4], tes: ["Teslim Tarihi", 9], top: ["Toplam", 6.8], ode: ["Ödenen", 8.8], kal: ["Kalan", 6.8], dur: ["Durum", 10], sor: ["Sorumlu", 10.8] };
const sag = new Set(["top", "ode", "kal"]);
export const etiket = v => { const [f, b] = YAZI[TON[v]] || YAZI.h7; return `<span class="et" style="color:${f};background:${b}">${v}</span>`; };
const bas = a => a.split(" ").map(x => x[0]).slice(0, 2).join("");
function hucre(k, r) {
  if (k === "no") return `<strong>${r.no}</strong>`;
  if (k === "urun") { const [f] = YAZI[TON[r.urun]] || YAZI.h7; return `<span class="nk"><i style="background:${f}"></i>${r.urun}</span>`; }
  if (k === "tes") { const g = r.tesi < BUGUN && r.dur !== "Teslim Edildi"; return g ? `<span class="gc" title="Geçmiş">${r.tes}</span>` : r.tes; }
  if (k === "top") return tl(r.top);
  if (k === "ode") { const y = Math.round(100 * r.ode / r.top); return `<span class="od"><b>${tl(r.ode)}</b><i><u style="width:${y}%"></u></i></span>`; }
  if (k === "kal") return r.kal ? `<b class="kl">${tl(r.kal)}</b>` : `<span class="sf">0</span>`;
  if (k === "dur") return etiket(r.dur);
  if (k === "sor") { const [f, b] = YAZI[TON[r.sor]] || YAZI.h7; return `<span class="ki"><i style="color:${f};background:${b}">${bas(r.sor)}</i>${r.sor}</span>`; }
  return r[k];
}
export function tablo({ n = 20, kol = Object.keys(KOL), sec = 0, genis = {} } = {}) {
  const t = kol.reduce((a, k) => a + (genis[k] || KOL[k][1]), 0);
  return `<table class="t"><thead><tr>${kol.map(k => `<th scope="col" class="k-${k}${sag.has(k) ? " s" : ""}" style="width:${(100 * (genis[k] || KOL[k][1]) / t).toFixed(2)}%">${KOL[k][0]}</th>`).join("")}</tr></thead><tbody>${SATIR.slice(0, n).map((r, i) => `<tr${i === sec ? ' class="sec"' : ""}>${kol.map(k => k === "no" ? `<th scope="row" class="k-no">${hucre(k, r)}</th>` : `<td class="k-${k}${sag.has(k) ? " s" : ""}">${hucre(k, r)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
export const TABLO_CSS = `
.t{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:13.5px;color:#2b413a}
.t th,.t td{height:var(--sh,36px);padding:0 10px;border-bottom:1px solid #e8efeb;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:400}
.t thead th{height:34px;background:#f1f6f3;color:#4d6159;font-weight:600;font-size:12.5px;border-bottom:1px solid #dbe6e0}
.t .s{text-align:right;font-variant-numeric:tabular-nums}
.t tbody th strong{font-weight:700;color:#17342a}
.t tr.sec th,.t tr.sec td{background:#e4f2ea}.t tr.sec th{box-shadow:inset 3px 0 0 #1f6a50}
.t tbody tr:nth-child(even):not(.sec) th,.t tbody tr:nth-child(even):not(.sec) td{background:#fafcfb}
.et{display:inline-block;padding:3px 9px;border-radius:6px;font-size:12.5px;font-weight:600;line-height:1.25}
.nk{display:inline-flex;align-items:center;gap:7px}.nk i{width:8px;height:8px;border-radius:50%;flex:none}
.gc{color:#a8382b;font-weight:600}
.kl{font-weight:700;color:#17342a}.sf{color:#5f726a}
.od{display:inline-flex;flex-direction:column;align-items:stretch;gap:3px;width:100%;max-width:92px;line-height:1.1}.od b{font-weight:500}.od i{display:block;height:4px;border-radius:2px;background:#d8e6de;overflow:hidden}.od u{display:block;height:4px;border-radius:2px;background:#2f9268}
.ki{display:inline-flex;align-items:center;gap:7px}.ki i{width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:10.5px;font-weight:700;flex:none}
.cip{display:inline-flex;align-items:center;justify-content:center;border-radius:28%;color:#fff;flex:none}.ik{flex:none;display:block}
`;
export const KOK_CSS = `
*{box-sizing:border-box}button,input{font:inherit;color:inherit}button{cursor:pointer;margin:0}h1,h2,h3,p,ul,ol,dl,dd{margin:0;padding:0}ul,ol{list-style:none}a{text-decoration:none;color:inherit}
.kok{font-family:"DM Sans",ui-sans-serif,system-ui,"Segoe UI",sans-serif;font-size:14px;line-height:1.4;color:#142b25;-webkit-font-smoothing:antialiased}
.kok h1,.kok h2,.kok h3,.mr{font-family:Manrope,"DM Sans",ui-sans-serif,system-ui,sans-serif}
.kok :focus-visible{outline:3px solid rgba(47,132,101,.45);outline-offset:2px}
`;

// Bugün ve önümüzdeki günler: programın Nakit Akışı ve Vade Takip satırları
export const AJANDA = [
  ["Bugün", "28 Aralık Pazartesi", [["cik", "Lamine Dünyası", "Alış Faturası T-105", -22620], ["cik", "Koçak Hırdavat", "Alış Faturası T-104", -7640], ["gir", "Zeynep Arslan", "2. Taksit", 6000]]],
  ["Yarın", "29 Aralık Salı", [["gir", "Elif Aydın", "1. Taksit", 6000], ["kamyon", "Pınar Yalçın", "Teslim Tarihi · Mutfak Dolabı", null]]],
  ["Çarşamba", "30 Aralık", [["gir", "Hakan Koç", "Alınan Senet S-771", 18000]]],
  ["Perşembe", "31 Aralık", [["cik", "Deniz Ahşap", "Verilen Çek Z-3301", -26500], ["kamyon", "Ebru Şimşek", "Teslim Tarihi · TV Ünitesi", null]]]
];
export const isaretli = n => (n > 0 ? "+" : "−") + tl(Math.abs(n));

// Grafik verisi: örnek dosyadaki gerçek tahsilat ve ödeme kayıtlarının ay toplamı
export const AYLAR = [["Tem", 107100, 31000], ["Ağu", 117240, 32500], ["Eyl", 127380, 34000], ["Eki", 137520, 35500], ["Kas", 147660, 37000], ["Ara", 75150, 25400]];
export const YAS = [["1–30 Gün", 118860], ["31–60 Gün", 39660], ["61–90 Gün", 36920], ["90 Gün Üstü", 0]];
export const AKIS = [[0, 721140], [1, 727140], [2, 745140], [3, 718640], [8, 763640], [16, 817640], [18, 823640], [21, 868640], [23, 874640], [26, 939440], [30, 939440]];
export const KRITIK = [["Tutkal 5 Kg", 6, 10], ["Ray 45 cm", 22, 40], ["Menteşe", 38, 100]];

export function sutunlar({ ust = 150000, adim = 50000, etiketli = [4, 5] } = {}) {
  const c = []; for (let v = ust; v >= 0; v -= adim) c.push(v);
  return `<div class="gs" role="img" aria-label="Son altı ayın tahsilat ve ödeme toplamları"><div class="gs-e">${c.map(v => `<span style="bottom:${100 * v / ust}%">${v ? v / 1000 + " bin" : "0"}</span>`).join("")}</div><div class="gs-a">${c.map(v => `<i style="bottom:${100 * v / ust}%"></i>`).join("")}<div class="gs-s">${AYLAR.map(([a, g, o], i) => `<div class="gs-ay"><div class="gs-c"><b class="g" style="height:${(100 * g / ust).toFixed(1)}%">${etiketli.includes(i) ? `<em>${tl(g)}</em>` : ""}</b><b class="o" style="height:${(100 * o / ust).toFixed(1)}%"></b></div></div>`).join("")}</div></div><div class="gs-x">${AYLAR.map(([a], i) => `<span${i === 5 ? ' class="su"' : ""}>${a}</span>`).join("")}</div></div>`;
}
export const SUTUN_CSS = `
.gs{display:grid;grid-template-columns:52px 1fr;grid-template-rows:1fr 22px;height:100%;font-size:12px;color:var(--gy)}
.gs-e{position:relative}.gs-e span{position:absolute;right:10px;transform:translateY(50%);font-variant-numeric:tabular-nums;white-space:nowrap}
.gs-a{position:relative}.gs-a>i{position:absolute;left:0;right:0;height:1px;background:var(--gc)}.gs-a>i:last-of-type{background:var(--gt)}
.gs-s{position:absolute;inset:0;display:flex}.gs-ay{flex:1;display:flex;justify-content:center;align-items:flex-end}.gs-c{display:flex;gap:2px;align-items:flex-end;height:100%}
.gs-c b{display:block;width:var(--gk,20px);border-radius:4px 4px 0 0;position:relative}.gs-c .g{background:var(--g1)}.gs-c .o{background:var(--g2)}
.gs-c em{position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);font-style:normal;font-weight:700;font-size:12px;color:var(--gb);white-space:nowrap}
.gs-x{grid-column:2;display:flex;align-items:flex-end}.gs-x span{flex:1;text-align:center}.gs-x .su{font-weight:700;color:var(--gb)}
.gl{display:flex;gap:16px;font-size:12.5px}.gl span{display:inline-flex;align-items:center;gap:6px}.gl i{width:10px;height:10px;border-radius:3px}
`;
export function cizgi({ alt = 650000, ust = 950000 } = {}) {
  const x = g => (100 * g / 30).toFixed(2), y = v => (100 - 100 * (v - alt) / (ust - alt)).toFixed(2);
  let p = `M0 ${y(AKIS[0][1])}`; for (let i = 1; i < AKIS.length; i++) p += ` L${x(AKIS[i][0])} ${y(AKIS[i][1])}`;
  const e = [900000, 800000, 700000];
  return `<div class="gz" role="img" aria-label="Önümüzdeki 30 günün para durumu"><div class="gs-e">${e.map(v => `<span style="bottom:${100 * (v - alt) / (ust - alt)}%">${v / 1000} bin</span>`).join("")}</div><div class="gz-a">${e.map(v => `<i style="bottom:${100 * (v - alt) / (ust - alt)}%"></i>`).join("")}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="al" d="${p} L100 100 L0 100 Z"/><path class="ci" d="${p}" vector-effect="non-scaling-stroke"/></svg><u style="left:10%;top:${y(718640)}%"></u><em style="left:10%;top:${y(718640)}%" class="dk">En Düşük 718.640</em><u style="left:100%;top:${y(939440)}%"></u><em style="left:100%;top:${y(939440)}%" class="sn">939.440</em></div><div class="gz-x"><span>28 Ara</span><span>7 Oca</span><span>17 Oca</span><span>27 Oca</span></div></div>`;
}
export const CIZGI_CSS = `
.gz{display:grid;grid-template-columns:52px 1fr;grid-template-rows:1fr 22px;height:100%;font-size:12px;color:var(--gy);padding-right:8px}
.gz-a{position:relative;border-bottom:1px solid var(--gt)}.gz-a>i{position:absolute;left:0;right:0;height:1px;background:var(--gc)}.gz-a svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.gz .al{fill:var(--g1);opacity:.12}.gz .ci{fill:none;stroke:var(--g1);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.gz u{position:absolute;width:10px;height:10px;border-radius:50%;background:var(--g1);box-shadow:0 0 0 2px var(--gz);transform:translate(-50%,-50%)}
.gz em{position:absolute;font-style:normal;font-weight:700;color:var(--gb);white-space:nowrap}.gz em.dk{transform:translate(-10px,10px)}.gz em.sn{transform:translate(calc(-100% - 2px),-26px)}
.gz-x{grid-column:2;display:flex;justify-content:space-between;align-items:flex-end}
`;
export const yaslar = ({ genis = 118860 } = {}) => `<ul class="ys">${YAS.map(([a, v]) => `<li><span>${a}</span><i><u style="width:${(100 * v / genis).toFixed(1)}%"></u></i><b>${tl(v)}</b></li>`).join("")}</ul>`;
export const YAS_CSS = `.ys{display:flex;flex-direction:column;justify-content:space-around;height:100%;font-size:13px}.ys li{display:grid;grid-template-columns:84px 1fr 70px;align-items:center;gap:10px}.ys span{color:var(--gy)}.ys i{display:block;height:16px;position:relative}.ys i::before{content:"";position:absolute;left:0;top:-5px;bottom:-5px;width:1px;background:var(--gt)}.ys u{display:block;height:16px;border-radius:0 4px 4px 0;background:var(--g2);min-width:0}.ys b{text-align:right;font-weight:700;color:var(--gb);font-variant-numeric:tabular-nums}`;

export function kayit({ islem = true } = {}) {
  const r = SATIR[0], y = Math.round(100 * r.ode / r.top);
  const al = [["Telefon", r.tel], ["Ürün", r.urun], ["İlçe", r.ilce], ["Sorumlu", r.sor], ["Sipariş Tarihi", r.sip], ["Teslim Tarihi", r.tes]];
  return `<div class="ky-b"><span class="ky-av">${bas(r.mus)}</span><div><h2>${r.mus}</h2><p>${r.no} · Siparişler</p></div>${etiket(r.dur)}</div>
${islem ? `<div class="ky-i">${[["mesaj", "WhatsApp"], ["telefon", "Telefon"], ["not", "Not"], ["gorev", "Görev"], ["belge", "Belge"], ["kalem", "Düzenle"]].map(([i, a]) => `<button type="button">${ik(i, 17)}<span>${a}</span></button>`).join("")}</div>` : ""}
<div class="ky-p"><p><span>Ödenen</span><b>${tl(r.ode)}</b></p><i><u style="width:${y}%"></u></i><p><span>Toplam ${tl(r.top)}</span><span>Kalan <b>${tl(r.kal)}</b></span></p></div>
<dl class="ky-d">${al.map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
}
export const KAYIT_CSS = `
.ky-b{display:flex;align-items:center;gap:12px}.ky-b>div{flex:1;min-width:0}.ky-b h2{font-size:18px;font-weight:700;line-height:1.25}.ky-b p{font-size:13px;color:#566a62}
.ky-av{width:44px;height:44px;border-radius:12px;background:#1f6a50;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px;flex:none}
.ky-i{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.ky-i button{border:1px solid #d5e2db;background:#fff;border-radius:10px;height:38px;padding:0 6px;display:flex;align-items:center;justify-content:center;gap:7px;font-size:13px;font-weight:600;color:#28473b;min-width:0}.ky-i button:first-child{background:#e4f4ea;border-color:#b5dbc4;color:#17603a}
.ky-p{background:#f3f8f5;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;font-size:13px;color:#4b5f57}.ky-p p{display:flex;justify-content:space-between}.ky-p b{color:#17342a}.ky-p p:first-child b{font-size:16px}.ky-p i{display:block;height:8px;border-radius:4px;background:#d5e6dc;overflow:hidden}.ky-p u{display:block;height:8px;border-radius:4px;background:#2f9268}
.ky-d{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}.ky-d dt{font-size:12.5px;color:#5b6d66}.ky-d dd{font-weight:600;font-size:14px}
`;
export function ajanda({ gun = 4, uzun = false } = {}) {
  const L = AJANDA.slice(0, gun).map(x => [...x]); if (uzun) L[3][2] = [...L[3][2], ["kamyon", "Koray Başaran", "Teslim Tarihi · TV Ünitesi", null]];
  return `<ol class="aj">${L.map(([a, t, s], i) => `<li${i === 0 ? ' class="bg"' : ""}><h3>${a}<span>${t}</span></h3><ul>${s.map(([i2, k, d, v]) => `<li><span class="aj-i ${i2}">${ik(i2, 16, 2)}</span><div><b>${k}</b><small>${d}</small></div>${v === null ? "" : `<strong class="${v > 0 ? "ar" : "ek"}">${isaretli(v)}</strong>`}</li>`).join("")}</ul></li>`).join("")}</ol>`;
}
export const AJANDA_CSS = `
.aj{display:flex;flex-direction:column;gap:12px}.aj h3{font-size:13.5px;font-weight:700;display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px}.aj h3 span{font-family:"DM Sans",sans-serif;font-weight:400;font-size:12.5px;color:#5b6d66}
.aj ul{display:flex;flex-direction:column;gap:1px}.aj ul li{display:flex;align-items:center;gap:10px;padding:6px 0;min-width:0}.aj ul li>div{flex:1;min-width:0;line-height:1.3}.aj b{display:block;font-weight:600;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.aj small{display:block;font-size:12.5px;color:#5b6d66;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.aj strong{font-weight:700;font-size:13.5px;font-variant-numeric:tabular-nums;white-space:nowrap}.aj .ar{color:#17653a}.aj .ek{color:#a12f2f}
.aj-i{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;flex:none;background:#e8ecf5;color:#455179}.aj-i.gir{background:#dcf2e4;color:#17653a}.aj-i.cik{background:#fbe3e0;color:#a12f2f}
`;

// Karttaki iki bölümün adı ve satır düzeni bugünkü programdaki gibidir: Belgeler (+ Belge Ekle) ve İşlem Geçmişi (en yeni üç satır). Bağlı Cari kutusu YOK: 2.0.18'de kullanıcı kararıyla kaldırıldı.
const BELGE = [["merdiven-cizimi.pdf", "18.12.2026"], ["sozlesme.pdf", "18.12.2026"]];
const GECMIS = [["not", "Ölçü alındı, basamak sayısı 14.", "Hasan Usta · 22.12.2026 11:20"], ["telefon", "Yakını: 0500 111 22 40", "Leyla · 24.12.2026 15:05"], ["not", "Korkuluk rengi ceviz olarak onaylandı.", "Yusuf · 26.12.2026 09:40"]];
export const ekler = ({ belge = 2, gecmis = 3 } = {}) => `<section class="ek-n"><header><h3>Belgeler <em>${BELGE.length}</em></h3><button type="button">${ik("arti", 14, 2.4)}Belge Ekle</button></header><ul class="ek-b">${BELGE.slice(0, belge).map(([a, t]) => `<li>${ik("belge", 18)}<b>${a}</b><span>${t}</span></li>`).join("")}</ul></section><section class="ek-n"><header><h3>İşlem Geçmişi</h3></header><ol class="ek-g">${GECMIS.slice(-gecmis).map(([i, a, s]) => `<li><i class="${i}">${ik(i, 15, 2)}</i><div><b>${a}</b><small>${s}</small></div></li>`).join("")}</ol></section>`;
const DGM = [["mesaj", "WhatsApp"], ["not", "Not"], ["telefon", "Telefon"], ["gorev", "Görev"], ["belge", "Belge"], ["kalem", "Düzenle"]];
const RESIM = [["merdiven", "merdiven.jpg"], ["korkuluk", "korkuluk.jpg"], ["salon", "salon.jpg"]];
// Kart Özeti: bugünkü kayıt kartının bütün bilgileri (tablodaki 12 kolonun on ikisi), altı düğmesi, resim seçip WhatsApp'tan gönderme (2.5.4), Belgeler ve İşlem Geçmişi.
// YENİ olan yalnız görünüş: tutar şeridi, renkli durum, resimlerin küçük görüntüsü (bugün simge).
const kd = (i, a, k = "") => `<button type="button" class="${k}" aria-label="${a}" title="${a}">${ik(i, 14, 2)}</button>`;
const BELGE_ARAC = `<span class="ka">${kd("goz", "Önizle")}${kd("yazici", "Yazdır")}${kd("indir", "İndir")}${kd("cop", "Sil", "kr1")}</span>`, GECMIS_ARAC = `<span class="ka">${kd("kalem", "Düzelt")}${kd("carpi", "Sil", "kr1")}</span>`;
export function kartOzeti({ secili = 0, resim = false, belge = 2, gecmis = 3, arac = false } = {}) {
  const r = SATIR[0], y = Math.round(100 * r.ode / r.top);
  const al = [["Telefon", r.tel, "telefon"], ["Ürün", r.urun, "stok"], ["İlçe", r.ilce, "bina"], ["Sorumlu", r.sor, "kisi"], ["Sipariş Tarihi", r.sip, "taksit"], ["Teslim Tarihi", r.tes, "kamyon"]];
  const belgeler = resim ? `<section class="ek-n"><header><h3>Belgeler <em>4</em></h3>${secili ? `<span class="kz-s">${secili} Resim Seçili</span>` : ""}<button type="button">Yan Yana Gör</button><button type="button">${ik("arti", 14, 2.4)}Belge Ekle</button></header><ul class="kz-f">${RESIM.map(([k, a], n) => `<li${n < secili ? ' class="s"' : ""}>${foto(k)}<i>${n < secili ? ik("tik", 14, 3) : ""}</i>${arac ? `<button type="button" class="kz-u" aria-label="${a}: Önizle, Yazdır, İndir, Sil">${ik("uc", 15, 3)}</button>` : ""}<b>${a}</b></li>`).join("")}</ul><ul class="ek-b"><li>${ik("belge", 18)}<b>sozlesme.pdf</b>${arac ? BELGE_ARAC : "<span>18.12.2026</span>"}</li></ul></section>` : "";
  let e = ekler({ belge, gecmis }); if (arac) e = e.replace(/<\/small><\/div><\/li>/g, `</small></div>${GECMIS_ARAC}</li>`);
  return `<div class="ky-b"><span class="ky-av">${bas(r.mus)}</span><div><h2>${r.mus}</h2><p>${r.no} · Siparişler</p></div>${etiket(r.dur)}</div>
<div class="ky-i${secili ? " kz-i" : ""}">${DGM.map(([i, a]) => `<button type="button">${ik(i, 17)}<span>${a}${secili && a === "WhatsApp" ? ` (${secili} Resim)` : ""}</span></button>`).join("")}</div>
<div class="kz-p"><p><span><small>Toplam</small><b>${tl(r.top)}</b></span><span><small>Ödenen</small><b class="od1">${tl(r.ode)}</b></span><span><small>Kalan</small><b class="kl1">${tl(r.kal)}</b></span></p><i><u style="width:${y}%"></u></i></div>
<dl class="kz-d">${al.map(([a, v, i]) => `<div>${ik(i, 18)}<dt>${a}</dt><dd>${v}</dd></div>`).join("")}</dl>${resim ? belgeler + e.slice(e.indexOf('<section class="ek-n">', 10)) : e}`;
}
export const EK_CSS = `.ek-n{border-top:1px solid #e3ece7;padding-top:12px}.ek-n header{display:flex;align-items:center;gap:10px;min-height:28px;margin-bottom:4px}.ek-n h3{flex:1;white-space:nowrap;font-size:14px;font-weight:700}.ek-n h3 em{font-style:normal;font-weight:600;font-size:12.5px;color:#4f635a;background:#e8f0eb;border-radius:8px;padding:1px 7px;margin-left:4px}.ek-n header button{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border:1px solid #c6d9cf;background:#fff;border-radius:9px;font-size:12.5px;font-weight:600;color:#17563f}
.ek-b li{display:flex;align-items:center;gap:10px;padding:5px 0;font-size:13.5px}.ek-b b{flex:1;font-weight:500;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ek-b span{color:#5b6d66;font-size:12.5px;white-space:nowrap}.ek-b .ik{color:#a12f2f}
.ek-g li{display:flex;gap:10px;padding:5px 0;align-items:flex-start}.ek-g i{width:26px;height:26px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex:none;background:#f8ecd6;color:#7d5307;margin-top:2px}.ek-g i.telefon{background:#dff0e8;color:#17653a}.ek-g div{min-width:0;line-height:1.35}.ek-g b{display:block;font-weight:500;font-size:13.5px}.ek-g small{font-size:12px;color:#5b6d66}
.kz-p{background:#f3f8f5;border-radius:12px;padding:11px 14px 13px}.kz-p p{display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;gap:8px;margin-bottom:9px}.kz-p small{display:block;font-size:12.5px;color:#4b5f57}.kz-p b{font-size:18px;font-weight:700;color:#17342a;font-variant-numeric:tabular-nums}.kz-p b.od1{color:#17653a}.kz-p b.kl1{color:#a0400f}.kz-p i{display:block;height:8px;border-radius:4px;background:#d5e6dc;overflow:hidden}.kz-p u{display:block;height:8px;border-radius:4px;background:#2f9268}
.kz-d{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px}.kz-d div{position:relative;padding-left:29px;min-width:0}.kz-d .ik{position:absolute;left:0;top:9px;color:#4e8a72}.kz-d dt{font-size:12.5px;color:#5b6d66}.kz-d dd{font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kz-i{grid-template-columns:1.8fr 1fr 1fr}.kz-i button:first-child{background:#1f7d4a;border-color:#1f7d4a;color:#fff}.kz-i span{white-space:nowrap}
.kz-s{font-size:12.5px;font-weight:600;color:#17603a;white-space:nowrap}.ek-n header .kz-s+button{margin-left:0}.kz-f{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:5px 0 4px}.kz-f li{position:relative;min-width:0}.kz-f li>svg{display:block;width:100%;height:76px;border-radius:10px;border:1px solid #d5e2db}.kz-f li.s>svg{border:3px solid #1f7d4a}.kz-f i{position:absolute;top:6px;left:6px;width:20px;height:20px;border-radius:6px;background:#fff;box-shadow:0 0 0 1px #9fb5aa;display:flex;align-items:center;justify-content:center;color:#fff}.kz-f li.s i{background:#1f7d4a;box-shadow:none}.kz-f b{display:block;font-size:12.5px;font-weight:500;color:#40564c;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ka{display:inline-flex;gap:4px;flex:none}.ka button{width:26px;height:26px;border-radius:8px;border:1px solid #d5e2db;background:#fff;color:#40564c;display:inline-flex;align-items:center;justify-content:center;padding:0}.ek-b .ka .ik,.ka .ik{color:inherit}.ka .kr1{color:#a12f2f;border-color:#efd9d6}.ek-g .ka{margin-left:auto}.kz-f .kz-u{position:absolute;top:6px;right:6px;width:22px;height:20px;border:0;border-radius:6px;background:rgba(255,255,255,.94);color:#28473b;display:flex;align-items:center;justify-content:center;padding:0;box-shadow:0 0 0 1px rgba(20,60,45,.18)}
@media (max-width:1500px){.ky-i .ik,.kz-d .ik{display:none}.kz-d div{padding-left:0}.kz-p b{font-size:16px}.kz-p{padding:9px 12px 11px}}`;
