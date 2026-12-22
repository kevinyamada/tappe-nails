// Keep ids stable. The index selects a quadrant from the two original concept sheets.
const designs = [
  {id:'emerald', name:'Emerald French', colour:'Green', hex:'#185140', length:'Short', shape:'Almond', finish:'French', source:'AI concept', index:-1, description:'A sheer pink base with a deep green tip. Paired with a fine green crescent at the base.'},
  {id:'rosewater', name:'Rosewater', colour:'Pink', hex:'#ce8989', length:'Short', shape:'Almond', finish:'Cat eye', source:'AI concept', index:0, description:'A fine line of light runs through this dusty rose shimmer.'},
  {id:'black-cherry', name:'Black Cherry', colour:'Red', hex:'#701a26', length:'Short', shape:'Square', finish:'Jelly', source:'AI concept', index:1, description:'Deep wine red with a translucent, high-gloss finish.'},
  {id:'milk-tea', name:'Milk Tea', colour:'Nude', hex:'#e1b39f', length:'Short', shape:'Squoval', finish:'French', source:'AI concept', index:2, description:'A fine white French tip on a warm, sheer nude base.'},
  {id:'moonveil', name:'Moonveil', colour:'Lilac', hex:'#b7a1cb', length:'Medium', shape:'Almond', finish:'Pearl', source:'AI concept', index:3, description:'A pearly lilac glaze with a cool blue reflection.'},
  {id:'glacier',name:'Glacier',colour:'Blue',hex:'#8cbbdc',length:'Medium',shape:'Almond',finish:'Chrome',source:'AI concept',index:4},
  {id:'umber',name:'Amber Tortoise',colour:'Brown',hex:'#925526',length:'Short',shape:'Round',finish:'Tortoiseshell',source:'AI concept',index:5},
  {id:'shell',name:'Sea Glass',colour:'White',hex:'#e5d8be',length:'Medium',shape:'Oval',finish:'Pearl',source:'AI concept',index:6},
  {id:'poppy',name:'Poppy',colour:'Red',hex:'#c52122',length:'Short',shape:'Square',finish:'Gloss',source:'AI concept',index:7}
];
const facets = ['colour','length','shape','finish'];
// Match equivalent ways customers describe the same set. Keep individual shade
// names specific (e.g. burgundy is Black Cherry, not every red).
function normalise(s){
 return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
   .replace(/[‐‑‒–—]/g,'-').replace(/\b(?:soft|rounded)[ -]square\b/g,'squoval')
   .replace(/\bcat['’]?s[ -]?eye\b/g,'cat eye')
   .replace(/\b(almond|square|oval|pearl|red|pink|blue|green)s\b/g,'$1').replace(/cat[ -]?eye/g,'cat eye').replace(/tortoise[ -]?shell/g,'tortoise')
   .replace(/rose[ -]?water/g,'rose water').replace(/moon[ -]?veil/g,'moon veil')
   .replace(/blackcherry/g,'black cherry').replace(/milktea/g,'milk tea')
   .replace(/\b(?:press[ -]?ons?|tappe|nails?|tips?|sets?|manicure|designs?|the|in|with|and|a|for|me|please|show|style|shapes?|colou?rs?|finish)\b/g,' ')
   .replace(/[^a-z0-9]+/g,' ').trim();
}
const descriptors={
 '-1':'sheer forest dark green double reverse',
 0:'dusty blush shimmer magnetic velvet rosewater',
 1:'translucent burgundy wine maroon dark oxblood cherry glossy',
 2:'sheer warm neutral beige nude white micro classic natural',
 3:'lavender purple iridescent glazed moonveil',
 4:'light pale ice icy metallic silver baby sky powder',
 5:'caramel tortoise amber spotted',
 6:'ivory shell seashell pearly cream textured milky',
 7:'scarlet bright cherry glossy tomato'
};
function words(p){
 return [...normalise([p.name,p.id,...facets.map(k=>p[k]),descriptors[p.index]].join(' ')).split(' '),p.name.toLowerCase().replace(/ /g,'')];
}
// One insertion, deletion, substitution or swapped pair. Avoid fuzzy matches
// on very short words, where a single change can mean a different colour.
function near(a,b){
 if(a.length<4||Math.abs(a.length-b.length)>1||/\d/.test(a+b))return false;
 let i=0;
 while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1) ||
   (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function matching(items,query,selected={}){
 const tokens=normalise(query).split(' ').filter(Boolean);
 const rows=items.map(p=>({p,words:words(p),score:0}));
 for(const token of tokens){
  const exact=rows.some(r=>r.words.includes(token));
  const hasPrefix=rows.some(r=>r.words.some(w=>w.startsWith(token)));
  for(const r of rows){
   const hit=r.words.some(w=>w===token || (!exact && w.startsWith(token)));
   if(!hit && (hasPrefix||!r.words.some(w=>near(token,w))))r.score=Infinity;
   else if(!normalise(r.p.name).split(' ').some(w=>w.startsWith(token)))r.score+=hit?1:2;
  }
 }
 return rows.filter(({p,score})=>Number.isFinite(score)&&facets.every(k=>!selected[k]?.length||selected[k].includes(p[k])))
  .sort((a,b)=>a.score-b.score).map(r=>r.p);
}
// Rank partial matches separately so the exact result count stays truthful.
function related(items,query){
 const scores=new Map();
 for(const token of new Set(normalise(query).split(' ').filter(t=>t.length>=3))){
  for(const p of matching(items,token))scores.set(p,(scores.get(p)||0)+1);
 }
 return [...scores.keys()].sort((a,b)=>scores.get(b)-scores.get(a)).slice(0,3);
}
function groupBag(bag){
 const groups=new Map();
 bag.forEach(({id,size})=>{
  const key=id+':'+size;
  if(!groups.has(key))groups.set(key,{id,size,quantity:0});
  groups.get(key).quantity++;
 });
 return [...groups.values()];
}
function editBag(bag,id,from,op,to){
 const matches=x=>x.id===id&&x.size===from;
 const i=bag.findIndex(matches);
 if(i<0)return bag;
 if(op==='plus')return [...bag,{id,size:from}];
 if(op==='minus')return bag.filter((_,index)=>index!==i);
 if(op==='resize')return bag.map(x=>matches(x)?{id,size:to}:x);
 if(op==='remove'||op==='later')return bag.filter(x=>!matches(x));
 return bag;
}
function price(count) {
  const subtotal=count*18, savings=Math.floor(count/2)*4;
  return {subtotal,savings,total:subtotal-savings};
}
if (typeof module !== 'undefined') module.exports={designs,matching,related,price,facets,groupBag,editBag};
