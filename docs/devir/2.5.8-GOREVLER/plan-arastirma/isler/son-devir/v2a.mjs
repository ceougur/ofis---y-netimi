// V2 / T1-9: vX ile devredilmiş dosya 2.5.7'de açılır, DÜZELTMESİZ Devri Yenile: devir kalemi kalkıyor / değişiyor mu? node v2a.mjs <etiket> <tohum,…> <cari>
process.env.HUKUK_LICENSE_URL="http://127.0.0.1:9";
const REPO="/home/user/ofis---y-netimi/test/";
const {default:assert}=await import("node:assert/strict");
const ikizAdimlari=await import(REPO+"fixtures/ikiz-255-ortak.mjs");const { MAYIS, OCAK, SUBAT, devret, gorunum, kos, sorgu } = ikizAdimlari;
const {bootVersion}=await import(REPO+"guvenilirlik/surumler.mjs");const {boot}=await import(REPO+"banka-210-ortak.mjs");const {yenileBaslat,bitir}=await import(REPO+"fixtures/d4c2-yenile-ortak.mjs");const {islemler}=await import(REPO+"fixtures/para-254-ortak.mjs");const {at}=await import(REPO+"fixtures/devir-d4b2-ortak.mjs");
const adli = (ad, f) => (...girdi) => Object.assign(f(...girdi), { ad: `${ad}(${girdi.map(x => JSON.stringify(x)).join(",")})` });
const [alis, borcKarti, borcYaz, cek, dagit, elleKart, fatura, faturaya, iade, kart, karsiliksiz, kartiKapat, karttan, odeme, parcaliFatura, supheli, supheliyiCoz, tahsilat, taksitIadesi, taksitVadesi, taksite, taksitliFatura] =
  ["alis", "borcKarti", "borcYaz", "cek", "dagit", "elleKart", "fatura", "faturaya", "iade", "kart", "karsiliksiz", "kartiKapat", "karttan", "odeme", "parcaliFatura", "supheli", "supheliyiCoz", "tahsilat", "taksitIadesi", "taksitVadesi", "taksite", "taksitliFatura"].map(ad => adli(ad, ikizAdimlari[ad]));
// mulberry32
const rastgele = tohum => {
  let a = tohum >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { r, sec: dizi => dizi[Math.floor(r() * dizi.length)], sans: p => r() < p };
};
/** Reddedilen adım iki dosyada da aynı biçimde reddedilmelidir (yanıt karşılaştırılır). */
const dene = adim => Object.assign([adim[0], async (p, o) => {
  try {
    await adim[1](p, o);
    (o.adimlar ||= []).push("tamam");
  } catch (error) {
    if (error?.code !== "ERR_ASSERTION" && !(error instanceof TypeError)) throw error;
    // Devirden önce kapanmış fatura devirli dosyada bağ hedefi değildir ("Kapatılacak Fatura"da yoktur): BİLİNEN SINIR (iş emri §9).
    (o.adimlar ||= []).push(/listesinde .* yok/.test(error.message) ? "listede yok" : `ret ${/"code":"([^"]+)"/.exec(error.message)?.[1] || /: (4\d\d) /.exec(error.message)?.[1] || error.message.slice(0, 120)}`);
  }
}], { ad: adim.ad });
const mahsup = adli("mahsup", (gun, satis, alisSirasi, tutar) => {
  const [gunu] = tahsilat(gun, 1);
  return ikizAdimlari.elle(gun, async (p, o) => p.mahsup(o.f[satis].arsiv || o.f[satis].id, "invoice", o.f[alisSirasi].arsiv || o.f[alisSirasi].id, tutar, gunu));
});

