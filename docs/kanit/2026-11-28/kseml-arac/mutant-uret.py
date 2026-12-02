#!/usr/bin/env python3
"""Cari sürücü eşlemesinin dişi (kseml): kos.mjs'ten GEÇİCİ mutant kopyaları üretir (commit'lenmez).
Kullanım: python3 -I mutant-uret.py <kos.mjs> <çıktı klasörü>  → <klasör>/kos-mut-<n>.mjs (her biri tek değişiklik; değişiklik bulunamazsa hata)."""
import os
import sys

kaynak = open(sys.argv[1], encoding="utf8").read()
cikti = sys.argv[2]
os.makedirs(cikti, exist_ok=True)

DEL_DEG = 'durum(a, await api("DELETE", `/api/workspace/accounts/${ids.cari[sp.cari]}/doubtful/${sp.id}/write-offs/${encodeURIComponent(d?.entryId || "yok")}`));'
DEL_SUP = 'durum(a, await api("DELETE", `/api/workspace/accounts/${ids.cari[sp.cari]}/doubtful/${encodeURIComponent(sp.id || "yok")}`));'
MAH = 'const r = await api("POST", `/api/workspace/invoices/${ids.fatura[a.fatura]}/offsets`, { counterType: "invoice", counterId: ids.fatura[a.karsi], amount: tlMetin(kurusOf(a.tutar)), date: t, note: a.id });'
YENI = "const yeni = (Array.isArray(r.data?.record?.writeOffs) ? r.data.record.writeOffs : []).filter(w => w?.entryId && !gorulen.has(w.entryId));"
NEDEN = 'r.data?.code === "doubtful-writeoff-balance" ? "S-DKM2-2"'
SUP_BUL = "const sp = ids.supheli?.[a.supheli] || {};\n          const alAdimi"

MUTANTLAR = {
    1: ("degersiz_sil hiçbir şey yapmaz (istek yok, 'ok' yazılır)", DEL_DEG, 'durum(a, { status: 200, data: {} });'),
    2: ("supheli_sil reddi başarı sayılır", DEL_SUP, 'durum(a, { ...(await api("DELETE", `/api/workspace/accounts/${ids.cari[sp.cari]}/doubtful/${encodeURIComponent(sp.id || "yok")}`)), status: 200 });'),
    3: ("mahsup yönü ters (alış faturasının kartından, karşı = satış)", MAH, MAH.replace("${ids.fatura[a.fatura]}/offsets", "${ids.fatura[a.karsi]}/offsets").replace("counterId: ids.fatura[a.karsi]", "counterId: ids.fatura[a.fatura]")),
    4: ("mahsup tek bağın yarısı (tutar / 2)", MAH, MAH.replace("amount: tlMetin(kurusOf(a.tutar))", "amount: tlMetin(Math.round(kurusOf(a.tutar) / 2))")),
    5: ("degersiz_sil yanlış satır (kaydın İLK Değersiz satırı — aynı kayıtta iki satır)", YENI, "const yeni = (Array.isArray(r.data?.record?.writeOffs) ? r.data.record.writeOffs : []).slice(0, 1);"),
    6: ("ret nedeni her retde S-DKM2-2 (kod alanı okunmaz)", NEDEN, 'r.status !== 200 ? "S-DKM2-2"'),
    7: ("supheli_sil yanlış kayıt (carinin İLK şüpheli kaydı)", SUP_BUL, "const sp = Object.values(ids.supheli || {}).find(x => x.cari === ids.supheli?.[a.supheli]?.cari) || {};\n          const alAdimi"),
}
for n, (ad, eski, yeni) in MUTANTLAR.items():
    if kaynak.count(eski) != 1:
        raise SystemExit(f"mutant {n}: değiştirilecek metin {kaynak.count(eski)} kez bulundu (1 olmalı)")
    open(os.path.join(cikti, f"kos-mut-{n}.mjs"), "w", encoding="utf8").write(kaynak.replace(eski, yeni))
    print(f"kos-mut-{n}.mjs: {ad}")
