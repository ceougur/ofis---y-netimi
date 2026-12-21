# DAR KONTROL P1 — göç 68 fark tablosu: v2.5.1 (kâhin: F-5 = A "sonuç 2.5.1 ile aynı") / göç (v2.5.2 → t253-p1e) / yerli (t253-p1e yazar) / c030 (v2.5.2 → c030d1351, göçsüz).
# Kullanım: python3 -I goc-karsilastir.py <klasör> <TZ>
import json, sys
k, z = sys.argv[1], sys.argv[2]
runs = {n: json.load(open(f"{k}/goc-{n}-{z}.json"))["phases"] for n in ["v251", "goc", "yerli", "c030"]}
fields = ["toplamDB", "taksit", "F", "bakiye", "gecikmisBorc", "gecikmisEski"]
for ph in sorted(runs["goc"]):
    print("===", ph)
    for sc in runs["goc"][ph]:
        if sc.startswith("_"):
            continue
        vals = {n: runs[n].get(ph, {}).get(sc, {}) for n in runs}
        for f in fields:
            row = {n: vals[n].get(f) for n in runs}
            mark = "  " if len({json.dumps(v) for v in row.values()}) == 1 else "* "
            if mark == "* ":
                print(f"{mark}{sc} :: {f}: " + " | ".join(f"{n}={row[n]}" for n in runs))
        print(f"   {sc} :: kayıt göç={[r.get('kayit') for r in vals['goc'].get('iade', [])]} yerli={[r.get('kayit') for r in vals['yerli'].get('iade', [])]}")
    print("   günlük göç:", runs["goc"][ph].get("_mutabakatGunlugu"))
