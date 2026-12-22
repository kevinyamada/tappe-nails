const $ = s=>document.querySelector(s);
const svg = {
 menu:'M1 8H23M1 16H23', search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 heart:'M12 21C9 18 2 13.5 2 8.5A5.4 5.4 0 0 1 12 5.8A5.4 5.4 0 0 1 22 8.5C22 13.5 15 18 12 21Z',
 bag:'M4 7h16l1 15H3L4 7ZM8 9V6a4 4 0 0 1 8 0v3',
 close:'M5 5l14 14M19 5L5 19', filter:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 prev:'M15 5l-7 7 7 7', next:'M9 5l7 7-7 7'
};
const icon = k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${svg[k]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon));
const dialog=$('dialog'), input=$('#query'), hero=$('#hero'), grid=$('#grid');
const byId=id=>designs.find(p=>p.id===id);
const sizes=['XS','S','M','L'];
let saved=[], bag=[], filters={}, draft={}, limit=12, active, size='', view='', onlySaved=false;
try {
  const data=JSON.parse(localStorage.getItem('tappe.preview.v1'));
  saved=data.saved.filter(id=>byId(id));
  bag=data.bag.filter(x=>byId(x.id)&&sizes.includes(x.size));
} catch {}
function update(){
  try {localStorage.setItem('tappe.preview.v1',JSON.stringify({saved,bag}))} catch {}
  for(const [key,label,kind,n] of [['saved','Saved designs','heart',saved.length],['bag','Bag','bag',bag.length]]){
    const b=$('#'+key);
    b.setAttribute('aria-label',label+' ('+n+')');
    b.innerHTML=icon(kind)+(n?`<small>${n}</small>`:'');
  }
}
function photo(p,hand=false){
  const desc=hand?'on hand':p.index<0?'in the TAPPÉ box':'closeup';
  return `<span role="img" aria-label="${p.name} ${desc}, ${p.source}" class="photo ${p.index<0?(hand?'emerald':'box'):(p.index>=4?'season ':'')+(hand?'hands':'tips')+' p'+(p.index%4)}"></span>`;
}
// Editorial order is independent of sales and inventory.
const picks = [-1,4,0,7,3].map(i=>designs.find(p=>p.index===i)).filter(Boolean);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const campaigns = {
 '-1':'emerald-silk.jpeg',4:'glacier-silk.jpeg',0:'rosewater-silk.jpeg',
 7:'poppy-silk.jpeg',3:'moonveil-silk.jpeg'
};
function cover(p,i){
 const id=['emerald','glacier','rosewater','poppy','moonveil'][i];
 return '<img class="campaign '+id+'Art" src="'+campaigns[p.index]+'" fetchpriority="'+(i?'low':'high')+'" alt="'+p.name+', AI concept">';
}
function carousel(items,label,featured=false){
 const pictures=items.map(({p,hand},i)=>`<button class="shot" data-hand="${hand}" data-action="product" data-id="${p.id}" aria-label="View ${p.name}" ${i?'inert':''}>${featured?cover(p,i):photo(p,hand)}</button>`).join('');
 const dots=items.map(({p,hand},i)=>`<button data-action="dot" data-id="${i}" aria-label="Show ${featured?p.name:hand?'on hand':p.index<0?'box':'closeup'}, ${i+1} of ${items.length}" aria-pressed="${i===0}"></button>`).join('');
 return `<div class="visual" role="group" aria-roledescription="carousel" aria-label="${label}" data-pos="0">
   <div class="window"><div class="track">${pictures}</div></div>
   <button class="edge left" data-action="left" aria-label="Previous ${featured?'pick':'photo'}" hidden>${icon('prev')}</button>
   <button class="edge right" data-action="right" aria-label="Next ${featured?'pick':'photo'}" ${items.length<2?'hidden':''}>${icon('next')}</button>
   <div class="dots">${dots}</div>
${featured?'<span class="previewLabel">AI preview</span>':''}${featured?'':heart(items[0].p)}
 </div>`;
}
function caption(p,featured){
 return `<div class="caption">
  <span class="kicker">${featured?'Studio picks':p.length+' '+p.shape+' · '+p.finish}</span>
  <h2 aria-live="polite">${p.name}</h2>
  <div class="buy"><button class="solid" data-action="product" data-id="${p.id}">Choose size · $18</button>${featured?heart(p):''}<button class="all" data-action="shop">Shop all</button></div>
 </div>`;
}
function heroRender(){
 const first=picks[0];
 hero.innerHTML=`<article class="scene picks" aria-label="Studio picks" style="--tone:${first.hex}14">
   ${carousel(picks.map((p,i)=>({p,hand:p.index!==3})),'Studio picks',true)}
   ${caption(first,true)}
 </article>`+designs.map((p,i)=>`<article class="scene" aria-label="${p.name}, ${i+1} of ${designs.length}" style="--tone:${p.hex}14">
   ${carousel([{p,hand:i%2!==0},{p,hand:i%2===0}],p.name+' photos')}
   ${caption(p,false)}
 </article>`).join('');
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries){
   if(e.intersectionRatio>.4)e.target.classList.add('seen');
   if(!e.isIntersecting)e.target.classList.remove('seen');
  }
 },{root:hero,threshold:[0,.41]});
 [...hero.children].forEach((scene,i)=>{
  observer.observe(scene);
  const visual=scene.querySelector('.visual');
  swipe(scene,dir=>move(visual,Number(visual.dataset.pos)+dir));
  scene.insertAdjacentHTML('beforeend',`<div class="vertical">
   ${i?`<button aria-label="Previous design" data-action="prev">${icon('prev')}</button>`:''}
   ${i<designs.length?`<button aria-label="Next design" data-action="next">${icon('next')}</button>`:''}
  </div>`);
 });
 hero.children[0].classList.add('seen');
}
function move(v,n){
 const dots=v.querySelectorAll('.dots button');
 if(n<0||n>=dots.length||n===Number(v.dataset.pos))return;
 const scene=v.closest('.scene');
 v.dataset.pos=n;
 v.querySelector('.track').style.transform=`translate3d(${-n*100}%,0,0)`;
 dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',i===n));
 v.querySelectorAll('.shot').forEach((shot,i)=>shot.inert=i!==n);
 const focused=document.activeElement;
 v.querySelector('.left').hidden=n===0;
 v.querySelector('.right').hidden=n===dots.length-1;
 if(v.contains(focused)&&(focused.hidden||focused.inert))dots[n].focus({preventScroll:true});
 if(!scene.classList.contains('picks'))return;
 const p=picks[n];
 scene.style.setProperty('--tone',p.hex+'14');
 scene.querySelector('h2').textContent=p.name;
 scene.querySelector('.solid').dataset.id=p.id;
 scene.querySelector('.heart').outerHTML=heart(p);
 const h=scene.querySelector('h2');
 if(!reduced.matches)h.animate([{opacity:.3,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:380});
}
function advance(dir){
 const i=Math.round(hero.scrollTop/hero.clientHeight);
 if(!hero.children[i+dir])return;
 hero.scrollTo({top:(i+dir)*hero.clientHeight,behavior:reduced.matches?'instant':'smooth'});
 hero.focus({preventScroll:true});
}
function feed(home=false){
 dialog.close();document.body.classList.remove('browsing');window.scrollTo(0,0);
 if(home){hero.scrollTop=0;move(hero.querySelector('.visual'),0)}
 hero.focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{
 if(dialog.open||document.body.classList.contains('browsing')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();advance(e.key==='ArrowDown'?1:-1);
 }
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();
  const v=hero.children[Math.round(hero.scrollTop/hero.clientHeight)].querySelector('.visual');
  move(v,Number(v.dataset.pos)+(e.key==='ArrowRight'?1:-1));
 }
});
function swipe(el,callback){
 let start;
 el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 el.addEventListener('touchend',e=>{
  if(!start)return;
  const dx=start.clientX-e.changedTouches[0].clientX,dy=start.clientY-e.changedTouches[0].clientY;
  start=null;
  if(Math.abs(dx)>Math.max(34,Math.abs(dy)*1.35)){
   if(e.cancelable)e.preventDefault();
   callback(dx>0?1:-1);
  }
 },{passive:false});
}
function menu(){
 const tiles=['French','Chrome','Jelly'].map(finish=>{
  const p=designs.find(d=>d.finish===finish);
  return `<button data-action="category" data-key="finish" data-id="${finish}">${photo(p,p.index===-1)}<span>${finish}</span></button>`;
 }).join('');
 const swatches=[...new Map(designs.map(p=>[p.colour,p.hex]))].map(([colour,hex])=>`<button data-action="category" data-key="colour" data-id="${colour}" aria-label="${colour}" title="${colour}" style="--shade:${hex}"></button>`).join('');
 openPanel('TAPPÉ',`<div class="menu">
  <button class="quick" data-action="search">${icon('search')}Search designs</button>
  <div class="menuMain"><button data-action="shop">Shop all <small>${designs.length}</small></button><button data-action="home">Studio picks</button></div>
  <div class="tiles">${tiles}</div>
  <div class="line"><span class="kicker">Colour</span><button class="under" data-action="menuFilters">All filters</button></div>
  <div class="palette">${swatches}</div>
  <button class="savedRow" data-action="saved">${icon('heart')} Saved <span>${saved.length}</span></button>
  <div class="support"><button data-action="size">Size guide</button><button data-action="delivery">Delivery</button></div>
 </div>`,'menuPanel');
}
function results(f=filters){
 const items=matching(onlySaved?designs.filter(p=>saved.includes(p.id)):designs,input.value,f);
 if($('#sort').value==='name')items.sort((a,b)=>a.name.localeCompare(b.name));
 if($('#sort').value==='length')items.sort((a,b)=>['Short','Medium','Long'].indexOf(a.length)-['Short','Medium','Long'].indexOf(b.length));
 return items;
}
function heart(p){
 const on=saved.includes(p.id);
 return `<button class="heart" aria-label="${on?'Unsave':'Save'} ${p.name}" aria-pressed="${on}" data-action="heart" data-id="${p.id}">${icon('heart')}</button>`;
}
function render(){
 const items=results(),n=items.length;
 $('#collection').textContent=onlySaved?'Saved designs':'Shop all';
 $('#count').textContent=n+' design'+(n===1?'':'s');
 $('#clear').hidden=!input.value;
 const chips=Object.entries(filters).flatMap(([k,values])=>values.map(v=>`<button data-action="chip" data-key="${k}" data-id="${v}">${v} ×</button>`));
 $('#filter').innerHTML=icon('filter')+' Filters'+(chips.length?' ('+chips.length+')':'');
 $('#chips').innerHTML=chips.join('')+((onlySaved||chips.length)?'<button class="under" data-action="shop">Show all</button>':'');
 grid.innerHTML=items.slice(0,limit).map((p,i)=>`<article>
 <button class="card" aria-label="${p.name}, ${p.length} ${p.shape.toLowerCase()}, $18" data-action="product" data-id="${p.id}" data-hand="true"><span class="pair">${photo(p,true)}<span aria-hidden="true">${photo(p,false)}</span></span>
 <span class="line"><strong>${p.name}</strong><span>$18</span></span>
 <span class="meta">${p.length} ${p.shape.toLowerCase()}</span></button>${heart(p)}</article>`).join('')||
 `<div class="empty">${onlySaved&&!saved.length?'Tap a heart to save a design.':'No designs match this selection.'}<br><button class="under" data-action="shop">Browse all designs</button></div>`;
 $('#more').hidden=n<=limit;
}
function openPanel(title,html,kind){
 view=kind;$('#title').textContent=title;
 $('#panel').innerHTML=html;
 dialog.className=kind;
 if(kind==='menuPanel')$('#title').innerHTML=$('.logo').innerHTML;
 if(!dialog.open)dialog.showModal();else dialog.querySelector('[data-action=close]').focus({preventScroll:true});
 dialog.scrollTop=0;
}
function browse(reset=true){
 dialog.close();
 if(reset){filters={};input.value='';onlySaved=false;$('#sort').value='featured'}
 document.body.classList.add('browsing');limit=12;render();window.scrollTo(0,0);
}
let freshFilters=false;
function showFilters(fresh=false){
 freshFilters=fresh;
 draft=fresh?{}:JSON.parse(JSON.stringify(filters));
 openPanel('Filters',facets.map(k=>`<fieldset><legend>${k==='source'?'Image source':k}</legend>
 ${[...new Set(designs.map(p=>p[k]))].map(v=>`<label class="option"><input type="checkbox" data-key="${k}" value="${v}" ${draft[k]?.includes(v)?'checked':''}>
 <span>${k==='colour'?`<i style="background:${designs.find(p=>p.colour===v).hex}"></i>`:''}${v}</span></label>`).join('')}</fieldset>`).join('')+
 '<div class="bottom"><button class="under" data-action="reset">Reset</button><button id="apply" class="solid" data-action="apply"></button></div>','filters');
 filterCount();
}
function filterCount(){
 const n=freshFilters?matching(designs,'',draft).length:results(draft).length;
 $('#apply').textContent='Show '+n+' design'+(n===1?'':'s');
 $('#apply').disabled=!n;
}
dialog.onchange=e=>{
 const k=e.target.dataset.key;
 if(!k)return;
 draft[k]=Array.from(dialog.querySelectorAll('input:checked')).filter(x=>x.dataset.key===k).map(x=>x.value);
 filterCount();
};
const fitting='<p>Measure the widest part of each nail with soft tape, following the curve. Check both hands. Preview sizes are examples until the studio chart is confirmed.</p>';
function product(p,hand){
 active=p;size='';
 openPanel(p.name,`<div id="gallery">${photo(p,hand)}</div>
 <div class="switch"><button data-action="tips" aria-pressed="${!hand}">${p.index<0?"Box":"Closeup"}</button><button data-action="hands" aria-pressed="${hand}">On hand</button></div>
 <div class="line"><small>${p.source} · ${p.length} ${p.shape.toLowerCase()}</small>${heart(p)}</div>
 <details><summary>Size guide</summary>${fitting}</details>
 <div class="sizes" role="group" aria-label="Choose size">${sizes.map(s=>`<button class="outline" data-action="sizePick" data-id="${s}" aria-pressed="false">${s}</button>`).join('')}</div>
 <button id="add" class="solid wide" disabled data-action="add">Choose size · $18 CAD</button><p class="bonus">Any two for $32 CAD · Save $4</p>`,'product');
 swipe($('#gallery'),dir=>changePhoto(dir>0));
}
function changePhoto(hand){
 $('#gallery').innerHTML=photo(active,hand);
 dialog.querySelectorAll('.switch button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.action==='hands')===hand));
}
function showBag(){
 const {subtotal,savings,total}=price(bag.length);
 openPanel('Your bag',bag.length?(bag.length%2?'<button class="under" data-action="shop">Add another set for $14 CAD</button>':'')+bag.map(({id,size},i)=>{
 const p=byId(id);
 return `<div class="item">${photo(p)}<div><b>${p.name}</b><br><small>Size ${size}</small></div><div>$18<br><button class="under" data-action="remove" data-id="${i}">Remove</button></div></div>`}).join('')+
 `<p class="line">Subtotal <span>$${subtotal}</span></p>${savings?`<p class="line">Pair savings <span>−$${savings}</span></p>`:''}
 <h3 class="line">Total <span>$${total} CAD</span></h3><button class="solid wide" data-action="preview">Preview checkout</button>
 <button class="wide under" data-action="close">Keep browsing</button>`:
 '<p>Your bag is empty.</p><button class="solid" data-action="shop">Shop all</button>','cart');
}
input.oninput=()=>{limit=12;render()};
$('#sort').onchange=render;
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]'); if(!b)return;
 const {action,id,key}=b.dataset;
 switch(action){
 case 'feed':feed();break;
 case 'home':feed(true);break;
 case 'left':case 'right':case 'dot':{
  const v=b.closest('.visual');
  move(v,action==='dot'?Number(id):Number(v.dataset.pos)+(action==='right'?1:-1));
  break;
 }
 case 'category':onlySaved=false;filters={[key]:[id]};input.value='';$('#sort').value='featured';browse(false);break;
 case 'menuFilters':showFilters(true);break;
 case 'try':input.value=id;limit=12;render();input.focus({preventScroll:true});break;
 case 'menu':menu();break;
 case 'close':dialog.close();break;
 case 'shop':browse();break;
 case 'search':browse();input.focus({preventScroll:true});break;
 case 'clear':input.value='';render();input.focus();break;
 case 'saved':filters={};onlySaved=true;input.value='';browse(false);break;
 case 'prev':advance(-1);break;
 case 'next':advance(1);break;
 case 'filters':showFilters();break;
 case 'reset':draft={};dialog.querySelectorAll('input').forEach(x=>x.checked=false);filterCount();break;
 case 'apply':if(freshFilters){input.value='';onlySaved=false;$('#sort').value='featured'}filters=draft;browse(false);break;
 case 'chip':filters[key]=filters[key].filter(v=>v!==id);render();break;
 case 'more':limit+=12;render();break;
 case 'product':{
  const scene=b.closest('.scene');
  const shot=scene?.querySelector('.shot:not([inert])')||b;
  const alternate=b.classList.contains('card') && e.pointerType==='mouse' && b.matches(':hover') && matchMedia('(hover:hover)').matches;
  product(byId(id),alternate?false:shot.dataset.hand==='true');break;
 }
 case 'tips':case 'hands':changePhoto(action==='hands');break;
 case 'heart':{const container=b.closest('article');const inGrid=grid.contains(b);saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];update();if(document.body.classList.contains('browsing'))render();
 hero.querySelectorAll('.heart[data-id="'+id+'"]').forEach(h=>h.outerHTML=heart(byId(id)));
 if(dialog.open)b.outerHTML=heart(byId(id));
 const source=dialog.open?dialog:inGrid?grid:container;
 (source.querySelector('.heart[data-id="'+id+'"]')||$('#saved')).focus({preventScroll:true});break;}
 case 'sizePick':size=id;dialog.querySelectorAll('.sizes button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#add').disabled=false;$('#add').textContent='Add to bag · $18 CAD';break;
 case 'add':if(size){bag.push({id:active.id,size});update();showBag()}break;
 case 'bag':showBag();break;
 case 'remove':bag.splice(Number(id),1);update();showBag();break;
 case 'preview':openPanel('Checkout preview',`<p>${bag.length} set${bag.length===1?'':'s'} · $${price(bag.length).total} CAD before shipping and tax.</p><p>No payment is collected and no order will be placed.</p><button class="solid" data-action="bag">Back to bag</button>`,'checkout');break;
 case 'size':openPanel('Size guide',fitting,'guide');break;
 case 'delivery':openPanel('Delivery','<p>Richmond &amp; Vancouver, BC. Pickup and postage options are still being confirmed. This preview does not accept orders.</p>','guide');break;
 }
});
$('#suggest').innerHTML=['Blue chrome','Red','Pearl','French'].map(q=>'<button data-action="try" data-id="'+q+'"><i style="--swatch:'+matching(designs,q,{})[0].hex+'"></i>'+q+'</button>').join('');
update();heroRender();render();


