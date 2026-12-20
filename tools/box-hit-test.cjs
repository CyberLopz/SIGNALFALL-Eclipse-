/* Run node tools/box-hit-test.cjs > dist/box-check.html for a local layout
   check. Load box-check.html in a preview and remove it before packaging. */
// This local fixture renders the inner page directly, outside the orientation frame.
const html=require('fs').readFileSync('dist/game.html','utf8')
 .replace(/^if\(self===top\)location\.replace.*$/m,'');
console.log(html.replace('</body>',`<script>
window.addEventListener('load',()=>{
  const query=new URLSearchParams(location.search),product=query.get('set')||'e1';
  const opener=document.querySelector('[data-case="'+product+'"] button[id^=btn-open-pack]');
  const status=document.createElement('output');
  status.style.cssText='position:absolute;left:0;bottom:0;background:#000;color:white;z-index:30;pointer-events:none;font:12px monospace';
  const dialog=document.querySelector('#pack-cine');
  dialog.append(status);
  const observer=new MutationObserver(()=>{
    const items=[...dialog.querySelectorAll('.relic.ready .r-choice')];
    if(!items.length)return;
    const failures=[];
    items.forEach((el,i)=>{
      const rect=el.getBoundingClientRect();
      for(const x of [.2,.5,.8])for(const y of [.2,.5,.8]){
        const hit=document.elementFromPoint(rect.x+rect.width*x,rect.y+rect.height*y);
        if(!el.contains(hit))failures.push((i+1)+' blocked by '+hit?.className);
      }
    });
    if(dialog.querySelector('.relic').dataset.case!==product)failures.push('Wrong case');
    status.textContent=failures.length?'FAIL '+[...new Set(failures)].join(', '):'PASS '+items.length+' packs, '+items.length*9+' pointer targets';
    observer.disconnect()
  });
  observer.observe(dialog.querySelector('.relic'),{attributes:true,attributeFilter:['class']});
  EclipsePack.open(product==='e1'?'':product,()=>null,opener);
});
</script></body>`));
