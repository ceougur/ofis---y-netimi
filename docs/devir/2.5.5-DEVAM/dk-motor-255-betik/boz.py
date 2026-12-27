def y(f, *cift):
    s=open(f,encoding='utf8').read()
    for a,b,once in cift:
        i=s.index(once) if once else 0
        j=s.index(a,i)
        if not once: assert s.count(a)==1,(a,s.count(a))
        s=s[:j]+b+s[j+len(a):]
    open(f,'w',encoding='utf8').write(s)
B='process.env.DK_BOZ'
t='function trimCovers(accountId'
y('server/routes/plans.mjs',
 ('if (covering.length > 1) {', f'if (covering.length > 1 && {B} !== "a") {{', t),
 ('let excess = roundMoney(covered - Math.max(0, (Number(account.totals?.balance) || 0) - keptShown));', f'let excess = roundMoney(covered - Math.max(0, (Number(account.totals?.balance) || 0) - keptShown));\n    if (closed === false && {B} === "e") excess = roundMoney(excess / 2);\n    if (closed === false && {B} === "e2" && covering.length > 1) excess = roundMoney(excess / 2);\n    if (closed === false && {B} === "h" && covering.length > 1) excess = roundMoney(excess - 0.01);', t),
 ('(a.createdAt < b.createdAt ? 1 : -1)', f'((a.createdAt < b.createdAt) !== ({B} === "b" || ({B} === "i" && closed === false)) ? 1 : -1)', t),
 ('for (const plan of trimCovers(accountId, user, note || "Fatura iptali", { closed: false })) {', f'for (const plan of {B} === "d" ? [] : trimCovers(accountId, user, note || "Fatura iptali", {{ closed: false }})) {{', 'function settleCoverOnCancel'))
y('server/routes/stock.mjs',('const trimmed = plans().trimCovers(accountId, user, note);', f'const trimmed = {B} === "c" ? [] : plans().trimCovers(accountId, user, note);',''))
y('server/lib/doubtful-gl.mjs',
 ('if (s.provision > s.remaining) {', f'if ({B} !== "f" && s.provision > s.remaining) {{','if (event.kind === "provision") {'),
 ('const release = s.provision - s.remaining;', f'const release = s.provision - s.remaining - ({B} === "g" ? 1 : 0);','if (event.kind === "provision") {'))
