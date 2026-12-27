// Yalnız OKUR: ürünün fiyatını duran belgelerden + elle değişikliklerden türetir (araştırma betiği, ürün kodu değil)
export function turet(db, id, son = "9999") {
  const j = s => { try { return JSON.parse(s) || {}; } catch { return {}; } };
  const olay = new Map(); const devir = db.prepare("PRAGMA table_info(stock_moves)").all().some(c => c.name === "devir_run");
  const acilis = process.env.ACILIS === "0" ? "m.is_opening=0" : devir ? "COALESCE(m.devir_run,'')=''" : "1"; // v2: ürünün kendi açılış stoku da fiyat olayı (kartın ilk fiyatı)
  for (const m of db.prepare(`SELECT m.id, m.invoice_id iv, m.qty, m.amount, m.unit_price up, COALESCE(NULLIF(i.issued_at,''), m.created_at) at FROM stock_moves m LEFT JOIN invoices i ON i.id=m.invoice_id
      WHERE m.item_id=? AND m.kind='in' AND m.reason='' AND ${acilis} ORDER BY m.rowid`).all(id)) {
    let f = m.iv ? Math.round(m.amount / m.qty * 1e4) / 1e4 : m.up;
    if (!m.iv) { const a = db.prepare("SELECT payload_json p FROM audit_events WHERE entity_id=? AND type='stock.in'").get(m.id); if (a) f = Number(j(a.p).unitPrice) || 0; }
    if (f > 0) olay.set(m.iv || m.id, { at: m.at, f, tur: "belge" });
  }
  const list = [...olay.values()]; let once = null;
  for (const a of db.prepare("SELECT created_at at, payload_json p FROM audit_events WHERE entity_id=? AND type='stock.item.updated' ORDER BY rowid").all(id)) {
    const p = j(a.p), e = Number(p.previous?.unitPrice) || 0, y = Number(p.unitPrice) || 0; once ??= { at: a.at, f: e };
    if (Math.abs(e - y) > 1e-9) list.push({ at: a.at, f: y, e, tur: "elle" });
  }
  let gecerli = list.filter(o => o.at < son).sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
  // v2: araya olay girmeden elle yazılıp geri alınan fiyat hiç yazılmamış sayılır
  for (let i = 0; i + 1 < gecerli.length; ) if (gecerli[i].tur === "elle" && gecerli[i + 1].tur === "elle" && Math.abs(gecerli[i].e - gecerli[i + 1].f) < 1e-9) { gecerli.splice(i, 2); i = Math.max(0, i - 1); } else i++;
  if (gecerli.length) return gecerli.at(-1);
  const h = db.prepare("SELECT 1 x FROM sqlite_master WHERE name='stock_price_history'").get() && db.prepare("SELECT old_price f, changed_at at FROM stock_price_history WHERE item_id=? ORDER BY changed_at,id LIMIT 1").get(id);
  const t = [h, once].filter(Boolean).sort((a, b) => a.at < b.at ? -1 : 1)[0];
  return { f: t ? t.f : db.prepare("SELECT unit_price f FROM stock_items WHERE id=?").get(id).f, tur: "taban" };
}
