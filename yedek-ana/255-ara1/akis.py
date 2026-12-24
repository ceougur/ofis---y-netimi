# İş akışlarındaki (Workflow) ajanlar: durum ve son iletinin AYNEN saklanması (kullanıcı 24.12.2026: "En son alt ajanın mesajını da kaydet … kaybolmasın mesaj").
# Kullanım: python3 -I akis.py hal                → her ajanın adı, son sözü, son aracı
#           python3 -I akis.py kaydet              → biten ajanların iletisi docs/devir/2.5.5-DEVAM/ana-yanit/<ad>.md (sonra belge-commit)
# Yalnız AKIS listesindeki koşular okunur; ayrı güvenlik işinin iletisi buraya HİÇ konmaz.
import glob
import json
import os
import re
import sys

B = "/root/.claude/projects/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/subagents/workflows/"
D = "/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/ana-yanit"
AKIS = ["wf_56f3f9bc-d0f", "wf_67496182-582"]  # para-2 / para-3 + gözleri · dk-s33-a / dk-s33-b


def satirlar(yol):
    for s in open(yol, encoding="utf-8", errors="replace"):
        try:
            yield json.loads(s)
        except Exception:
            continue


is_ = sys.argv[1] if len(sys.argv) > 1 else "hal"
for akis in AKIS:
    ad, sonuc = {}, {}
    for j in satirlar(f"{B}{akis}/journal.jsonl"):
        if j.get("type") == "started":
            ad[j["agentId"]] = j.get("label") or j["agentId"]
        elif j.get("type") in ("result", "failed"):
            sonuc[j["agentId"]] = (j["type"], j.get("result") if j["type"] == "result" else j.get("error"))
    print("==", akis)
    for kimlik, etiket in ad.items():
        tur, ileti = sonuc.get(kimlik, ("sürüyor", None))
        son = arac = zaman = ""
        for f in glob.glob(f"{B}{akis}/agent-{kimlik}.jsonl"):
            for d in satirlar(f):
                zaman = d.get("timestamp", zaman)
                m = d.get("message") or {}
                if m.get("role") != "assistant":
                    continue
                for c in m.get("content") or []:
                    if isinstance(c, dict) and c.get("type") == "text" and c["text"].strip():
                        son = c["text"]
                    if isinstance(c, dict) and c.get("type") == "tool_use":
                        arac = str((c.get("input") or {}).get("description") or c.get("input"))
        print(f"  {etiket} · {tur} · {zaman[11:19]} · {son[:220]!r} · araç: {arac[:120]!r}")
        if is_ == "kaydet" and tur == "result" and ileti:
            metin = ileti if isinstance(ileti, str) else json.dumps(ileti, ensure_ascii=False, indent=1)
            kisi = re.findall(r"(?<!\d)0?5\d{2} ?\d{3} ?\d{2} ?\d{2}(?!\d)|[\w.+-]+@[\w-]+\.\w+", metin)
            os.makedirs(D, exist_ok=True)
            with open(f"{D}/{etiket}.md", "w", encoding="utf-8") as g:
                g.write(f"<!-- {etiket} ajanının ana oturuma gönderdiği son ileti, AYNEN ({zaman[:19]} UTC) -->\n\n{metin.rstrip()}\n")
            print("    kaydedildi", len(metin), "kişisel?", kisi[:3])
