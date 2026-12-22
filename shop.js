const $ = s=>document.querySelector(s);
const svg = {
 menu:'M2 5h20M2 12h20M2 19h20', search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 heart:'M12 21C-8 8 6-3 12 6c6-9 20 2 0 15Z',
 bag:'M4 7h16l1 15H3L4 7ZM8 9V6a4 4 0 0 1 8 0v3',
 close:'M5 5l14 14M19 5L5 19', filter:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 prev:'M15 5l-7 7 7 7', next:'M9 5l7 7-7 7'
};
const icon = k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${svg[k]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon));
const dialog=$('dialog'), input=$('#query'), hero=$('#hero'), grid=$('#grid');
const byId=id=>designs.find(p=>p.id===id);
const sizes=['XS','S','M','L'];
let saved=[], bag=[], slide=0, filters={}, draft={}, limit=12, active, size='', view='', onlySaved=false;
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
function heroRender(){
 hero.innerHTML=designs.map((p,i)=>{
 const flipped=i%2===1;
 return `<article class="scene" aria-label="${p.name}, ${i+1} of ${designs.length}" style="--tone:${p.hex}14">
  <div class="visual">
   <button class="shot" data-action="product" data-id="${p.id}" aria-label="View ${p.name}">${photo(p,flipped)}</button>
   <div class="modes"><button data-action="photo" data-id="${p.id}" data-hand="0" aria-pressed="${!flipped}">${p.index<0?'Box':'Closeup'}</button><button data-action="photo" data-id="${p.id}" data-hand="1" aria-pressed="${flipped}">On hand</button></div>
   ${heart(p)}
  </div>
  <div class="caption">
    <span class="kicker">${p.length} ${p.shape} · ${p.finish}</span>
    <h2>${p.name}</h2>
    <button class="solid" data-action="product" data-id="${p.id}">Choose size · $18</button>
    <div class="pager"><button aria-label="Previous design" data-action="prev" ${i?'':'disabled'}>${icon('prev')}</button>
    <span>${i+1} / ${designs.length}</span>
    <button aria-label="Next design" data-action="next" ${i===designs.length-1?'disabled':''}>${icon('next')}</button></div>
  </div></article>`;
 }).join('');
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries){
   if(e.intersectionRatio>.4)e.target.classList.add('seen');
   if(!e.isIntersecting)e.target.classList.remove('seen');
  }
 },{root:hero,threshold:[0,.41]});
 [...hero.children].forEach((scene,i)=>{
  observer.observe(scene);
  swipe(scene.querySelector('.visual'),dir=>flip(scene,designs[i],dir===1));
 });
 hero.children[0].classList.add('seen');
}
function flip(scene,p,on){
 scene.querySelector('.shot').innerHTML=photo(p,on);
 scene.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',Boolean(+b.dataset.hand)===on));
}
function advance(dir){
 const i=Math.round(hero.scrollTop/hero.clientHeight);
 const next=hero.children[i+dir];
 if(!next)return;
 hero.scrollTo({top:(i+dir)*hero.clientHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 hero.focus({preventScroll:true});
}
function feed(){
 dialog.close();document.body.classList.remove('browsing');window.scrollTo(0,0);
 hero.focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{
 if(dialog.open||document.body.classList.contains('browsing'))return;
 if(['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();advance(e.key==='ArrowDown'?1:-1);
 }
});
function swipe(el,callback){
 let x,y;
 el.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY};
 el.ontouchend=e=>{
  const dx=x-e.changedTouches[0].clientX,dy=y-e.changedTouches[0].clientY;
  if(Math.abs(dx)>Math.max(40,Math.abs(dy)*1.4))callback(dx>0?1:-1);
 };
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
 <button class="card" data-action="product" data-id="${p.id}">${photo(p,i%2===0)}
 <span class="line"><strong>${p.name}</strong><span>$18</span></span>
 <span class="meta">${p.length} ${p.shape.toLowerCase()}</span></button>${heart(p)}</article>`).join('')||
 `<div class="empty">${onlySaved&&!saved.length?'Tap a heart to save a design.':'No designs match this selection.'}<br><button class="under" data-action="shop">Browse all designs</button></div>`;
 $('#more').hidden=n<=limit;
}
function openPanel(title,html,kind){
 view=kind;$('#title').textContent=title;
 $('#panel').innerHTML=html;
 dialog.className=kind;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function browse(reset=true){
 dialog.close();
 if(reset){filters={};input.value='';onlySaved=false;$('#sort').value='featured'}
 document.body.classList.add('browsing');limit=12;render();window.scrollTo(0,0);
}
function showFilters(){
 draft=JSON.parse(JSON.stringify(filters));
 openPanel('Filters',facets.map(k=>`<fieldset><legend>${k==='source'?'Image source':k}</legend>
 ${[...new Set(designs.map(p=>p[k]))].map(v=>`<label class="option"><input type="checkbox" data-key="${k}" value="${v}" ${draft[k]?.includes(v)?'checked':''}>
 <span>${k==='colour'?`<i style="background:${designs.find(p=>p.colour===v).hex}"></i>`:''}${v}</span></label>`).join('')}</fieldset>`).join('')+
 '<div class="bottom"><button class="under" data-action="reset">Reset</button><button id="apply" class="solid" data-action="apply"></button></div>','filters');
 filterCount();
}
function filterCount(){
 const n=results(draft).length;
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
function product(p){
 active=p;size='';
 openPanel(p.name,`<div id="gallery">${photo(p,p.index<0)}</div>
 <div class="switch"><button data-action="tips" aria-pressed="${p.index>=0}">${p.index<0?"Box":"Closeup"}</button><button data-action="hands" aria-pressed="${p.index<0}">On hand</button></div>
 <div class="line"><small>${p.source} · ${p.length} ${p.shape.toLowerCase()}</small>${heart(p)}</div>
 <details><summary>Size guide</summary>${fitting}</details>
 <div class="sizes">${sizes.map(s=>`<button class="outline" data-action="sizePick" data-id="${s}" aria-pressed="false">${s}</button>`).join('')}</div>
 <button id="add" class="solid wide" disabled data-action="add">Choose size · $18 CAD</button>`,'product');
 swipe($('#gallery'),dir=>changePhoto(dir>0));
}
function changePhoto(hand){
 $('#gallery').innerHTML=photo(active,hand);
 dialog.querySelectorAll('.switch button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.action==='hands')===hand));
}
function showBag(){
 const {subtotal,savings,total}=price(bag.length);
 openPanel('Your bag',bag.length?bag.map(({id,size},i)=>{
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
 case 'photo':flip(b.closest('.scene'),byId(id),Boolean(+b.dataset.hand));break;
 case 'try':input.value=id;limit=12;render();input.focus({preventScroll:true});break;
 case 'menu':openPanel('Menu',`<nav class="menu">${[['feed','Swipe designs'],['shop','Shop all'],['search','Search designs'],['filters','Filter designs'],['saved','Saved designs'],['size','Size guide'],['delivery','Delivery']].map(([a,l])=>`<button data-action="${a}">${l}</button>`).join('')}</nav>`,'menuPanel');break;
 case 'close':dialog.close();break;
 case 'shop':browse();break;
 case 'search':browse();input.focus({preventScroll:true});break;
 case 'clear':input.value='';render();input.focus();break;
 case 'saved':filters={};onlySaved=true;input.value='';browse(false);break;
 case 'prev':advance(-1);break;
 case 'next':advance(1);break;
 case 'filters':showFilters();break;
 case 'reset':draft={};dialog.querySelectorAll('input').forEach(x=>x.checked=false);filterCount();break;
 case 'apply':filters=draft;browse(false);break;
 case 'chip':filters[key]=filters[key].filter(v=>v!==id);render();break;
 case 'more':limit+=12;render();break;
 case 'product':product(byId(id));break;
 case 'tips':case 'hands':changePhoto(action==='hands');break;
 case 'heart':saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];update();render();
 const matchingHeart=hero.querySelector('.heart[data-id="'+id+'"]');if(matchingHeart)matchingHeart.outerHTML=heart(byId(id));
 if(dialog.open)b.outerHTML=heart(byId(id));break;
 case 'sizePick':size=id;dialog.querySelectorAll('.sizes button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#add').disabled=false;$('#add').textContent='Add to bag · $18 CAD';break;
 case 'add':if(size){bag.push({id:active.id,size});update();showBag()}break;
 case 'bag':showBag();break;
 case 'remove':bag.splice(Number(id),1);update();showBag();break;
 case 'preview':openPanel('Checkout preview',`<p>${bag.length} set${bag.length===1?'':'s'} · $${price(bag.length).total} CAD before shipping and tax.</p><p>No payment is collected and no order will be placed.</p><button class="solid" data-action="bag">Back to bag</button>`,'checkout');break;
 case 'size':openPanel('Size guide',fitting,'guide');break;
 case 'delivery':openPanel('Delivery','<p>Richmond &amp; Vancouver, BC. Pickup and postage options are still being confirmed. This preview does not accept orders.</p>','guide');break;
 }
});
$('#suggest').innerHTML=['Blue chrome','Red','Pearl','French','Tortoiseshell'].map(q=>'<button data-action="try" data-id="'+q+'"><i style="--swatch:'+matching(designs,q,{})[0].hex+'"></i>'+q+'</button>').join('');
update();heroRender();render();
