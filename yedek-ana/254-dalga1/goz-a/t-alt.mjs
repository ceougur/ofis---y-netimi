// "Sekme › Alt Tablo"lu TEK Excel sekmesi: kutuda kaç düğme var, HOF.tabLabels() ne döndürüyor, iş emrindeki CSS kutuyu gizler mi?
import { bolum, hucre, bitir, yukle, gun, gorunum } from "../tablo/ortak.mjs";
import { tarayici, ac } from "../tablo/ekran-ortak.mjs";
const B=["TARİH","AD SOYAD","TUTAR"], sat=(x,n)=>Array.from({length:n},(_,i)=>[gun(-i),`Örnek ${x}${i}`,`${i+1}00,00`]); const br=await tarayici();
const CSS="body:not(.hof-free-mode) .category-bar:not(:has(> .category-tabs:not(.hof-category-tabs) > .category-tab ~ .category-tab)) { display: none; }";
const bak=async(a,sv)=>{ const v=await gorunum(a), p=await ac(br,sv.base); const o=()=>p.evaluate(()=>({etiket:HOF.tabLabels?.(), paket:[...document.querySelectorAll(".category-bar > .category-tabs:not(.hof-category-tabs) > .category-tab")].map(n=>n.title||n.textContent.trim()), alt:[...document.querySelectorAll(".hof-category-tabs .category-tab")].map(n=>n.textContent.trim()), boy:Math.round(document.querySelector(".category-bar")?.getBoundingClientRect().height||0), kalem:document.querySelectorAll("#hof-tab-edit").length})); const x=await o(); await p.addStyleTag({content:CSS}); const y=await o(); return {sekme:[...new Set(v.rows.map(r=>r.__sheet))],once:x,cssSonra:y.boy}; };
await bolum(["iki"], async (a,sv)=>{ await yukle(a,{TAKİP:[["ÖNEMLİ İCRA"],B,...sat("A",3),[],["SIRADAN İCRA"],B,...sat("B",3)]}); hucre("iki","tek sekme, iki alt tablo","-",await bak(a,sv)); });
await br.close(); bitir([]);
