export async function dump(M, n = 60) {
  const f = await M().locator('input,select,textarea').evaluateAll(els => els.filter(e=>e.offsetParent).map(e => e.tagName+' '+(e.name||e.id)+' '+(e.type||'')+' = '+(e.value||'').slice(0,20)+' | '+(e.closest('label')?.innerText||e.getAttribute('aria-label')||e.placeholder||'').replace(/\s+/g,' ').slice(0,70) + (e.tagName==='SELECT' ? ' OPTS:'+[...e.options].map(o=>o.value+'='+o.text).join(',').slice(0,250):'')));
  console.log(f.slice(0, n).join('\n'));
  console.log('BTN: ' + await M().locator('button').evaluateAll(e=>e.filter(x=>x.offsetParent).map(x=>x.innerText.trim().replace(/\s+/g,' ')).join(' | ')));
}
export function istekler(kayit) { for (const k of kayit) if (!/login|expiry|calc/.test(k.u||'')) console.log('REQ', k.m, (k.u||'').split('?')[0], (k.d||'').slice(0,1500), k.hata||''); kayit.length = 0; }
