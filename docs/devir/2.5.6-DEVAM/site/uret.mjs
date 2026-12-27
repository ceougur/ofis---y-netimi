// Ana sayfadaki temsili program görüntüsü: 2.5.6'nın yeni ana ekranı. İsim ve rakamlar uydurmadır.
import fs from "node:fs";
const S = "/home/user/destekofis/web", src = fs.readFileSync("/home/user/ofis---y-netimi/docs/devir/ana-ekran-tasarim/ortak.mjs", "utf8");
const I = eval("(" + src.slice(src.indexOf("const I = {") + 10, src.indexOf("\n};", src.indexOf("const I = {")) + 2) + ")");
const sade = s => s.replace(/(\d*\.\d*?)0+(?=\D|$)/g, (m, a) => a.endsWith(".") ? a.slice(0, -1) || "0" : a);
const nav = [["gorev","Görevler"],["cari","Cari"],["kasa","Kasa"],["stok","Stok",3],["fatura","Fatura",7],["cek","Çek / Senet"],["taksit","Taksitler",3],["banka","Banka"],["rapor","Raporlar"]];
const kutu = [["kasa","Nakit Kasa","₺295.950","Bugün giren 12.500","Bugün çıkan 3.400"],["banka","Gerçek Banka","₺449.450","Bugün giren 28.000","2 banka hesabı"],["cari","Toplam Alacak","₺563.240","Cari 455.240","Çek 108.000","gir"],["borc","Toplam Borç","₺173.110","Cari 120.110","Çek 53.000","cik"],
  ["fatura","Fatura","₺292.800","Açık satış faturası","129.000 gecikmiş"],["cek","Çek / Senet","5 Adet","Eldeki 3","Verilen 2"],["taksit","Taksitler","₺24.000","3 taksit gecikmiş","Bugün 1 taksit"],["stok","Kritik Stok","3 ürün","6 üründen 3'ü","alt sınırın altında"]];
const satir = [["2026/118","Ayşe Demir","Merdiven",68500,17000,"Montajda","t"],["2026/119","Mehmet Kaya","Çocuk Odası",18500,14000,"Üretimde","m"],["2026/120","Zeynep Arslan","Kapı Takımı",41000,41000,"Teslim Edildi","y"],["2026/121","Emre Şahin","Vestiyer",18500,4500,"Ölçü Alındı","c"],
  ["2026/122","Fatma Yıldız","Kitaplık",128000,128000,"Teslim Edildi","y"],["2026/123","Burak Çelik","Mutfak Dolabı",24000,18000,"Montajda","t"],["2026/124","Elif Aydın","Ofis Masası",128000,64000,"Üretimde","m"],["2026/125","Hakan Koç","Gardırop",41000,10000,"Ölçü Alındı","c"]];
