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
const storageKey='tappe.preview.v1';
let memoryOnly=false, recent=[], undoLine=null, undoSave=null, undoTimer;
function restore(raw){
 const data=JSON.parse(raw||'{}')||{};
 saved=[...new Set(Array.isArray(data.saved)?data.saved.filter(id=>byId(id)):[])];
 bag=Array.isArray(data.bag)?data.bag.filter(x=>x&&byId(x.id)&&sizes.includes(x.size)):[];
}
try{restore(localStorage.getItem(storageKey))}catch{}
function update(write=true){
 if(write)try{localStorage.setItem(storageKey,JSON.stringify({saved,bag}));memoryOnly=false}catch{memoryOnly=true}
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
 hideNotice();previousCollection=null;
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
// One source for shortcuts, search results and the collection.
const shortcuts=['Blue chrome','Red','Pearl','French'];
function swatches(){
 return shortcuts.map(q=>{
  const p=matching(designs,q)[0];
  return p?`<button data-action="try" data-id="${q}"><i style="--swatch:${p.hex}"></i>${q}</button>`:'';
 }).join('');
}
function mini(p,save=true){
 return `<div class="match">
 <button class="matchLink" data-action="product" data-id="${p.id}" data-hand="true" aria-label="View ${p.name}, ${p.length} ${p.shape.toLowerCase()}, $18">
 ${photo(p,true)}<span><strong>${p.name}</strong><small>${p.length} ${p.shape.toLowerCase()} · ${p.finish}</small></span><span>$18</span></button>
 ${save?heart(p):iconButton(p)}</div>`;
}
function iconButton(p){
 return `<button class="openSet" data-action="product" data-id="${p.id}" data-hand="true" aria-label="Choose size for ${p.name}">${icon('next')}</button>`;
}
let queryText='', searchScroll=0, fromPanel='';
function searchPanel(back=false){
 if(!back)queryText=document.body.classList.contains('browsing')&&!onlySaved?input.value:'';
 openPanel('Search',`<div class="findHead"><div class="searchbar">${icon('search')}<input id="find" type="search" placeholder="Colour, shape or design" aria-label="Search all designs" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="90"><button data-action="erase" class="under" hidden>Clear</button></div>
 <div class="quickShades">${swatches()}</div></div>
 <div id="matchLabel" class="kicker" role="status"></div><div id="matches"></div>
 <div class="searchFoot"><button class="solid wide" data-action="seeMatches"></button></div>`,'findPanel');
 const field=$('#find');
 field.value=queryText;
 field.oninput=()=>{
  queryText=field.value;dialog.scrollTop=0;searchResults();
 };
 field.onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Enter'){e.preventDefault();seeMatches(true)}
  if(e.key==='ArrowDown'){e.preventDefault();$('#matches .matchLink')?.focus()}
  if(e.key==='Escape'&&field.value){e.preventDefault();field.value='';field.oninput()}
 };
 $('#matches').onkeydown=e=>{
  const rows=[...dialog.querySelectorAll('.matchLink')],i=rows.indexOf(e.target);
  if(i<0||!['ArrowDown','ArrowUp'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='ArrowUp'&&!i)field.focus();
  else rows[i+(e.key==='ArrowUp'?-1:1)]?.focus();
 };
 searchResults();
 if(back)dialog.scrollTop=searchScroll;
 else{field.focus({preventScroll:true});field.select()}
}
function singleMatch(p){
 return `<div class="singleMatch">
   <div class="duet">
   <button class="matchLink" data-action="product" data-hand="true" data-id="${p.id}" aria-label="View ${p.name} on hand">${photo(p,true)}</button>
   <button class="matchLink" data-action="product" data-hand="false" data-id="${p.id}" aria-label="View ${p.name} ${p.index<0?'box':'closeup'}">${photo(p)}</button>
   </div>
   <div class="line"><strong>${p.name}</strong>${heart(p)}</div>
   <div class="line meta"><span>${p.length} ${p.shape.toLowerCase()} · ${p.finish}</span><span>$18 CAD</span></div>
 </div>`;
}
function searchResults(){
 const typed=!!queryText.trim(),items=matching(designs,queryText);
 const alternatives=typed&&!items.length?related(designs,queryText):[];
 const list=typed?items:recent.length?recent.map(byId):picks;
 dialog.querySelector('[data-action=erase]').hidden=!queryText;
 $('#matchLabel').textContent=typed?(items.length?items.length+' design'+(items.length===1?'':'s'):'No matches'):recent.length?'Recently viewed':'Studio picks';
 $('#matches').innerHTML=typed&&list.length===1?singleMatch(list[0]):list.slice(0,6).map(p=>mini(p)).join('')||
  `<div class="nothing">Try a colour or shape.</div><div class="kicker alternatives">${alternatives.length?'Related designs':'Studio picks'}</div>${(alternatives.length?alternatives:picks.slice(0,2)).map(p=>mini(p)).join('')}`;
 dialog.querySelector('[data-action=seeMatches]').textContent=typed&&items.length===1?'Choose size':typed&&items.length?'View '+items.length+' design'+(items.length===1?'':'s'):'Shop all';
}
function seeMatches(enter=false){
 const items=matching(designs,queryText);
 if(items.length===1&&queryText.trim()){product(items[0],true);return}
 if(enter&&!items.length){$('#find').blur();return}
 rememberCollection();onlySaved=false;filters={};$('#sort').value='featured';input.value=items.length?queryText.trim():'';
 browse(false);
}
function syncHearts(){
 document.querySelectorAll('.heart[data-id]').forEach(el=>{
  const p=byId(el.dataset.id),on=saved.includes(p.id);
  el.setAttribute('aria-pressed',on);
  el.setAttribute('aria-label',(on?'Unsave ':'Save ')+p.name);
 });
}
function hideNotice(){
 clearTimeout(undoTimer);$('#notice')?.remove();undoSave=null;
}
function notifySaved(p,wasSaved,previous){
 hideNotice();
 const toast=document.createElement('div');
 toast.id='notice';
 const msg=wasSaved?'Removed':memoryOnly?'Saved for this visit':'Saved';
 toast.innerHTML=`<span role="status">${p.name} · ${msg}</span>
  <button class="under" data-action="${wasSaved?'undoSave':'saved'}">${wasSaved?'Undo':'View'}</button>`;
 (dialog.open?dialog:document.body).append(toast);
 undoSave=previous;
 undoTimer=setTimeout(hideNotice,wasSaved?7000:3000);
 toast.onfocusin=()=>clearTimeout(undoTimer);
 toast.onfocusout=()=>{undoTimer=setTimeout(hideNotice,2500)};
}
function refreshSaved(){
 update();syncHearts();
 if(onlySaved&&document.body.classList.contains('browsing'))render();
}
function toggleSaved(b,id){
 undoLine=null;
 const wasSaved=saved.includes(id),previous=saved;
 saved=wasSaved?saved.filter(x=>x!==id):[...saved,id];
 refreshSaved();
 if(!b.isConnected&&!dialog.open)($('#grid .heart')||$('#saved')).focus({preventScroll:true});
 if(!reduced.matches&&b.isConnected)b.querySelector('svg').animate([{transform:'scale(.74)'},{transform:'scale(1.2)'},{transform:'none'}],{duration:285});
 notifySaved(byId(id),wasSaved,previous);
}
window.addEventListener('storage',e=>{
 if(e.key!==storageKey&&e.key!==null)return;
 try{restore(e.newValue)}catch{return}
 undoLine=null;hideNotice();update(false);syncHearts();
 if(document.body.classList.contains('browsing'))render();
 if(dialog.open&&view==='cart')showBag(true);
 if(dialog.open&&view==='product')productPrice();
 if(dialog.open&&view==='checkout')showBag();
 if(dialog.open&&view==='menuPanel')menu();
});
function results(f=filters){
 const items=matching(onlySaved?saved.slice().reverse().map(byId):designs,input.value,f);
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
 const noSaved=onlySaved&&!saved.length;
 $('#collection').textContent=onlySaved?'Saved':'Shop all';
 $('#count').textContent=n+' design'+(n===1?'':'s');
 $('#clear').hidden=!input.value;
 const chips=Object.entries(filters).flatMap(([k,values])=>values.map(v=>`<button data-action="chip" data-key="${k}" data-id="${v}" aria-label="Remove ${v} filter">${v} ×</button>`));
 $('#filter').innerHTML=icon('filter')+' Filters'+(chips.length?' ('+chips.length+')':'');
 $('#chips').innerHTML=chips.join('')+(chips.length?'<button class="under" data-action="resetResults">Clear all</button>':'');
 $('#bar').hidden=onlySaved&&saved.length<5&&!input.value;
 $('#suggest').hidden=onlySaved||!!input.value||!!chips.length;
 $('#filter').hidden=noSaved;
 $('.info').hidden=noSaved;
 $('#chips').hidden=noSaved;
 $('#sort').hidden=n<2;
 $('#sort').options[0].textContent=onlySaved?'Recently saved':'Featured';
 $('#savedLink').hidden=!onlySaved||noSaved;
 const list=noSaved?picks.slice(0,3):items.slice(0,limit);
 const lead=noSaved?`<div class="empty emptySaved">${icon('heart')}<p>Tap a heart to save a design.</p><button data-action="shop" class="under">Shop all</button></div>`:'';
 grid.innerHTML=lead+list.map(p=>`<article>
 <button class="card" aria-label="${p.name}, ${p.length} ${p.shape.toLowerCase()}, $18" data-action="product" data-id="${p.id}" data-hand="true"><span class="pair">${photo(p,true)}<span aria-hidden="true">${photo(p,false)}</span></span>
 <span class="line"><strong>${p.name}</strong><span>$18</span></span>
 <span class="meta">${p.length} ${p.shape.toLowerCase()}</span></button>${heart(p)}</article>`).join('')||
 `<div class="empty">No designs match.<br><button class="under" data-action="resetResults">${onlySaved?'See all saved':'Show all designs'}</button></div>`;
 $('#more').hidden=n<=limit;
}
function openPanel(title,html,kind){
 hideNotice();
 fromPanel=dialog.open?view:'';
 if(fromPanel==='findPanel')searchScroll=dialog.scrollTop;
 view=kind;
 const canReturn=kind==='product'&&['findPanel','cart'].includes(fromPanel)||kind==='guide'&&fromPanel==='menuPanel';
 $('#panelBack').hidden=!canReturn;$('#title').textContent=title;
 $('#panel').innerHTML=html;
 dialog.className=kind;
 if(kind==='menuPanel')$('#title').innerHTML=$('.logo').innerHTML;
 if(!dialog.open)dialog.showModal();else dialog.querySelector('[data-action=close]').focus({preventScroll:true});
 dialog.scrollTop=0;
}
let previousCollection=null;
function rememberCollection(){
 if(!document.body.classList.contains('browsing')){previousCollection=null;return}
 previousCollection={filters,q:input.value,onlySaved,sort:$('#sort').value,limit,y:window.scrollY};
}
function goBack(){
 if(!previousCollection){feed();return}
 const prev=previousCollection;previousCollection=null;
 onlySaved=prev.onlySaved;input.value=prev.q;filters=prev.filters;limit=prev.limit;
 $('#sort').value=prev.sort;render();window.scrollTo(0,prev.y);
}
function browse(reset=true){
 hideNotice();
 dialog.close();
 if(reset){previousCollection=null;filters={};input.value='';onlySaved=false;$('#sort').value='featured'}
 document.body.classList.add('browsing');limit=12;render();window.scrollTo(0,0);
}
let freshFilters=false;
function silhouette(name){
 const tips={
  Almond:'M3 19C3 10 8 2 12 1C16 2 21 10 21 19',
  Oval:'M3 19V12C3 -1 21 -1 21 12V19',
  Square:'M3 19V7H21V19',
  Round:'M3 19V16C3 3 21 3 21 16V19',
  Squoval:'M3 19V11Q3 7 7 7H17Q21 7 21 11V19'
 };
 return tips[name]?`<svg class="silhouette" viewBox="0 0 24 30" aria-hidden="true"><path d="${tips[name]}Q21 28 12 28Q3 28 3 19Z"/></svg>`:'';
}
function showFilters(fresh=false){
 freshFilters=fresh;
 draft=fresh?{}:JSON.parse(JSON.stringify(filters));
 openPanel('Filters',facets.map(k=>`<fieldset class="facet-${k}"><legend>${k==='source'?'Image source':k}</legend>
 ${[...new Set(designs.map(p=>p[k]))].map(v=>`<label class="option"><input type="checkbox" data-key="${k}" value="${v}" ${draft[k]?.includes(v)?'checked':''}>
 <span>${k==='shape'?silhouette(v):k==='colour'?`<i style="background:${designs.find(p=>p.colour===v).hex}"></i>`:''}${v}</span></label>`).join('')}</fieldset>`).join('')+
 '<div class="bottom"><button class="under" data-action="reset">Reset</button><button id="apply" class="solid" data-action="apply"></button></div>','filters');
 filterCount();
}
function filterCount(){
 const n=freshFilters?matching(designs,'',draft).length:results(draft).length;
 $('#apply').textContent='Show '+n+' design'+(n===1?'':'s');
 $('#apply').disabled=!n;
}
dialog.onchange=e=>{
 if(e.target.matches('.changeSize')){changeLine(e.target.closest('.bagRow'),'resize',e.target.value);return}
 const k=e.target.dataset.key;
 if(!k)return;
 draft[k]=Array.from(dialog.querySelectorAll('input:checked')).filter(x=>x.dataset.key===k).map(x=>x.value);
 filterCount();
};
const fitting='<p>Measure the widest part of each nail with soft tape, following the curve. Check both hands. Preview sizes are examples until the studio chart is confirmed.</p>';
function product(p,hand){
 active=p;size='';
 recent=[p.id,...recent.filter(id=>id!==p.id)].slice(0,4);
 openPanel(p.name,`<div id="gallery">${photo(p,hand)}</div>
 <div class="switch"><button data-action="tips" aria-pressed="${!hand}">${p.index<0?"Box":"Closeup"}</button><button data-action="hands" aria-pressed="${hand}">On hand</button></div>
 <div class="line"><small>${p.source} · ${p.length} ${p.shape.toLowerCase()}</small>${heart(p)}</div>
 <details><summary>Size guide</summary>${fitting}</details>
 <div class="sizes" role="group" aria-label="Choose size">${sizes.map(s=>`<button class="outline" data-action="sizePick" data-id="${s}" aria-pressed="false">${s}</button>`).join('')}</div>
 <button id="add" class="solid wide" disabled data-action="add">Choose size · $18 CAD</button><p class="bonus">Any two for $32 CAD · Save $4</p>`,'product');
 productPrice();
 swipe($('#gallery'),dir=>changePhoto(dir>0));
}
function changePhoto(hand){
 $('#gallery').innerHTML=photo(active,hand);
 dialog.querySelectorAll('.switch button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.action==='hands')===hand));
}
function productPrice(){
 const pair=bag.length%2===1;
 $('#add').disabled=!size;
 $('#add').textContent=(size?'Add to bag':'Choose size')+' · $'+(pair?14:18)+' CAD';
 $('.product .bonus').textContent=pair?'Pair savings · $4 off this set':'Any two for $32 CAD · Save $4';
}
function lineItem({id,size:fit,quantity}){
 const p=byId(id);
 return `<div class="bagRow" data-id="${id}" data-fit="${fit}">
 <button class="bagPhoto" aria-label="View ${p.name}" data-action="product" data-hand="true" data-id="${id}">${photo(p,true)}</button>
 <div class="lineDetails">
  <div class="line"><strong>${p.name}</strong><span>$${quantity*18}</span></div>
  <div class="line modify">
   <label>Size <select aria-label="Size for ${p.name}, currently ${fit}" class="changeSize">${sizes.map(v=>`<option ${v===fit?'selected':''}>${v}</option>`).join('')}</select></label>
   <div class="quantity"><button aria-label="Decrease ${p.name} ${fit} quantity" data-action="minus">−</button><span aria-live="polite">${quantity}</span><button aria-label="Increase ${p.name} ${fit} quantity" data-action="plus">+</button></div>
  </div>
  <div class="line rowActions"><button class="under" data-action="later">${saved.includes(id)?'Move to saved':'Save for later'}</button><button class="under" data-action="remove">${quantity>1?'Remove all '+quantity:'Remove'}</button></div>
 </div></div>`;
}
function showBag(preserve=false){
 const y=preserve?dialog.scrollTop:0;
 const {subtotal,savings,total}=price(bag.length);
 const extras=saved.filter(id=>!bag.some(x=>x.id===id)).map(byId);
 const undo=undoLine?`<div class="restore line"><span role="status">${undoLine.message}</span><button class="under" data-action="undoLine">Undo</button></div>`:'';
 const rows=groupBag(bag).map(lineItem).join('');
 const suggestions=extras.length?`<div class="savedExtras"><button data-action="saved" class="kicker">Saved ${icon('next')}</button>${extras.slice().reverse().slice(0,2).map(p=>mini(p,false)).join('')}</div>`:'';
 const summary=`<div class="checkoutArea">
 ${savings?`<div class="line">Subtotal <span>$${subtotal}</span></div><div class="line discount">Pair savings <span>−$${savings}</span></div>`:''}
 <h3 class="line" aria-live="polite">Total <span>$${total} CAD</span></h3>
 <button class="solid wide" data-action="preview">Preview checkout</button>
 <button class="wide under" data-action="close">Keep browsing</button></div>`;
 openPanel('Your bag',undo+(rows?rows+(bag.length%2?`<button class="bundle line" data-action="shop"><span>Add a set for $${price(bag.length+1).total-total} · $${price(bag.length+1).total} CAD total</span>${icon('next')}</button>`:'')+summary+suggestions:
  `<div class="emptyBag">${icon('bag')}<p>Your bag is empty.</p><button class="solid wide" data-action="shop">Shop all</button></div>${suggestions}`),'cart');
 dialog.scrollTop=y;
}
function changeLine(row,op,to){
 const {id,fit}=row.dataset;
 if(op==='resize'&&!sizes.includes(to))return;
 const previous=bag,previousSaved=saved;
 bag=editBag(bag,id,fit,op,to);
 if(op==='later'&&!saved.includes(id))saved=[...saved,id];
 const removed=!bag.some(x=>x.id===id&&x.size===fit);
 undoLine=removed?{previous,previousSaved,message:byId(id).name+(op==='later'?' saved':op==='resize'?' resized to '+to:' removed')}:null;
 refreshSaved();showBag(!removed);
 const match=[...dialog.querySelectorAll('.bagRow')].find(r=>r.dataset.id===id&&r.dataset.fit===(to||fit));
 const target=removed?dialog.querySelector('[data-action=undoLine]'):match?.querySelector('[data-action='+op+']');
 target?.focus({preventScroll:true});
}
function returnPanel(){
 const back=fromPanel;
 if(view==='product'&&back==='findPanel')searchPanel(true);
 else if(view==='product'&&back==='cart'||view==='checkout')showBag();
 else if(view==='guide'&&back==='menuPanel')menu();
 else dialog.close();
}
input.oninput=()=>{limit=12;render()};
input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){input.blur();const hits=results();if(hits.length===1)product(hits[0],true)}
 if(e.key==='Escape'&&input.value){e.preventDefault();input.value='';input.oninput()}};
