import io,sys
K=sys.argv[1]; ad=sys.argv[2]
R='server/lib/devir/plan-reader.mjs'; L='server/lib/devir/plan.mjs'; W='server/lib/devir/renew.mjs'; Q='server/lib/obligation-queue.mjs'; O='server/lib/devir/open-items.mjs'; C='server/routes/report-center.mjs'; V='server/routes/overview.mjs'
IK='test/iki-kart-devir-254.test.mjs'; NT='test/devir-net-kalan-rapor-254.test.mjs'; YT='test/d2-yenile-iadeli-fatura-254.test.mjs'
M={
 'k01-k-denetimi-yok':(L,'if (!list.every(card => (kept.get(card.id) || 0) === card.queueShareMinor)) continue;','if (!kept) continue;',IK),
 'k02-yalniz-gevsek':(L,'for (const part of ["gevsekMinor", "araMinor"]) {','for (const part of ["gevsekMinor"]) {',IK),
 'k03-yalniz-ara':(L,'for (const part of ["gevsekMinor", "araMinor"]) {','for (const part of ["araMinor"]) {',IK),
 'k04-onceki-devir-unutulur':(R,'const old = line.devirCard ? Math.max(0, before?.get(card.id) || 0) : 0;','const old = 0;',IK),
 'k05-artan-para-da':(R,'if (born < line.date || (mode !== "auto" && mode !== "locked")) continue;','if (mode !== "auto" && mode !== "locked") continue;',IK),
 'k05b-kapanis-gunu':(Q,'born: payer?.born || "", date: date || ""','born: date || "", date: date || ""',IK),
 'k06-bagli-para-da':(R,'if (born < line.date || (mode !== "auto" && mode !== "locked")) continue;','if (born < line.date) continue;',IK),
 'k07-gun-bakilmaz':(R,'if (born >= days[0]) gevsekMinor += taken;','gevsekMinor += taken;',IK),
 'k08-pay-donuk':(L,'limits.get(card.id) ?? (card.queueShareMinor || 0)','card.queueShareMinor || 0',IK),
 'k09-sinir-yok':(Q,'for (const piece of latestFirst) hold(piece, loose.get(piece.planId) || 0);','for (const piece of latestFirst) hold(piece, keep);',IK),
 'k10-artan-dagitilmaz':(Q,'  for (const piece of latestFirst) hold(piece, keep);\n','',IK),
 'k11-gecikmis-eski-vade':(Q,'      devirRows.set(view, parts);\n','',IK),
 'k12-iki-borc-sayilir':(Q,'count: devirRows.size ? new Set(list.map(item => item.key)).size : list.length','count: list.length',IK),
 'k13-supheli-de-gecikmis':(Q,'vade: slot.vade, remaining: tl(open), doubtful: tl(heldRow) });','vade: slot.vade, remaining: tl(open), doubtful: 0 });',IK),
 'n01-supheli-beklenir':(O,'item.remaining - (withoutDoubtful ? item.doubtful || 0 : 0)','item.remaining',NT),
 'n02-yaslandirma-brut':(C,None,None,NT),
 'n03-tahmin-brut':(V,'devirOpenInvoiceItems(store, day, { obligations: () => invoices().allObligations(), withoutDoubtful: true })','devirOpenInvoiceItems(store, day, { entryStates: () => invoices().allEntryStates() })',NT),
 'r01-iptal-iade-de':(W,"WHERE r.kind IN ('sale_return', 'purchase_return') AND r.status = 'issued' AND","WHERE r.kind IN ('sale_return', 'purchase_return') AND",YT),
 'r02-alis-iadesi-unutulur':(W,"WHERE r.kind IN ('sale_return', 'purchase_return')","WHERE r.kind IN ('sale_return')",YT),
 'r03-ocak-iki-kez':(W,'const kalan = row.faturada - row.once;','const kalan = row.faturada - 2 * row.once;',YT),
 'r04-oturum-iadesi-sayilmaz':(W,'const kalan = row.faturada - row.once;','const kalan = row.faturada;',YT),
 'r05-duzenleme-gorulmez':(W,'row.faturada === null ? "duzenleme" : ','',YT),
 'r06-iptal-gorulmez':(W,'row.durum !== "issued" ? "iptal" : ','',YT),
 'r07-toplam-yerine-tek-iade':(W,'Math.min(sonra.get(row.satir), row.tabanKalan)','Math.min(row.miktar, row.tabanKalan)',YT),
 'r08-eskiden-fazla-da-durur':(W,'Math.min(sonra.get(row.satir), row.tabanKalan)','sonra.get(row.satir)',YT),
 'r09-iki-ileti':(W,'    .filter(row => !onlyReturns(row))\n','',YT),
}
if ad=='liste': print(' '.join(M)); sys.exit()
f,a,b,t=M[ad]; p=f'{K}/{f}'; s=io.open(p,encoding='utf-8').read()
if ad=='n02-yaslandirma-brut':
    import re
    m=re.findall(r'devirOpenInvoiceItems\([^\n]*obligations[^\n]*',s)
    if len(m)!=1: print('DESEN',len(m)); sys.exit(3)
    a='obligations: () => invoices().allObligations()'
    if s.count(a)!=1: print('DESEN2',s.count(a),m[0][:200]); sys.exit(3)
    b='entryStates: () => invoices().allEntryStates()'
if s.count(a)!=1: print('DESEN',s.count(a)); sys.exit(3)
io.open(p,'w',encoding='utf-8').write(s.replace(a,b)); print(t)
