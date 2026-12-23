# Deneme uygulaması (yalnız kabul betiklerinin yeşil olabildiğini görmek için; teslim edilen kod DEĞİL). Kullanım: python3 -I proto-uygula.py <program kökü>
import sys,re
K=sys.argv[1].rstrip('/')+'/'
def d(yol,ciftler):
    t=open(K+yol,encoding='utf8').read()
    for a,b in ciftler:
        n=t.count(a)
        if n!=1: raise SystemExit(f'{yol}: {n} kez: {a[:90]}')
        t=t.replace(a,b)
    open(K+yol,'w',encoding='utf8').write(t)
W='server/routes/workspace.mjs'
t=open(K+W,encoding='utf8').read()
t=t.replace('changed(user, "source", { column: result.name })','changed(user, "records", { column: result.name })').replace('changed(user, "source", { column })','changed(user, "records", { column })').replace('changed(user, "source", { column: result.column })','changed(user, "records", { column: result.column })')
t=t.replace('t.due_date, t.created_at DESC LIMIT 500`, status, status);\n    ok(res, mine ? rows.filter(row => assignedTo(user, row)) : visibleTasks(user, rows));','t.due_date, t.created_at DESC`, status, status);\n    const own = mine ? rows.filter(row => assignedTo(user, row)) : given ? rows.filter(row => row.actorId === user.id) : visibleTasks(user, rows);\n    ok(res, own.slice(0, 500));')
t=t.replace('    const mine = url.searchParams.get("mine") === "1";\n    const rows = store.all(`SELECT t.id','    const mine = url.searchParams.get("mine") === "1";\n    const given = url.searchParams.get("given") === "1";\n    const rows = store.all(`SELECT t.id')
assert 'given ?' in t and 'const given' in t
open(K+W,'w',encoding='utf8').write(t)
d('client/assets/hof-workspace.js',[
 ('`status=${view === "given" ? "open" : view}`','view === "given" ? "status=open&given=1" : `status=${view}`'),
 ('const tasks = view === "given" ? rows.filter(task => task.actorId === HOF.user.id) : rows;','const tasks = rows;'),
 ('${task.caseKey ? ` · ${esc(HOF.vocab.record)} ${esc(task.caseKey)}` : ""}','${task.caseKey ? ` · ${esc([HOF.vocab.record, taskRecord(task.caseKey)].filter(Boolean).join(" "))}` : ""}'),
 ('  async function openTasks(initial','  const taskRecord = key => {\n    if (!String(key).startsWith("satir:")) return key;\n    const row = (HOF.data?.rows || []).find(item => item.__hofKey === key);\n    return row ? HOF.plans.recordLabel(row) : "";\n  };\n  async function openTasks(initial'),
 ('  const phoneAfterPlus = (text, start) => {','  const phoneAfterPlus = (text, start) => {\n    const sifir = /^([^\\S\\r\\n]*\\(?[1-9]\\d{0,2}\\)?[^\\S\\r\\n]*)\\(0\\)/.exec(text.slice(start));\n    if (sifir) {\n      const at = start + sifir[1].length;\n      text = `${text.slice(0, at)}   ${text.slice(at + 3)}`;\n    }'),
])
d('client/assets/hof-doc-share.js',[
 ('const metin = String(yazi ?? "").trim();\n    const eksik','const metin = String(yazi ?? "").trim().replace(/^((?:\\+|00)[\\s(]*[1-9]\\d{0,2}\\)?\\s*)\\(0\\)/, "$1");\n    const eksik'),
 ('fiyat|maaş|maliyet|tl|₺','fiyat|maaş|maliyet|depozito|tl|₺'),
])
d('server/lib/whatsapp/alici.mjs',[('find(part => /\\d/.test(part)) || "";','find(part => /\\d/.test(part))?.replace(/^([^\\d+]*(?:\\+|00)[\\s(]*[1-9]\\d{0,2}\\)?\\s*)\\(0\\)/, "$1") || "";')])
d('server/lib/period.mjs',[("`Düzeltmeyi yapın; sonra aynı yerden kilidi yeniden ${dayText(lock)} gününe alın ve Bitir'e basın`","\"Düzeltmeyi yapın ve Bitir'e basın; Bitir, kilidi oturumdan önceki gününe kendisi geri alır\"")])
d('client/assets/hof-devir.js',[
 ('bir gün öncesine alın; düzeltmeden sonra yeniden ${kilitGunu(asil)} gününe alın. Çalışma','bir gün öncesine alın. Düzeltme bitince Bitir, kilidi yeniden ${kilitGunu(asil)} gününe alır. Çalışma'),
 ('  if (!YONETIMDE) {\n    document.addEventListener("click", event => {\n      const button = event.target.closest?.("[data-devir-git]");\n      if (button && !button.disabled) nereyeGit(button.dataset.devirGit, button.dataset.devirKayit || "");\n    });\n  }','  document.addEventListener("click", event => {\n    const button = event.target.closest?.(YONETIMDE ? "[data-devir-bakim] [data-devir-git]" : "[data-devir-git]");\n    if (button && !button.disabled) nereyeGit(button.dataset.devirGit, button.dataset.devirKayit || "");\n  });'),
 ('    if (url) window.open(url, "_blank", "noopener");\n  }\n  document.addEventListener','    if (YONETIMDE && HOF.companyId) url = url.replace(/^\\/admin\\.html(?=#|$)/, `/admin.html?sirket=${encodeURIComponent(HOF.companyId)}`);\n    if (url) window.open(url, "_blank", "noopener");\n  }\n  document.addEventListener'),
 ('function iletiHtml(ileti, { sira = 0 } = {})','function iletiHtml(ileti, { sira = 0, nedenAdi = "" } = {})'),
 ('${satir(uyari ? "Neden Önemli" : "Neden Duruyor",','${satir(nedenAdi || (uyari ? "Neden Önemli" : "Neden Duruyor"),'),
 ('(j.nedenler || []).map(item => D5.iletiHtml({ ...item, seviye: "durdurur" })).join("")','(j.nedenler || []).map(item => D5.iletiHtml({ ...item, seviye: "durdurur" }, vazgec ? { nedenAdi: "Açıklama" } : {})).join("")'),
 ('class="hof-devir-nedenler is-${tur}"','class="hof-devir-nedenler is-${tur}${list.length || ozet.length ? "" : " is-bos"}"'),
])
d('client/assets/hof-devir.css',[('.hof-devir-nedenler.is-durdurur .hof-devir-sayi {','.hof-devir-sonuc-kart > .adm-actions { margin-top: 12px; }\n.hof-devir-nedenler.is-durdurur:not(.is-bos) .hof-devir-sayi {')])
d('client/assets/hof-ui.css',[('.hof-cash-add {\n  display: flex;\n  gap: 6px;\n}','.hof-cash-add {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n.hof-cash-add .hof-button {\n  white-space: nowrap;\n}')])
d('client/assets/hof-whatsapp.js',[
 ('"bakiyeniz yok"','"bakiyeniz"'),
 ('Sayın {Ad}, {Vadesi Geçen} vadesi geçmiş ödemeniz bulunmaktadır. Güncel','Sayın {Ad},{Vadesi Geçen Cümlesi} Güncel'),
 ('      .replaceAll("{Vadesi Geçen}"','      .replaceAll("{Vadesi Geçen Cümlesi}", person.overdue?.count ? ` ${person.overdue.count} kalem (${money(person.overdue.amount)}) vadesi geçmiş ödemeniz bulunmaktadır.` : "")\n      .replaceAll("{Vadesi Geçen}"'),
])
d('client/assets/hof-whatsapp-api.js',[('<b>Durduruldu:</b> ${esc(b.pauseReason)}','${/^Durduruldu\\b/.test(b.pauseReason) ? "" : "<b>Durduruldu:</b> "}${esc(b.pauseReason)}')])
d('client/assets/hof-table.js',[('    const name = row.querySelector("strong")?.textContent?.trim() || key;','    const name = HOF.recordName((HOF.data?.rows || []).find(item => item.__hofKey === key)) || row.querySelector("strong")?.textContent?.trim() || key;')])
d('client/assets/hof-documents.js',[('        uploads.delete(id);\n        HOF.toastError(error);\n        return false;','        uploads.delete(id);\n        if (error?.message) error.message = `${file.name}: ${error.message}`;\n        HOF.toastError(error);\n        return false;')])
d('client/admin.html',[
 ('id="adm-office-save">Kaydet</button>\n          </div>','id="adm-office-save" disabled>Kaydet</button>\n          </div>\n          <p class="adm-muted" data-okunan role="status">Kayıtlı değer okunuyor…</p>'),
 ('id="adm-negative-save">Kaydet</button>\n        </div>','id="adm-negative-save" disabled>Kaydet</button>\n        </div>\n        <p class="adm-muted" data-okunan role="status">Kayıtlı değer okunuyor…</p>'),
 ('id="adm-network-save">Kaydet</button>','id="adm-network-save" disabled>Kaydet</button>'),
 ('<p class="adm-muted" id="adm-network-result" aria-live="polite"></p>','<p class="adm-muted" data-okunan role="status">Kayıtlı değer okunuyor…</p>\n        <p class="adm-muted" id="adm-network-result" aria-live="polite"></p>'),
])
d('client/assets/admin.js',[
 ('  $("#adm-office").addEventListener("submit"','  const okundu = (form, oldu) => {\n    const why = $(`${form} [data-okunan]`);\n    if (why.hidden) return;\n    $(`${form} button[type="submit"]`).disabled = !oldu;\n    why.hidden = oldu;\n    why.textContent = "Kayıtlı değer okunamadı; sayfayı yenileyin.";\n  };\n  $("#adm-office").addEventListener("submit"'),
 ('      $("#adm-negative-cash").value = policy.cash;\n    } catch (error) {','      $("#adm-negative-cash").value = policy.cash;\n      okundu("#adm-negative", true);\n    } catch (error) {\n      okundu("#adm-negative", false);'),
 ('      renderNetwork(await HOF.api("/api/admin/network"));\n    } catch (error) {','      renderNetwork(await HOF.api("/api/admin/network"));\n      okundu("#adm-network", true);\n    } catch (error) {\n      okundu("#adm-network", false);'),
 ('nameInput.value = info.officeName || "";','nameInput.value = info.officeName || "";\n      okundu("#adm-office", true);'),
 ('      ].join("");\n    } catch (error) {\n      target.innerHTML = `<div class="adm-card">${esc(error.message)}</div>`;','      ].join("");\n    } catch (error) {\n      okundu("#adm-office", false);\n      target.innerHTML = `<div class="adm-card">${esc(error.message)}</div>`;'),
])
d('server/lib/companies.mjs',[
 ('    return allowed.length ? allowed : [ROOT_COMPANY_ID];','    return allowed.length || (Array.isArray(ids) && ids.length) ? allowed : [ROOT_COMPANY_ID];'),
 ('chosen : accessOf(user)[0] || ROOT_COMPANY_ID;','chosen : accessOf(user)[0] || "";'),
])
d('server/app.mjs',[('    } else selected = companies.get(companies.selectedFor(user));','    } else selected = companies.get(companies.selectedFor(user));\n    if (!selected) {\n      send(res, 403, { ok: false, error: "Yetkili olduğunuz şirket yok; yöneticinize başvurun.", code: "company-none" });\n      return Promise.resolve();\n    }')])
d('client/assets/hof-boot.js',[
 ('  function showArchiveFatal(error) {','  function showNoCompany() {\n    hideSplash();\n    html.classList.remove("hof-booting");\n    const node = HOF.el("div", { class: "hof-auth", "data-no-company": "" }, `<section class="hof-auth-card">${HOF.brandHtml}<h1>Şirket Yetkisi Yok</h1><p class="hof-auth-help">Yetkili olduğunuz şirket yok; yöneticinize başvurun.</p><button type="button" class="hof-button hof-button-wide" data-retry>Tekrar Dene</button><button type="button" class="hof-button hof-button-ghost hof-button-wide" data-logout>Çıkış Yap</button></section>`);\n    node.querySelector("[data-retry]").onclick = () => location.reload();\n    node.querySelector("[data-logout]").onclick = async () => {\n      await HOF.api("/api/auth/logout", { method: "POST" }).catch(() => null);\n      location.reload();\n    };\n    document.body.appendChild(node);\n  }\n  function showArchiveFatal(error) {'),
 ('    try {\n      setSplashText("Çalışma alanı hazırlanıyor…");','    if (Array.isArray(me.companies) && !me.companies.length) return showNoCompany();\n    try {\n      setSplashText("Çalışma alanı hazırlanıyor…");'),
])
p=open(K+'tools/patch-bundle.mjs',encoding='utf8').read()
ek=open('/root/destek-ortam/255-dalga1/kucuk/patch-metni.txt',encoding='utf8').read()
i=p.index('\n];',p.index('export const PATCHES')); p=p[:i+1]+ek+p[i+1:]
open(K+'tools/patch-bundle.mjs','w',encoding='utf8').write(p)
print('uygulandı')