dialog.addEventListener('close',()=>{if(!dialog.open)hideNotice()});
dialog.addEventListener('cancel',e=>{e.preventDefault();returnPanel()});
$('#sort').onchange=render;
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]'); if(!b)return;
 const {action,id,key}=b.dataset;
 switch(action){
 case 'feed':goBack();break;
 case 'home':feed(true);break;
 case 'left':case 'right':case 'dot':{
  const v=b.closest('.visual');
  move(v,action==='dot'?Number(id):Number(v.dataset.pos)+(action==='right'?1:-1));
  break;
 }
 case 'category':previousCollection=null;onlySaved=false;filters={[key]:[id]};input.value='';$('#sort').value='featured';browse(false);break;
 case 'menuFilters':showFilters(true);break;
 case 'try':if(dialog.open&&view==='findPanel'){$('#find').value=id;$('#find').oninput();$('#find').blur()}
 else{input.value=id;limit=12;render();input.blur()}break;
 case 'menu':menu();break;
 case 'close':dialog.close();break;
 case 'shop':browse();break;
 case 'search':searchPanel();break;
 case 'clear':input.value='';render();input.focus();break;
 case 'saved':if(!onlySaved)rememberCollection();filters={};onlySaved=true;$('#sort').value='featured';input.value='';browse(false);break;
 case 'prev':advance(-1);break;
 case 'next':advance(1);break;
 case 'filters':showFilters();break;
 case 'reset':draft={};dialog.querySelectorAll('input').forEach(x=>x.checked=false);filterCount();break;
 case 'apply':if(freshFilters){previousCollection=null;input.value='';onlySaved=false;$('#sort').value='featured'}filters=draft;browse(false);break;
 case 'chip':filters[key]=filters[key].filter(v=>v!==id);render();break;
 case 'more':limit+=12;render();break;
 case 'product':{
  const scene=b.closest('.scene');
  const shot=scene?.querySelector('.shot:not([inert])')||b;
  const alternate=b.classList.contains('card') && e.pointerType==='mouse' && b.matches(':hover') && matchMedia('(hover:hover)').matches;
  product(byId(id),alternate?false:shot.dataset.hand==='true');break;
 }
 case 'tips':case 'hands':changePhoto(action==='hands');break;
 case 'heart':toggleSaved(b,id);break;
 case 'undoSave':if(undoSave){saved=undoSave;hideNotice();refreshSaved()}break;
 case 'sizePick':size=id;dialog.querySelectorAll('.sizes button').forEach(x=>x.setAttribute('aria-pressed',x===b));productPrice();break;
 case 'add':if(size){bag=[...bag,{id:active.id,size}];undoLine=null;size='';update();showBag()}break;
 case 'bag':undoLine=null;showBag();break;
 case 'plus':case 'minus':case 'later':case 'remove':changeLine(b.closest('.bagRow'),action);break;
 case 'undoLine':if(undoLine){bag=undoLine.previous;saved=undoLine.previousSaved;undoLine=null;refreshSaved();showBag()}break;
 case 'returnPanel':returnPanel();break;
 case 'erase':$('#find').value='';$('#find').oninput();$('#find').focus();break;
 case 'seeMatches':seeMatches();break;
 case 'resetResults':filters={};input.value='';limit=12;render();window.scrollTo(0,0);break;
 case 'preview':openPanel('Checkout preview',`${groupBag(bag).map(({id,size,quantity})=>`<div class="reviewRow">${photo(byId(id),true)}<strong>${byId(id).name}</strong><span>${size} × ${quantity}</span></div>`).join('')}<p>${bag.length} set${bag.length===1?'':'s'} · $${price(bag.length).total} CAD before shipping and tax.</p><p>No payment is collected and no order will be placed.</p><button class="solid" data-action="bag">Back to bag</button>`,'checkout');break;
 case 'size':openPanel('Size guide',fitting,'guide');break;
 case 'delivery':openPanel('Delivery','<p>Richmond &amp; Vancouver, BC. Pickup and postage options are still being confirmed. This preview does not accept orders.</p>','guide');break;
 }
});
$('#suggest').innerHTML=swatches();
update(false);heroRender();render();