function hucre(z) {
  const { sec, sans } = z;
  const gun = (ay, a, b) => `${String(a + Math.floor(z.r() * (b - a + 1))).padStart(2, "0")}.${ay}`;
  const tutar = () => sec([50, 100, 150, 200, 250, 300, 400, 500]);
  const vade = () => sec(["20.12", "10.01", "25.01", "10.02", "10.03", "10.04"]);
  const adim = [];
  let f = 0;
  let k = 0;
  let c = 0;
  const ekle = a => adim.push(dene(a));
  for (let n = 1 + Math.floor(z.r() * 3); n > 0; n -= 1) {
    const tur = sec(["fatura", "parcali", "borc", "taksitli", "fatura"]);
    if (tur === "fatura") { ekle(fatura(gun("11", 2, 28), tutar(), vade())); f += 1; }
    if (tur === "parcali") { ekle(parcaliFatura(gun("11", 2, 28), sec([200, 300, 400]), vade())); f += 1; }
    if (tur === "borc") ekle(borcYaz(gun("11", 2, 28), tutar(), vade()));
    if (tur === "taksitli" && !k) { ekle(taksitliFatura(gun("11", 2, 28), sec([300, 600]), 3, sec(["10.12", "10.01"]))); f += 1; k += 1; }
  }
  if (sans(0.6)) {
    const g1 = gun("12", 1, 9);
    ekle(sec([() => kart(g1, sec([2, 3, 4]), sec([100, 150, 300]), sec(["20.12", "10.01", "01.02"])), () => elleKart(g1, 600, [["10.02", 200], ["10.03", 200]]), () => borcKarti(g1, g1, sec([200, 300, 400]), sec([2, 3]), sec(["20.12", "10.01"]))])());
    k += 1;
  }
  for (let n = Math.floor(z.r() * 4); n > 0; n -= 1) ekle(sec([() => tahsilat(gun("12", 1, 28), tutar()), () => (k ? taksite(gun("12", 10, 28), 0, sec([1, 2, 3]), sec([50, 100, 150, 300])) : tahsilat(gun("12", 1, 28), tutar())), () => (k ? karttan(gun("12", 10, 28), k - 1, sec([50, 100, 200])) : odeme(gun("12", 1, 28), 50)), () => (f ? faturaya(gun("12", 1, 28), 0, sec([50, 100])) : tahsilat(gun("12", 1, 28), tutar()))])());
  if (sans(0.25)) { ekle(cek(gun("12", 1, 20), sec([100, 200, 300]), sec(["28.12", "15.01"]))); c += 1; }
  if (f && sans(0.25)) ekle(iade(gun("12", 10, 28), 0, sec([50, 100])));
  if (sans(0.12)) { ekle(alis(gun("12", 1, 20), tutar(), vade())); f += 1; if (f > 1 && sans(0.5)) ekle(mahsup("22.12", 0, f - 1, 50)); }
  if (sans(0.25)) ekle(supheli(gun("12", 20, 28), sec([50, 100, 200, 300])));
  if (sans(0.1)) ekle(supheli(gun("12", 29, 30), sec([50, 100])));
  if (k && sans(0.08)) ekle(kartiKapat("30.12", 0));
  // Yeni yıl.
  for (let n = Math.floor(z.r() * 4); n > 0; n -= 1) {
    const ay = sec(["01", "02"]);
    const gn = ay === "01" ? gun("01", 6, 19) : gun("02", 1, 19);
    const kartli = k ? [() => taksite(gn, k - 1, sec([1, 2, 3]), sec([50, 100, 200])), () => karttan(gn, 0, sec([50, 100, 300])), () => taksitIadesi(gn, k - 1, 50), () => dagit(gn, k - 1, sec([1, 2, 4]), sec(["10.02", "10.04"])), () => taksitVadesi(gn, 0, 2, sec(["10.06", "15.01"])), () => kartiKapat(gn, k - 1)] : [];
    const belgeli = f ? [() => faturaya(gn, 0, sec([50, 100, 200])), () => iade(gn, 0, sec([50, 100, 200]))] : [];
    const cekli = c ? [() => karsiliksiz(gn, 0)] : [];
    ekle(sec([() => tahsilat(gn, tutar()), () => odeme(gn, 50), () => alis(gn, tutar(), "10.03"), () => fatura(gn, tutar(), "10.03"), () => borcYaz(gn, tutar()), () => supheli(gn, sec([50, 100])), () => supheliyiCoz(gn), ...kartli, ...kartli, ...belgeli, ...belgeli, ...cekli, ...cekli])());
  }
  return { adim };
}

const {mkdtempSync}=await import("node:fs");const [surum,tohumlar,cari]=process.argv.slice(2);const j=JSON.stringify;
for(const tohum of tohumlar.split(",").map(Number)){const z=rastgele(tohum);const hucreler=Object.fromEntries(Array.from({length:Number(cari)},(_,i)=>[`C${i}`,hucre(z)]));
 try{ await kos({devirli:true,hucreler,okumalar:[SUBAT],raporlu:false,mutabakat:false,bootIle:async({now})=>{const kok=mkdtempSync(process.env.TMPDIR+"/v2a-");const dataDir=kok+"/data",backupDir=kok+"/backups";const v=await bootVersion(surum,{dataDir,backupDir,now,env:{HUKUK_LICENSE_URL:"http://127.0.0.1:9"}});return {api:await v.login(),server:{dataDir,backupDir,app:v.app,close:()=>v.close()}};},
  sonra:async({O,side,company,dosya,s})=>{const adlar=Object.fromEntries(Object.entries(O).map(([k,o])=>[o.C,k]));await side.server.close();side.server.close=async()=>{};
   const y=await boot({dataDir:side.server.dataDir,backupDir:side.server.backupDir,now:s.now});try{const p=islemler(y.api,company);
   const kal=()=>new Map(sorgu(dosya,"SELECT id, account_id AS C, amount, note FROM account_entries WHERE devir_run <> '' AND id LIKE 'devir-____-kalem-%'").map(r=>[r.id,r]));
   const bak=async()=>{const out={};for(const [k,o] of Object.entries(O))out[k]=await p.oku(o.C);return out;};
   const a=kal(),b0=await bak();const job=await yenileBaslat(y.api,company);const b=await bitir(y.api,job);const c=kal(),b1=await bak();
   const kalkan=[...a.values()].filter(r=>!c.has(r.id)),yeni=[...c.values()].filter(r=>!a.has(r.id)),deg=[...a.values()].filter(r=>c.has(r.id)&&c.get(r.id).amount!==r.amount);
   console.log(surum,"tohum",tohum,"cari",cari,"kalem",a.size,"Yenile",b.state,(b.nedenler||[]).filter(x=>!x.ozet).map(x=>x.neOldu).join("|").slice(0,300),"KALKAN",kalkan.length,"yeni",yeni.length,"tutarı değişen",deg.length,"sayısı değişen cari",Object.keys(b0).filter(k=>j(b0[k])!==j(b1[k])).length);
   for(const r of kalkan.slice(0,5))console.log("   kalkan",adlar[r.C],r.id.slice(0,40),r.amount,r.note,j(hucreler[adlar[r.C]].adim.map(x=>x.ad)).slice(0,500));
   for(const k of Object.keys(b0).filter(k=>j(b0[k])!==j(b1[k])).slice(0,4))console.log("   sayı",k,j(b0[k]),"→",j(b1[k]),j(hucreler[k].adim.map(x=>x.ad)).slice(0,500));
   }finally{await y.server.close();}}});
 }catch(e){console.log(surum,tohum,"HATA",String(e.message).slice(0,600));}}
process.exit(0);
