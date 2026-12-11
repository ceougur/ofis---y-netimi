#!/usr/bin/env python3
# Birleşik tur K — mutant uygulayıcı. Kullanım: mutant.py <kök> <mutant adı>  (kök: ayrı mutasyon kopyası; geri alma `git checkout -- server` ile)
import sys
root, name = sys.argv[1], sys.argv[2]
Q = root + "/server/lib/obligation-queue.mjs"
I = root + "/server/lib/obligation-input.mjs"
MUT = {
    # kilitsiz (işaret 0) iade kilitli gibi okunur
    "m1-kilitsiz-kilitli-gibi": [(Q, 'if (mark === 0 || mark === false) return { lockable: false };', 'if (mark === 0 || mark === false) return {};')],
    # işaretsiz satış iadesi kilit geçmişinden okunur (KTA-2 kodu = A)
    "m2-isaretsiz-gecmisten": [(Q, '  if (note?.kind === "sale_return") return { lockable: false };\n', '')],
    # işaretli (kilit varken yazılmış) iade eskisi gibi okunur (d79 bozulur)
    "m3-isaretli-eski-gibi": [(Q, 'if (mark === 1 || mark === true) return {};', 'if (mark === 1 || mark === true) return { lockable: false };')],
    # işaret hiç okunmaz, hep kilit geçmişi
    "m4-isaret-yok-hep-gecmis": [(Q, 'const mark = note?.lockMark;', 'const mark = null;'), (Q, '  if (note?.kind === "sale_return") return { lockable: false };\n', '')],
    # işaret hiç okunmaz, her satış iadesi işaretsiz gibi (kural yok)
    "m5-isaret-yok-kural-yok": [(Q, 'const mark = note?.lockMark;', 'const mark = null;')],
    # girdinin SQL'i işareti satış iadesinden okumaz (a-satis-alis)
    "m6-girdi-satis-isaretsiz": [(I, "kind IN ('sale_return', 'purchase_return') AND payment_json LIKE '%lockAwareReturn%'", "kind IN ('purchase_return') AND payment_json LIKE '%lockAwareReturn%'")],
    # işaretsiz ALIŞ iadesi de kural dışı sayılır (karar alış iadesini kapsamaz)
    "m7-alis-da-kural-disi": [(Q, 'if (note?.kind === "sale_return") return { lockable: false };', 'if (note?.kind) return { lockable: false };')],
}
for path, old, new in MUT[name]:
    s = open(path, encoding="utf-8").read()
    assert s.count(old) == 1, (name, path, old[:60], s.count(old))
    open(path, "w", encoding="utf-8").write(s.replace(old, new))
print("mutant uygulandı:", name)
