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
function normalise(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/cat[ -]?eye/g,'cat eye').replace(/burgundy|wine/g,'red').replace(/purple/g,'lilac')
    .replace(/neutral/g,'nude').replace(/[^a-z0-9]+/g,' ').trim();
}
function matching(items, query, selected) {
  const tokens = normalise(query).split(' ');
  return items.filter(p => {
    if (!facets.every(key => !selected[key]?.length || selected[key].includes(p[key]))) return false;
    const text = normalise([p.name,p.id,...facets.map(k=>p[k])].join(' '));
    return tokens.every(word => text.includes(word));
  });
}
function price(count) {
  const subtotal=count*18, savings=Math.floor(count/2)*4;
  return {subtotal,savings,total:subtotal-savings};
}
if (typeof module !== 'undefined') module.exports={designs,matching,price,facets};
