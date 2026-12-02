"""KDV-7 mutantları: python3 -I mutant.py <kök> <ad> — dosyayı mutant hâline getirir (tek değişiklik). 'geri' adı dosyaları yedekten döndürür."""
import shutil
import sys
import os

root, name = sys.argv[1], sys.argv[2]
TAX = os.path.join(root, "server/routes/tax.mjs")
RC = os.path.join(root, "server/routes/report-center.mjs")
for f in (TAX, RC):
    if not os.path.exists(f + ".asil"):
        shutil.copyfile(f, f + ".asil")
    shutil.copyfile(f + ".asil", f)
if name == "geri":
    print("geri alındı")
    sys.exit(0)

M = {
    # adım alma koşulu: öneri A kaldırılır (kayıtsız ay birikim varsa her zaman adım alır — taban davranışı)
    "M1-adim-hep": (TAX, "(step.carried >= 0 || droppedAhead(month) >= -step.carried)", "(step.carried >= 0)"),
    # adım alma koşulu: tam düşülen azalışta da adım (>= yerine >)
    "M2-adim-kesin": (TAX, "droppedAhead(month) >= -step.carried", "droppedAhead(month) > -step.carried"),
    # 'sonraki İLK etkin fiş' yerine SON etkin fiş
    "M3-son-fis": (TAX, "const ahead = ordered.find(item => item.month > month);", "const ahead = [...ordered].reverse().find(item => item.month > month);"),
    # kilit kapsamı: Dönem Kilidi kayıtsız ayı kapsıyorsa öneri A uygulanmaz (ay adım alır)
    "M4-kilit": (TAX, "(step.carried >= 0 || droppedAhead(month) >= -step.carried)", "(step.carried >= 0 || (droppedAhead(month) >= -step.carried && !(period?.lockedUntil?.() >= monthEnd(month))))"),
    # ay seçimi: bugünkü ay mahsupluyken zincir bir ay ileri dolaşmaz (DÜŞÜK 1 kaldırılır)
    "M5-span-yok": (TAX, "const spanEnd = active.some(item => item.month >= nowMonth) ?", "const spanEnd = false ?"),
    # ay seçimi: sonraki fişin ayı yerine kayıtsız ayın kendisine bakılır (fiş ayı = kayıtsız ay → hiç bulunmaz)
    "M6-ay-esit": (TAX, "const ahead = ordered.find(item => item.month > month);", "const ahead = ordered.find(item => item.month === month);"),
    # DÜŞÜK (2): fark koşulu ters
    "M7-ad-ters": (TAX, "Number(offset.inMinor) > step.input", "Number(offset.inMinor) < step.input"),
    # (mutant değil) KULLANICIYA SORULMALI S-KDV7-1'in B seçeneği: kayıtsız ay, kendisinden sonra etkin fiş varsa hiç adım almaz — yalnız sayıları göstermek için
    "B-secenek": (TAX, "droppedAhead(month) >= -step.carried)", "ordered.some(item => item.month > month))"),
    # DÜŞÜK (1) notu: aralığın bugünkü aya uzanma şartı kalkar
    "M8-not-her-aralik": (RC, "lastMonth && view.nowMonth && lastMonth >= view.nowMonth ?", "lastMonth && view.nowMonth ?"),
}
f, old, new = M[name]
s = open(f, encoding="utf-8").read()
assert s.count(old) == 1, (name, old)
open(f, "w", encoding="utf-8").write(s.replace(old, new))
print(name, "uygulandı")
