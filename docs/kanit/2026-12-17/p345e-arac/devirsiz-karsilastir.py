# P345e DEVİRSİZ DEĞİŞMEZ: aynı matris dosyasının (son test) yeni ve taban (t253-p345d) koşularının P345E_DOKUM dökümleri — devirsiz yarı ve hiç devredilmemiş 2028 aynı mı?
# Kullanım: python3 -I devirsiz-karsilastir.py <yeni.json> <eski.json>   (2028 dökümleri aynı adın -2028.json eki)
import json, sys

yeni, eski = sys.argv[1], sys.argv[2]
y = json.load(open(yeni, encoding="utf-8"))
e = json.load(open(eski, encoding="utf-8"))
y28 = json.load(open(yeni.replace(".json", "-2028.json"), encoding="utf-8"))["s28"]
e28 = json.load(open(eski.replace(".json", "-2028.json"), encoding="utf-8"))["s28"]
out = [f"DEVİRSİZ DEĞİŞMEZ ({y.get('tz')} / {e.get('tz')}): yeni {yeni} ↔ taban {eski}"]


def hucre(a, b, ad):
    kodlar = sorted(set(a) | set(b))
    fark = [k for k in kodlar if json.dumps(a.get(k), sort_keys=True) != json.dumps(b.get(k), sort_keys=True)]
    out.append(f"{ad}: {len(kodlar)} hücre karşılaştırıldı; fark: {fark if fark else 'YOK'}")


hucre(y["s27"]["devirsiz"]["hucre"], e["s27"]["devirsiz"]["hucre"], "2027 devirsiz hücreler")
out.append(f"2027 devirsiz özet: {'AYNI' if y['s27']['devirsiz']['ozet'] == e['s27']['devirsiz']['ozet'] else 'FARKLI'}")
out.append(f"2027 devirsiz Mizan: {'AYNI' if y['s27']['devirsiz']['mizan'] == e['s27']['devirsiz']['mizan'] else 'FARKLI'}")
out.append(f"2027 devirsiz işlem yanıtları: {'AYNI' if json.dumps(y['log'].get('devirsiz'), sort_keys=True) == json.dumps(e['log'].get('devirsiz'), sort_keys=True) else 'FARKLI'}")
hucre(y28["hic"]["hucre"], e28["hic"]["hucre"], "2028 hiç devredilmemiş hücreler")
out.append(f"2028 hiç devredilmemiş özet: {'AYNI' if y28['hic']['ozet'] == e28['hic']['ozet'] else 'FARKLI'}")
out.append(f"2028 hiç devredilmemiş Mizan: {'AYNI' if y28['hic']['mizan'] == e28['hic']['mizan'] else 'FARKLI'}")
out.append(f"2027 devirli Mizan (taban ↔ yeni): {'AYNI' if y['s27']['devirli']['mizan'] == e['s27']['devirli']['mizan'] else 'FARKLI'}")
out.append(f"2028 iki kez devredilmiş Mizan (taban ↔ yeni): {'AYNI' if y28['iki']['mizan'] == e28['iki']['mizan'] else 'FARKLI'}")
out.append(f"Mizan 2027 devirsiz: {json.dumps(y['s27']['devirsiz']['mizan'])} · devirli: {json.dumps(y['s27']['devirli']['mizan'])}")
out.append(f"Mizan 2028 hiç: {json.dumps(y28['hic']['mizan'])} · iki: {json.dumps(y28['iki']['mizan'])}")
print("\n".join(out))