const tl = n => n.toLocaleString("tr-TR"), adlar = new Set([...nav.map(n => n[0]), "gir","cik","ara","zil","arti","asagi","tablo","rapor","bina"]);
const ik = (n, c = "") => `<svg${c ? ` class="${c}"` : ""}><use href="#pm-${n}"/></svg>`;
const oran = (a, b) => Math.round(100 * a / b / 5) * 5; // stil dosyasındaki 5'lik basamaklar
for (const s of satir) if (s[4] > s[3]) throw new Error("ödenen > toplam");
const html = `        <!-- ÜRÜN GÖRSELİ (HTML ile çizilmiş temsili ekran; 2.5.6'nın ana ekranı, isim ve rakamlar uydurma) -->
        <div class="mock" role="img" aria-label="Destek Ofis ana ekranının temsili görünümü: solda modüller, üstte kasa, banka, alacak ve borç gibi renkli özet kutuları, ortada sipariş tablosu, sağda seçili kaydın kart özeti">
          <svg class="pm-defs" aria-hidden="true">${[...adlar].map(n => `<symbol id="pm-${n}" viewBox="0 0 24 24">${sade(I[n])}</symbol>`).join("")}</svg>
          <div class="mock-bar"><span></span><span></span><span></span><div class="mock-url">http://ofis-server:5123</div></div>
          <div class="pm">
            <div class="pm-nav">
              <div class="pm-logo"><b>Destek</b><i>Ofis</i></div>
${nav.map(([k, ad, r]) => `              <div><span class="pm-i pm-${k}">${ik(k)}${r ? `<em>${r}</em>` : ""}</span>${ad}</div>`).join("\n")}
            </div>
            <div class="pm-top">
              <div class="pm-sirket">${ik("bina")}001 · Şirket 1${ik("asagi")}</div>
              <div class="pm-ara">${ik("ara")}Sayfa, işlem, rapor ara…</div>
              <div class="pm-btn">${ik("rapor")}Rapor Al</div>
              <div class="pm-btn pm-yeni">${ik("arti")}Yeni</div>
              <div class="pm-btn pm-zil">${ik("zil")}</div>
            </div>
            <div class="pm-kutular">
${kutu.map(([k, ad, d, a, b, w]) => `              <div class="pm-${k}"><b>${ad}</b><strong>${d}</strong><small>${a}</small><small>${b}</small>${ik(w || k)}</div>`).join("\n")}
            </div>
            <div class="pm-ana">
              <div class="pm-tablo">
                <div class="pm-sekme"><span class="pm-sayfa">${ik("tablo")}siparis-takip${ik("asagi")}</span><b>Siparişler <i>44</i></b><span>Teklifler <i>17</i></span><span>Servis <i>9</i></span><em>${ik("arti")}Yeni Kayıt</em></div>
                <div class="pm-tr pm-th"><span>Dosya No</span><span>Müşteri</span><span>Ürün</span><span>Toplam</span><span>Ödenen</span><span>Kalan</span><span>Durum</span></div>
${satir.map(([no, ad, ur, t, o, d, r], i) => `                <div class="pm-tr${i ? "" : " pm-sec"}"><span>${no}</span><span>${ad}</span><span>${ur}</span><span>${tl(t)}</span><span class="pm-od pm-o${oran(o, t)}">${tl(o)}</span><span>${tl(t - o)}</span><span><i class="pm-d pm-d-${r}">${d}</i></span></div>`).join("\n")}
                <div class="pm-alt">1–8 / 44 kayıt</div>
              </div>
              <div class="pm-kart">
                <div class="pm-ks"><b>Kart Özeti</b><span>Bugün 3</span><span>Görevler 2</span></div>
                <div class="pm-kb"><div><strong>Ayşe Demir</strong><small>2026/118 · Siparişler</small></div><i class="pm-d pm-d-t">Montajda</i></div>
                <div class="pm-kd"><span class="pm-wa">WhatsApp</span><span>Not</span><span>Telefon</span><span>Görev</span><span>Belge</span><span>Düzenle</span></div>
                <div class="pm-kp"><div><small>Toplam</small><b>68.500</b></div><div><small>Ödenen</small><b>17.000</b></div><div><small>Kalan</small><b>51.500</b></div><u></u></div>
                <div class="pm-ka"><div><small>Ürün</small><b>Merdiven</b></div><div><small>İlçe</small><b>Üsküdar</b></div><div><small>Sorumlu</small><b>Yusuf</b></div><div><small>Belgeler</small><b>3 dosya</b></div></div>
              </div>
            </div>
          </div>
        </div>
`;
const css = `/* ---------- Ürün görseli (2.5.6 ana ekranı; program gibi iki temada da aynı renkler) ---------- */
.mock {
  width: 100%; max-width: 1160px; margin-top: 56px; text-align: left;
  border-radius: var(--radius-lg); border: 1px solid var(--border); background: var(--surface);
  box-shadow: var(--shadow-lg); overflow: hidden;
}
.mock-bar { display: flex; align-items: center; gap: 7px; padding: 12px 16px; border-bottom: 1px solid var(--border); background: var(--surface-2); }
.mock-bar > span { width: 11px; height: 11px; border-radius: 50%; background: var(--border); }
.mock-bar > span:nth-child(1) { background: #f87171; }
.mock-bar > span:nth-child(2) { background: #fbbf24; }
.mock-bar > span:nth-child(3) { background: #34d399; }
.mock-url { margin-left: 12px; padding: 4px 12px; border-radius: 8px; background: var(--bg-soft); color: var(--faint); font-size: 13px; }
.pm-defs { position: absolute; width: 0; height: 0; }
.pm {
  display: grid; grid-template-columns: 88px minmax(0, 1fr); grid-template-rows: auto auto 1fr; line-height: 1.35;
  grid-template-areas: "nav top" "nav kutu" "nav ana"; background: #112b24; color: #142b25; font-size: 13px; cursor: default;
}
.pm svg { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.pm i, .pm em, .pm u { font-style: normal; text-decoration: none; }
.pm-nav { grid-area: nav; padding: 12px 4px; display: flex; flex-direction: column; gap: 8px; color: #e6f0eb; font-size: 11.5px; text-align: center; }
.pm-nav > div { display: flex; flex-direction: column; align-items: center; gap: 3px; white-space: nowrap; }
.pm-nav .pm-logo { gap: 0; padding-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,.16); margin: 0 10px 2px; font-size: 15px; line-height: 1.1; font-weight: 700; }
.pm-logo i { color: #f0c673; }
.pm-i { position: relative; width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; color: #fff; }
.pm-i em { position: absolute; top: -5px; right: -11px; min-width: 17px; padding: 0 4px; border-radius: 9px; background: #f0c673; color: #33260a; font-size: 10.5px; font-weight: 700; line-height: 16px; }
.pm-gorev { background: #2b66c9; } .pm-cari { background: #1d7650; } .pm-kasa { background: #9c620c; }
.pm-stok { background: #b04a1b; } .pm-fatura { background: #6a48c0; } .pm-cek { background: #b03a68; }
.pm-taksit { background: #4353b5; } .pm-banka { background: #1f5f93; } .pm-rapor { background: #2f6470; } .pm-borc { background: #9a3535; }
.pm-top { grid-area: top; display: flex; align-items: center; gap: 8px; padding: 12px 12px 10px 0; color: #e6f0eb; font-weight: 600; white-space: nowrap; }
.pm-sirket, .pm-btn { display: flex; align-items: center; gap: 7px; height: 36px; padding: 0 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,.2); }
.pm-sirket { background: rgba(255,255,255,.08); }
.pm-ara { display: flex; align-items: center; gap: 8px; width: 250px; height: 36px; margin-left: auto; padding: 0 12px; border-radius: 10px; background: #fff; color: #55675f; font-weight: 400; }
.pm-yeni { background: #f0c673; border-color: #f0c673; color: #2c2209; }
.pm-zil { padding: 0 9px; }
.pm-kutular { grid-area: kutu; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 7px; padding: 0 12px 14px 0; }
.pm-kutular > div { position: relative; overflow: hidden; padding: 9px 10px 10px; border-radius: 11px; border: 1px solid rgba(255,255,255,.2); color: #fff; display: flex; flex-direction: column; }
.pm-kutular b { font-size: 12.5px; font-weight: 600; white-space: nowrap; }
.pm-kutular strong { margin: 3px 0 2px; font-size: 18px; letter-spacing: -.02em; white-space: nowrap; }
.pm-kutular small { position: relative; z-index: 1; font-size: 11px; line-height: 1.35; }
.pm-kutular svg { position: absolute; right: -5px; bottom: -7px; width: 42px; height: 42px; opacity: .2; stroke-width: 1.5; }
.pm-ana { grid-area: ana; display: grid; grid-template-columns: minmax(0, 1fr) 262px; gap: 10px; padding: 10px; background: #eff4f1; border-top-left-radius: 18px; }
.pm-tablo, .pm-kart { min-width: 0; background: #fff; border: 1px solid #dbe6e0; border-radius: 14px; overflow: hidden; }
.pm-sekme { display: flex; align-items: center; gap: 16px; padding: 0 10px; height: 50px; color: #40564c; white-space: nowrap; }
.pm-sekme i { font-size: 12px; font-weight: 500; }
.pm-sekme b { align-self: stretch; display: flex; align-items: center; gap: 5px; color: #17603f; box-shadow: inset 0 -3px 0 #1f6a50; }
.pm-sayfa, .pm-sekme em { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px; border-radius: 9px; font-weight: 600; }
.pm-sayfa { background: #e9f3ee; border: 1px solid #cfe2d8; color: #1b5a42; }
.pm-sekme em { margin-left: auto; background: #1f6a50; color: #fff; }
.pm-tr { display: grid; grid-template-columns: .85fr 1.2fr 1.15fr .8fr .8fr .8fr 1.1fr; align-items: center; height: 37px; padding: 0 12px; border-top: 1px solid #e8efeb; }
.pm-tr > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 8px; }
.pm-tr > span:nth-child(1) { font-weight: 700; }
.pm-tr > span:nth-child(n+4):nth-child(-n+6) { text-align: right; padding-right: 14px; font-variant-numeric: tabular-nums; }
.pm-tr > span:nth-child(6) { font-weight: 700; }
.pm-tr.pm-th { height: 32px; background: #f1f6f3; color: #4d6159; font-size: 12px; }
.pm-tr.pm-th > span { font-weight: 600; }
.pm-tr.pm-sec { background: #e2f0e8; box-shadow: inset 3px 0 0 #1f6a50; }
.pm-tr .pm-od { position: relative; line-height: 25px; }
.pm-od::before, .pm-od::after { content: ""; position: absolute; left: 8px; bottom: 0; height: 3px; border-radius: 2px; width: calc(100% - 22px); background: #d8e6de; }
.pm-od::after { background: #2f9268; }
${[...new Set(satir.map(s => oran(s[4], s[3])))].filter(o => o < 100).sort((a, b) => a - b).map(o => `.pm-o${o}::after { width: calc((100% - 22px) * ${o / 100}); }`).join(" ")}
.pm-d { display: inline-block; padding: 2px 9px; border-radius: 7px; font-size: 12px; font-weight: 600; white-space: nowrap; }
.pm-d-y { background: #dcf2e4; color: #17653a; } .pm-d-t { background: #fae5da; color: #8f3c14; } .pm-d-m { background: #eae1fa; color: #5c38a3; } .pm-d-c { background: #d7f0f0; color: #0a6262; }
.pm-alt { padding: 9px 14px; border-top: 1px solid #dbe6e0; background: #f8fbf9; color: #4d6159; font-size: 12px; text-align: right; }
.pm-ks { display: flex; gap: 16px; align-items: center; height: 50px; padding: 0 14px; border-bottom: 1px solid #e3ece7; color: #40564c; white-space: nowrap; }
.pm-ks b { align-self: stretch; display: flex; align-items: center; color: #17603f; box-shadow: inset 0 -3px 0 #1f6a50; }
.pm-kb { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 14px 14px 10px; }
.pm-kb strong { display: block; font-size: 17px; line-height: 1.2; }
.pm-kart small { color: #55675f; font-size: 12px; }
.pm-kd { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 0 14px; }
.pm-kd span { height: 31px; display: grid; place-items: center; border: 1px solid #d5e2db; border-radius: 9px; font-size: 12px; font-weight: 600; }
.pm-kd .pm-wa { background: #1f7d4a; border-color: #1f7d4a; color: #fff; }
.pm-kp { display: grid; grid-template-columns: repeat(3, auto); justify-content: space-between; margin: 12px 14px; padding: 10px 12px 12px; border-radius: 11px; background: #f1f7f4; }
.pm-kp b { display: block; font-size: 15px; } .pm-kp div:nth-child(2) b { color: #17653a; } .pm-kp div:nth-child(3) b { color: #9a3d14; }
.pm-kp u { grid-column: 1 / -1; height: 5px; margin-top: 8px; border-radius: 3px; background: linear-gradient(90deg, #2f9268 25%, #d8e6de 25%); }
.pm-ka { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 12px; padding: 0 14px 14px; }
.pm-ka small, .pm-ka b { display: block; }

@media (max-width: 1080px) {
  .pm-kutular { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .pm-ana { grid-template-columns: minmax(0, 1fr); }
  .pm-kart { display: none; }
}
@media (max-width: 720px) {
  .mock-url { display: none; }
  .pm { grid-template-columns: minmax(0, 1fr); grid-template-areas: "top" "kutu" "ana"; }
  .pm-nav, .pm-ara, .pm-top .pm-btn:not(.pm-yeni), .pm-sekme span:nth-of-type(n+2), .pm-tr:nth-of-type(n+8), .pm-alt { display: none; }
  .pm-top { padding: 12px; justify-content: space-between; }
  .pm-kutular { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 0 12px 12px; }
  .pm-kutular > div:nth-child(n+5) { display: none; }
  .pm-ana { padding: 8px; border-top-right-radius: 18px; }
  .pm-sekme em { display: none; }
  .pm-tr { grid-template-columns: minmax(0, 1.2fr) minmax(0, .8fr) auto; }
  .pm-tr > span:nth-child(7) { width: 106px; }
  .pm-tr > span:nth-child(1), .pm-tr > span:nth-child(3), .pm-tr > span:nth-child(4), .pm-tr > span:nth-child(5) { display: none; }
  .pm-tr > span:nth-child(7) { padding-right: 0; }
}
`;
let h = fs.readFileSync(S + "/index.html", "utf8"), c = fs.readFileSync(S + "/assets/style.css", "utf8");
const ha = h.indexOf("        <!-- ÜRÜN GÖRSELİ"), hb = h.indexOf("      </div>\n    </section>", ha); if (ha < 0 || hb < 0) throw 1;
h = h.slice(0, ha) + html + h.slice(hb);
const ca = c.indexOf("/* ---------- Ürün görseli"), cs = c.indexOf("/* ----------", ca + 20); if (ca < 0 || cs < 0) throw 2;
if (process.argv[2] === "goster") { console.log(c.slice(ca, cs).slice(-900)); process.exit(); }
c = c.slice(0, ca) + css + "\n" + c.slice(cs);
fs.writeFileSync(S + "/index.html", h); fs.writeFileSync(S + "/assets/style.css", c);
