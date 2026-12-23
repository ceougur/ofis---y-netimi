# yama-kart.py <ağaç> <kart|havuz> — ATILACAK KOPYA: şüpheli payın satırı kartın kimliğini de taşır; pay kendi kartında yerleşir; havuz: net + paylar birlikte, en geç vadeden geriye, kart başına sınır = payı + şüphelisi
import io,sys
R=sys.argv[1]; tur=sys.argv[2]
def dosya(P, isler):
    s=io.open(R+"/"+P,encoding="utf-8").read()
    for a,b in isler:
        assert s.count(a)==1,(P,s.count(a),a[:110]); s=s.replace(a,b)
    io.open(R+"/"+P,"w",encoding="utf-8").write(s)
dosya("server/lib/devir/doubtful-piece.mjs",[
('''/** Taksit kartının payı (`t.<kalem>`) → kalemin kimliği: taksit; taksitlere bölünmemiş kalanda kart. Başka satırda "". */
export function cardShareKey(id) {
  const piece = doubtfulPieceOf(id);
  return piece?.tag.startsWith("t.") ? piece.tag.slice(2) : "";
}
''','''/** Taksit kartının payı (`t.<kart>.<kalem>`; 2.5.3: `t.<kalem>`) → kalemin kimliği: taksit; taksitlere bölünmemiş kalanda kart. Başka satırda "". */
export function cardShareKey(id) {
  const piece = doubtfulPieceOf(id);
  return piece?.tag.startsWith("t.") ? piece.tag.slice(piece.tag.lastIndexOf(".") + 1) : "";
}
/** Payın kartı; 2.5.3'ün satırında ve başka satırda "". */
export function cardOfShare(id) {
  const tag = doubtfulPieceOf(id)?.tag || "";
  return tag.startsWith("t.") && tag.lastIndexOf(".") > 1 ? tag.slice(2, tag.lastIndexOf(".")) : "";
}
''')])
dosya("server/lib/devir/plan.mjs",[
('''  return ref && !String(ref).includes(":") ? String(ref) : "";
};''','''  return ref && !/[:.]/.test(`${item.planId}${ref}`) ? `${item.planId}.${ref}` : "";
};''')])
isler=[
("import { cardShareKey, doubtfulPieceOf,","import { cardOfShare, cardShareKey, doubtfulPieceOf,"),
('''  const newestFirst = [...sorted].reverse();
''','''  const newestFirst = [...sorted].reverse();
  for (const part of parts) if (!cardOfItem.has(part.item) && cardOfItem.has(cardOfShare(part.line.id))) cardOfItem.set(part.item, cardOfShare(part.line.id));
'''),
]
if tur=="havuz":
    isler+=[
('''      const places = (cardById.get(piece.planId).devirPlaces ||= new Map());
      if (!places.has(piece.itemId)) places.set(piece.itemId, line.id);
    }
  }
  return folded;''','''      const places = (cardById.get(piece.planId).devirPlaces ||= new Map());
      if (!places.has(piece.itemId)) places.set(piece.itemId, line.id);
    }
  }
  folded.havuz = parts.every(part => !part.left && cardOfShare(part.line.id)) && new Set(sorted.map(piece => piece.planId)).size > 1;
  return folded;'''),
('''    net -= [...retained.entries()].reduce((sum, [planId, value]) => sum + value - (fromItems.get(planId) || 0), 0);
''','''    net -= [...retained.entries()].reduce((sum, [planId, value]) => sum + value - (fromItems.get(planId) || 0), 0);
    if (folded.havuz) {
      const total = map => [...map.values()].reduce((sum, value) => sum + value, 0);
      const again = keepOnCards(pieces, total(kept) + total(folded), new Map(cardLines.map(card => [card.planId, cents(card.devirShare) + (folded.get(card.planId) || 0)])));
      for (const card of cardLines) {
        retained.set(card.planId, (fromItems.get(card.planId) || 0) + (again.kept.get(card.planId) || 0));
        folded.set(card.planId, 0);
      }
      devirLoose = again.loose;
    }
''')]
dosya("server/lib/obligation-queue.mjs",isler)
