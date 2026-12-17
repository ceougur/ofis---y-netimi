import sys
p, kod = sys.argv[1], sys.argv[2]
s = open(p, encoding='utf8').read()
cond = "    if (targets.length && devirParts.length) {\n"
assert s.count(cond) == 1
if kod == "A2":
    s = s.replace(cond, "    if (false && targets.length && devirParts.length) {\n")
elif kod == "A3":
    s = s.replace(cond, "    if (targets.length && card.payments.some(p => p.line.devirOpening)) {\n")
elif kod == "A4":
    a = "    let net = card.payments.reduce((sum, p) => sum + p.amount - (p.targeted || 0) - (p.viaParts || 0), 0);\n"
    b = "    const last = card.payments.filter(p => p.amount > 0).at(-1)?.line || card.payments.at(-1).line;\n"
    assert s.count(a) == 1 and s.count(b) == 1
    s = s.replace(a, a + "    const opnM = devirParts.length ? 0 : card.payments.reduce((t, p) => t + (p.line.devirOpening ? p.amount : 0), 0);\n    net -= opnM;\n")
    s = s.replace(b, "    net += opnM;\n" + b)
else:
    raise SystemExit("bilinmeyen")
open(p, 'w', encoding='utf8').write(s)
