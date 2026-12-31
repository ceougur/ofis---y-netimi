# 8601-10000 bölümünün (17.729 sn, GitHub 52468304214) yeni aralıklarının süre tahmini.
# Bilinmeyen: doğrulanmadan yürüyen önek (1-8600) kaç dakika. p = 15 / 45 / 90 dk varsayılır; önek işlem sayısıyla, doğrulama süresi işlem numarasıyla doğru orantılı büyür.
T = 17729 / 60
def v(a, b): return sum(range(a, b + 1))
for p in (15, 45, 90):
    k = (T - p) / v(8601, 10000)
    print(f"önek {p} dk:", " · ".join(f"{a}-{b}: {p * (a - 1) / 8600 + k * v(a, b):.0f} dk" for a, b in ((8601, 9300), (9301, 10000))), " || ", " · ".join(f"{a}-{b}: {p * (a - 1) / 8600 + k * v(a, b):.0f} dk" for a, b in ((8601, 9100), (9101, 9550), (9551, 10000))))
