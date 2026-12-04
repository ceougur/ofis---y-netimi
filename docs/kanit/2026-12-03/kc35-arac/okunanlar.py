"""kc35: kendi oturum kaydından (jsonl) okuma araç çağrılarını çıkarır — Read (yol + offset/limit), Grep (yol + desen), Bash (komut metni, okuma komutları).
python3 -I okunanlar.py <kayit.jsonl>"""
import json
import sys

for satir in open(sys.argv[1], encoding="utf-8"):
    try:
        d = json.loads(satir)
    except ValueError:
        continue
    m = d.get("message") or {}
    if m.get("role") != "assistant":
        continue
    for c in m.get("content") or []:
        if not isinstance(c, dict) or c.get("type") != "tool_use":
            continue
        n, i = c.get("name"), c.get("input") or {}
        if n == "Read":
            print("READ\t%s\toffset=%s\tlimit=%s" % (i.get("file_path"), i.get("offset"), i.get("limit")))
        elif n == "Grep":
            print("GREP\t%s\t%s\t%s" % (i.get("path"), i.get("glob"), i.get("pattern")))
        elif n == "Glob":
            print("GLOB\t%s\t%s" % (i.get("path"), i.get("pattern")))
        elif n == "Bash":
            print("BASH\t" + i.get("command", "").replace("\n", " ⏎ ")[:600])
