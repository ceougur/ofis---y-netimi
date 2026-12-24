p = '/root/destek-ortam/ana-yk/o5-255/server/lib/bank/doubtful.mjs'
t = open(p, encoding='utf-8').read()


def bir(eski, yeni, kac=1):
    global t
    assert t.count(eski) == kac, (t.count(eski), eski[:110])
    t = t.replace(eski, yeni)


bir('''      const entry = withoutOf(credit.party, drop);
      return cutOf(entry, ref, view);
    }
    const entry = extraOf(credit.party, extra);
    return cutOf(entry, ref, view);
  };
  const cutOf = (entry, ref, view) => {''', '''      const entry = withoutOf(credit.party, drop);
      return cutOf(entry, ref, view, credit.party);
    }
    const entry = extraOf(credit.party, extra);
    return cutOf(entry, ref, view, credit.party);
  };
  const cutOf = (entry, ref, view, party) => {''')
bir('''    for (const record of view.open) {
      if (cut <= 0) break;
      const take = Math.min(cut, Math.max(0, record.remainingMinor - (shares.get(record.id) || 0)));''', '''    if (cut > 0 && !lockCutFits(party)) cut = 0;
    for (const record of view.open) {
      if (cut <= 0) break;
      const take = Math.min(cut, Math.max(0, record.remainingMinor - (shares.get(record.id) || 0)));''')
bir('''  const linked = make(null);
  // withExtra:''', '''  const linked = make(null);
  // Kilidin kestiği kısım carinin YAZILI tutarlarıyla (Şüpheliden Çıkar başlığı, Değersiz satırları) bağdaşmıyorsa o tutarlar kesinti sayılmadan yazılmıştır (2.5.4 dosyası, geriye tarihli
  // tahsilat): o caride 2.5.4'ün hesabı kalır — 2.5.4'te tutan dosya Mutabakat Testi'ni kırmızıya çevirmez.
  const lockCutFits = party => {
    const plain = baseOf(party);
    if (plain.lockCutFits === undefined) {
      plain.lockCutFits = true; // aşağıdaki deneme kesintiyle koşar
      plain.lockCutFits = writtenAmountsFit(store, party, linked);
      if (!plain.lockCutFits) plain.cuts.clear();
    }
    return plain.lockCutFits;
  };
  // withExtra:''')
bir('''// TEK ADAY HIZ (t3hiz; ders 47 — docs/erp/C5-ACILIS-TASARIM.md §19.9): linkedShares'in cari başına kurulumu''', '''/** Şüpheliden Çıkar başlığı, çıkarma günündeki yazım sırasına göre o günün tahsilatlarının bir kısmını içerebilir: [çıkarılan, çıkarılan + o gün düşen]. */
const releaseHolds = (minor, s) => Number(minor) >= s.released && Number(minor) <= s.released + (s.collectedOnCloseDay || 0);
/** Carinin yazılı şüpheli tutarları (çıkarma başlıkları, Değersiz satırları) verilen `linked` ile yapılan ayırmaya sığıyor mu. */
function writtenAmountsFit(store, party, linked) {
  const records = store.all(`${RECORD_SQL} WHERE d.account_id = ? AND +d.status <> 'cancelled' ORDER BY d.date, d.rowid`, party).map(controlOf(store));
  const { state, allocations } = allocateDoubtful({ records, credits: doubtfulCredits(store, new Set([party])), linked });
  if ([...allocations.values()].some(hit => (hit.outsideMinor || 0) > 0)) return false;
  return records.every(record => {
    if (record.status !== "released" || !record.closeEventId) return true;
    const close = store.get("SELECT try_minor AS tryMinor FROM fin_events WHERE id = ?", record.closeEventId);
    return !close || releaseHolds(close.tryMinor, state.get(record.id));
  });
}

// TEK ADAY HIZ (t3hiz; ders 47 — docs/erp/C5-ACILIS-TASARIM.md §19.9): linkedShares'in cari başına kurulumu''')
bir('''      // Başlık çıkarma günündeki yazım sırasına göre o günün (günün sonunda sayılan) tahsilatlarının bir kısmını içerebilir: tolerans
      // [çıkarılan, çıkarılan + o gün düşen]; önceki güne düşen geriye tarihli tahsilat tolerans dışıdır (yargıç G).
      if (close && (Number(close.tryMinor) < s.released || Number(close.tryMinor) > s.released + (s.collectedOnCloseDay || 0))) fail(''', '''      // Önceki güne düşen geriye tarihli tahsilat tolerans dışıdır (yargıç G).
      if (close && !releaseHolds(close.tryMinor, s)) fail(''')
open(p, 'w', encoding='utf-8').write(t)
print('yazıldı')
