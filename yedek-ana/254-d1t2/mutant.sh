#!/bin/bash
# mutant.sh [adlar…] — D1 ikinci turunun mutasyonları (ders 7): her mutant ayrı ağaçta tek değişiklik, kalıcı test koşulur; KIRMIZI beklenir. Özet: cikti-m/ozet.txt
D=/root/destek-ortam/254-hazirlik/d1t2; M=/root/destek-ortam/ana-yk/d1t2-mut; mkdir -p $D/cikti-m
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul}
cat > $D/mutant.py <<'P'
import io,sys
K=sys.argv[1]; ad=sys.argv[2]
R='server/lib/devir/plan-reader.mjs'; L='server/lib/devir/plan.mjs'; W='server/lib/devir/renew.mjs'; A='server/lib/devir/apply.mjs'; Q='server/lib/obligation-queue.mjs'; Y='server/lib/receivable-aging.mjs'; P='server/lib/devir/doubtful-piece.mjs'
M={
 'm01-bag-hic-kopmaz':(R,'  return [...loose];\n','  return [];\n'),
 'm02-tam-sigan-da':(R,'const share = taken > room ? takes(lineId, loose) : 0;\n      if (share > room &&','const share = taken >= room ? takes(lineId, loose) : 0;\n      if (share >= room &&'),
 'm03-sigmayan-hep-kopar':(R,'if (share > room && takes(lineId, [...loose, lineId]) === share) loose.add(lineId);','if (share > room) loose.add(lineId);'),
 'm04-iade-mahsup-payi':(R,'else if (mode === "linked" || mode === "offset") room = Math.max(0, room - taken);','else if (false) room = 0;'),
 'm05-ilk-tahsilat-yer-tutar':(R,'      else room = Math.max(0, room - taken);\n    }\n  }\n  return [...loose];','    }\n  }\n  return [...loose];'),
 'm06-cek-baglari':(R,'    for (const event of store.all("SELECT id FROM cheque_events WHERE cheque_id = ?", row.source_id)) out.add(`cheque_events|${event.id}|invoice_id`);\n',''),
 'm07-banka-bagi':(R,'    if (row.event_id) out.add(`fin_events|${row.event_id}|invoice_id`);\n',''),
 'm08-gun-yazilmaz':(A,'const day = piece.gun || (pieces.length > 1 ? piece.vade : "");','const day = pieces.length > 1 ? piece.vade : "";'),
 'm09-gun-okunmaz':(P,'export const MOVEMENT_DAY_GLOB = "* · Kalem','export const MOVEMENT_DAY_GLOB = "* · Yok'),
 'm10-ikinci-devir-gunu':(R,'const items = withMovementDays(withReserved(result.items, reservation, queued), own);','const items = withReserved(result.items, reservation, queued);'),
 'm11-bosaltilan-bag':(W,'(link.bagsiz && emptied.has(bondKeyOf(link)))','false'),
 'm12-gune-gore-birlesir':(L,'if (last && last.gun === gun && last.vade === vade && last.tag === tag)','if (last && last.gun === gun && last.tag === tag)'),
 'm13-on-gecis-kosullu':(Q,'  const input = withDevir(plain);\n  const lines = input.lines || [];\n  const cut','  const input = (plain.lines || []).some(line => /-supheli-[^:]+:\\d+i\\./.test(String(line.id))) ? withDevir(plain) : plain;\n  const lines = input.lines || [];\n  const cut'),
 'm15-iki-tahsilat':(R,'const skip = new Set([...unlinked].map(id => `account:${id}`));','const skip = new Set([...unlinked].slice(-1).map(id => `account:${id}`));'),
 'm16-kapanan-kalem-yasi':(Y,'if (skip?.has(row.id) || (hasDevirRows && DEVIR_INVOICE_ITEM.test(row.id))) continue;','if (skip?.has(row.id)) continue;'),
 'm17-vade-yerine-gun':(L,'push(head.gun, head.vade, take, head.tag);','push(head.gun, head.gun, take, head.tag);'),
 'm19-parca-gun-sirasi':(L,'cmp(a.share.vade, b.share.vade) || a.index - b.index','cmp(a.share.gun, b.share.gun) || a.index - b.index'),
 'm20-esit-vadede-fatura':(L,'cmp(a.share.vade, b.share.vade) || a.index - b.index','cmp(a.share.vade, b.share.vade) || (a.share.tag === "f" ? 1 : 0) - (b.share.tag === "f" ? 1 : 0) || a.index - b.index'),
 'm18-bag-hep-kopar':(R,'const share = taken > room ? takes(lineId, loose) : 0;\n      if (share > room && takes(lineId, [...loose, lineId]) === share) loose.add(lineId);','loose.add(lineId); if (false) loose.add(lineId);'),
}
if ad=='liste': print(' '.join(M)); sys.exit()
f,a,b=M[ad]; p=f'{K}/{f}'; s=io.open(p,encoding='utf-8').read()
if s.count(a)!=1: print('DESEN',s.count(a)); sys.exit(3)
io.open(p,'w',encoding='utf-8').write(s.replace(a,b)); print(f)
P
adlar=${*:-$(python3 -I $D/mutant.py x liste)}
for m in $adlar; do
  git -C $M checkout -q -- server || exit 1
  f=$(python3 -I $D/mutant.py $M $m) || { echo "$m YAMA TUTMADI: $f" | tee -a $D/cikti-m/ozet.txt; continue; }
  t=test/d1-ocak-tahsilati-devir-254.test.mjs; [ $m = m16-kapanan-kalem-yasi ] && t=test/d1-supheli-sinif-254.test.mjs
  export TMPDIR=$D/tmp/m-$m; mkdir -p $TMPDIR
  (cd $M && bash /root/destek-ortam/yuk-yer.sh timeout -k 5 400 node --test --test-reporter=tap $t > $D/cikti-m/$m.txt 2>&1); k=$?
  r=$(grep -E "^# fail " $D/cikti-m/$m.txt | tail -1 | tr -dc 0-9); g=$(grep -E "^# pass " $D/cikti-m/$m.txt | tail -1 | tr -dc 0-9)
  echo "$m çıkış $k geçen ${g:-?} düşen ${r:-?} $([ "$k" != 0 ] && [ "${r:-0}" != 0 ] && echo ÖLDÜ || echo YAŞADI) | $(grep -E "^\s*not ok" $D/cikti-m/$m.txt | sed 's/^ *not ok [0-9]* - //' | head -4 | cut -c1-70 | tr '\n' ';')" | tee -a $D/cikti-m/ozet.txt
  rm -rf "$D/tmp/m-$m"
done
git -C $M checkout -q -- server
