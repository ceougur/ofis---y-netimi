import re
def de(p,a,b):
    s=open(p).read(); assert s.count(a)==1,(p,a,s.count(a)); open(p,'w').write(s.replace(a,b))
I='kopya/client/assets/hof-insight.js'
de(I,'HOF.revealRecord = async (target, { keepSearch = false, tab = "" } = {}) => {\n    const key = resolveKey(target);','''HOF.revealRecord = async (target, { keepSearch = false, tab = "", title = "", from = "" } = {}) => {
    const key = resolveKey(target);
    // Bağın yazıldığı kişi (title): aynı numara birden çok sekmedeyse onun satırı; numarada artık başkası varsa açmadan sorulur. from: görevin verildiği, kaydın artık durmadığı sekme.
    const rows = (HOF.data?.rows || []).filter(item => item.__hofKey === key && (!tab || String(item.__sheet || "").trim() === tab));
    const labelOf = item => HOF.plans?.recordLabel?.(item) || key;
    const fold = text => String(text || "").replace(/\\s+/g, " ").trim().toLocaleLowerCase("tr-TR");
    const own = title ? rows.find(item => { const [a, b] = [fold(labelOf(item)), fold(title)]; return a === b || a.includes(b) || b.includes(a); }) : null;
    if (own) tab = String(own.__sheet || "").trim();
    else if (rows.length && (title || from)) {
      const other = rows[0];
      const go = await HOF.confirm({ title: "Kayıt Başka Kişinin Olabilir", message: `${from ? `Bu görev “${from}” sekmesindeki ${key} kaydına verilmişti; o sekmede artık yok.` : `Bu kart “${title}” kaydına bağlanmıştı; tabloda bu adla yok.`} Aynı numara şimdi “${String(other.__sheet || "").trim() || "Tablo"}” sekmesinde “${labelOf(other)}” olarak duruyor. Açılsın mı?`, confirmLabel: "Yine de Aç", cancelLabel: "Vazgeç" });
      if (!go) return false;
      tab = String(other.__sheet || "").trim();
    }''')
de('kopya/client/assets/hof-accounts.js','return HOF.revealRecord?.(account.caseKey);','return HOF.revealRecord?.(account.caseKey, { title: account.caseTitle || "" });')
de('kopya/client/assets/hof-plans.js','return HOF.revealRecord?.(plan.caseKey);','return HOF.revealRecord?.(plan.caseKey, { title: plan.caseTitle || "" });')
de('kopya/server/lib/dataset.mjs','return isHiddenTab(place, hidden) ? { missing: true } : { tab: displayTab(place, alias) };','return isHiddenTab(place, hidden) ? { missing: true } : { tab: displayTab(place, alias), ...(tab && place !== tab ? { from: displayTab(tab, alias) } : {}) };')
W='kopya/client/assets/hof-workspace.js'
de(W,'data-go-tab="${esc(place.tab || "")}"` : ""}>Kayda Git','data-go-tab="${esc(place.tab || "")}" data-go-from="${esc(place.from || "")}"` : ""}>Kayda Git')
de(W,'const { go, goPage, goTab } = target.dataset;','const { go, goPage, goTab, goFrom } = target.dataset;')
de(W,'else HOF.revealRecord?.(go, { tab: goTab || "" });','else HOF.revealRecord?.(go, { tab: goTab || "", from: goFrom || "" });')
