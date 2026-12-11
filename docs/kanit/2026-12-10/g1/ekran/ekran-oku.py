# Excel (xlsx) hücrelerini düz metin yazar: python3 -I ekran-oku.py <klasör> — her .xlsx için satır satır (paylaşılan dizgiler + satır içi dizgiler + sayılar).
import os, re, sys, zipfile
import xml.etree.ElementTree as ET
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
d = sys.argv[1]
for name in sorted(f for f in os.listdir(d) if f.endswith(".xlsx")):
    z = zipfile.ZipFile(os.path.join(d, name))
    shared = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS):
            shared.append("".join(t.text or "" for t in si.iter("{%s}t" % NS["m"])))
    sheets = sorted(n for n in z.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml$", n))
    print(f"== {name}")
    for sh in sheets:
        for row in ET.fromstring(z.read(sh)).iter("{%s}row" % NS["m"]):
            cells = []
            for c in row.findall("m:c", NS):
                t = c.get("t"); v = c.find("m:v", NS); isel = c.find("m:is", NS)
                if t == "s" and v is not None: cells.append(shared[int(v.text)])
                elif t == "inlineStr" and isel is not None: cells.append("".join(x.text or "" for x in isel.iter("{%s}t" % NS["m"])))
                elif v is not None: cells.append(v.text)
                else: cells.append("")
            if any(cells): print(" | ".join(cells))
