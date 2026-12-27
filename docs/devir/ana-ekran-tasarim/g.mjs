// Seçilen tasarımda kullanıcı menüsü AÇIK (kullanıcı, 26.12.2026). Kalemler, adları ve sırası bugünkü programdaki gibi (hof-workspace.js renderUser, hof-getting-started.js renderMenuEntry).
import { ik } from "./ortak.mjs"; import * as E from "./e.mjs";
export const ad = "B · Kullanıcı Menüsü Açık"; export const sinif = "b e"; export const uyarla = E.uyarla;
const sv = d => `<svg class="ik" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const kilit = sv('<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2"/>');
const yonetim = sv('<path d="M12 3l7.5 3v5.2c0 4.6-3.1 8-7.5 9.8-4.4-1.8-7.5-5.2-7.5-9.8V6z"/><path d="M9 12l2.2 2.2L15.3 10"/>');
const bayrak = sv('<path d="M5.5 21V4M5.5 4.5h11.8l-2.4 4 2.4 4H5.5"/>');
export const css = E.css + `
.kok.e{position:relative}.e .ry .us0{color:#fff}.e .ry .us0 .kk{box-shadow:0 0 0 2px #142b25,0 0 0 4px #f0cf86}
.e .km{position:absolute;left:112px;bottom:12px;width:264px;background:#fff;color:#142b25;border:1px solid #cddcd4;border-radius:16px;box-shadow:0 24px 48px -14px rgba(8,28,22,.5);padding:8px;z-index:9}
.e .km-u{display:flex;align-items:center;gap:11px;padding:8px 10px 12px;margin-bottom:6px;border-bottom:1px solid #e1ebe5}.e .km-u .kk{display:flex;align-items:center;justify-content:center;flex:none;width:40px;height:40px;border-radius:12px;background:#1f6b4f;color:#fff;font-weight:700;font-size:14px;margin:0}
.e .km-u b{display:block;font-size:15px;line-height:19px;font-weight:700}.e .km-u small{font-size:13px;line-height:17px;color:#4f635a}
.e .km button{display:flex;align-items:center;gap:12px;width:100%;height:42px;padding:0 12px;border:0;border-radius:10px;background:transparent;color:#142b25;font-size:15px;font-weight:600;text-align:left}.e .km button .ik{color:#1f6b4f}
.e .km button.o{background:#eaf4ee}.e .km hr{border:0;border-top:1px solid #e1ebe5;margin:6px 0}.e .km .ck,.e .km .ck .ik{color:#a83232}
`;
const menuAcik = `<div class="km" role="menu" aria-label="Kullanıcı"><div class="km-u"><span class="kk">OY</span><span><b>Ofis yöneticisi</b><small>Yönetici</small></span></div><button type="button" role="menuitem">${ik("kisi", 19)}Profil</button><button type="button" role="menuitem">${kilit}Parola</button><button type="button" role="menuitem">${yonetim}Yönetim</button><button type="button" role="menuitem">${bayrak}Başlarken</button><hr><button type="button" role="menuitem" class="ck">${ik("cikis", 19)}Çıkış</button></div>`;
export const govde = () => E.govde() + menuAcik;
