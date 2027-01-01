// Two clay monsters pressed into one. The stronger one lends its body, mouth and hands; the weaker one its eyes, headgear, back pieces and clay.
const K=require('./clay-pen');const {C,DEFS,P,O,F,G,flat,roll,groove,pit,corner,frame,ball,flame,both,at,kit,last,SUIT,n}=K;
const SUITS={hearts:require('./clay-hearts'),diamonds:require('./clay-diamonds'),clubs:require('./clay-clubs'),spades:require('./clay-spades')};
/*
 * top: where the crown of the head is, and how wide the head is there. slot: where eyes go, [y, width, height].
 * eyes: the room its own eyes take up. mid: middle and half-width of the body, for pieces that stick out behind.
 * clay: the body's colours, first the one it lends. brow: for a glare over somebody else's eyes.
 * gear: where the headgear stands when it isn't the crown. lump: clay to put eyes on when the body has no forehead.
 */
const M={
hearts:{
2:{top:[146,90],slot:[234,92,46],eyes:[226,82,62],mid:[230,82],clay:['#FF7A2E'],brow:'#B8401A',hat:()=>flame(-30,8,.62,'#FF7A2E','#FFC63A',-22)+flame(30,8,.62,'#FF7A2E','#FFC63A',20)+flame(0,10,.95,'#FF8A2E','#FFD24A')},
3:{top:[126,130],slot:[188,116,58],eyes:[184,112,74],mid:[216,86],clay:['#F0395F'],brow:'#8E1040'},
4:{top:[114,150],slot:[170,112,44],eyes:[170,116,44],mid:[200,90],clay:['#F0702E','#E8622A'],brow:'#7A2418'},
5:{top:[122,140],slot:[170,130,46],eyes:[164,130,62],mid:[218,84],clay:['#D92B62'],brow:'#6E0E3C'},
6:{top:[126,150],slot:[192,114,46],eyes:[184,142,56],mid:[212,92],clay:['#C4283C'],brow:'#5E0A1E'},
7:{top:[84,120],slot:[158,116,46],eyes:[150,134,62],mid:[180,80],clay:['#B23428','#7E1E22'],brow:'#4A0E18'},
8:{top:[70,110],slot:[134,124,50],eyes:[124,154,66],mid:[140,78],clay:['#C41E30','#A8182A'],brow:'#5E0A1C'},
9:{top:[52,140],slot:[134,144,58],eyes:[128,184,88],mid:[180,92],clay:['#8E1420'],brow:'#3A0610'},
10:{top:[80,180],slot:[120,160,58],eyes:[118,146,68],mid:[220,124],clay:['#B01C58'],brow:'#5E0A36'}},
diamonds:{
2:{top:[196,110],slot:[232,108,40],eyes:[234,130,50],mid:[250,80],clay:['#DDA557'],brow:'#8A5A24'},
3:{top:[160,130],slot:[220,118,58],eyes:[216,118,66],mid:[236,88],clay:['#96562E'],brow:'#4E2812'},
4:{top:[114,110],slot:[150,124,58],eyes:[146,152,76],mid:[240,92],clay:['#1FB8AE','#14A09A'],brow:'#0B4A54'},
5:{top:[84,80],slot:[182,104,76],eyes:[180,84,84],mid:[196,76],clay:['#35D9CF'],brow:'#0E6C7E',thin:.45},
6:{top:[98,150],slot:[160,140,46],eyes:[160,172,52],mid:[210,104],clay:['#B5652F'],brow:'#5E2C14'},
7:{top:[56,130],slot:[118,124,46],eyes:[117,124,40],mid:[200,110],clay:['#D4A95C','#C2934A'],brow:'#6E4A1C',under:()=>pit('M-62 102Q-62 98-56 98H56Q62 98 62 102L58 132Q58 136 52 136H-52Q-58 136-58 132Z','#120818')},
8:{top:[104,110],slot:[172,120,52],eyes:[168,160,66],mid:[164,104],clay:['#C96A2E','#8E3F22'],brow:'#5A2010'},
9:{top:[148,110],slot:[196,134,52],eyes:[200,160,58],mid:[230,104],clay:['#5E4584','#4C3768'],brow:'#241638'},
10:{top:[50,140],slot:[132,170,60],eyes:[118,214,92],mid:[190,112],clay:['#6A4630'],brow:'#2E1A14'}},
clubs:{
2:{top:[140,110],gear:[206,166],slot:[244,86,36],eyes:[244,72,28],mid:[235,70],clay:['#E2A555'],brow:'#55331F'},
3:{top:[90,150],gear:[200,214],slot:[234,86,38],eyes:[231,80,38],mid:[230,90],clay:['#E8485A'],body:['#F6E4C2'],brow:'#8A6A40'},
4:{top:[94,90],slot:[172,104,48],eyes:[174,118,42],mid:[200,66],clay:['#4DB964'],brow:'#1E5E34'},
5:{top:[48,120],slot:[98,132,58],mid:[150,90],clay:['#62C456','#4FB04E'],brow:'#1E5E2E',hat:1},
6:{top:[104,110],slot:[172,112,46],eyes:[162,124,58],mid:[188,82],clay:['#4C8A3C'],body:['#4C8A3C','#8CC653'],brow:'#1E4418'},
7:{top:[90,120],slot:[162,114,54],eyes:[158,130,72],mid:[200,75],clay:['#8A5A34'],brow:'#3A2014'},
8:{top:[74,90],slot:[114,104,46],eyes:[60,150,100],mid:[206,80],clay:['#F04C92'],body:['#F2A03C'],brow:'#8E1E5E',stalks:96,lump:()=>P('M0 62C44 62 66 92 64 128C60 156 30 160 0 160C-30 160-60 156-64 128C-66 92-44 62 0 62Z','#F04C92','L')},
9:{top:[78,130],slot:[150,126,50],eyes:[150,162,68],mid:[190,80],clay:['#F0E6CC'],brow:'#8E7A52'},
10:{top:[84,160],gear:[92,200],slot:[140,150,58],eyes:[138,204,86],mid:[170,100],clay:['#5E3A24'],brow:'#25120C'}},
spades:{
2:{top:[184,100],slot:[216,118,58],eyes:[204,128,86],mid:[243,70],clay:['#5C95F2'],brow:'#1E3E94',hat:1},
3:{top:[92,140],gear:[212,186],slot:[164,122,54],eyes:[164,114,52],mid:[200,90],clay:['#B98CF8'],brow:'#4A2A8A'},
4:{top:[146,110],slot:[190,108,50],eyes:[144,112,54],mid:[250,92],clay:['#F0585C'],brow:'#8E1E34',hat:1,lump:()=>P('M0 140C46 140 72 168 72 204C72 236 40 244 0 244C-40 244-72 236-72 204C-72 168-46 140 0 140Z','#F0585C','L')},
5:{top:[110,140],slot:[184,124,64],eyes:[180,122,78],mid:[204,98],clay:['#F7B53A'],brow:'#9A4E14'},
6:{top:[120,130],slot:[162,122,48],eyes:[158,140,58],mid:[220,92],clay:['#4A4E9E','#5A60B8'],brow:'#1E2054'},
7:{top:[50,70],slot:[112,92,46],eyes:[112,96,44],mid:[220,96],clay:['#5E86BC'],brow:'#243E6A',hat:1,face:()=>both(O(28,114,17,'#3E5E8E','M',17)+O(28,115,13.5,'#05060C','S')+flat(23,109,3.6,'#fff',3,.9)+P('M4 108C14 92 40 86 54 102C38 98 20 102 8 116Z','#243E6A','M'))},
8:{top:[30,140],slot:[154,154,58],eyes:[144,190,74],mid:[150,96],clay:['#C4447E'],brow:'#56123E',hat:1},
9:{top:[40,110],slot:[96,118,50],eyes:[94,160,62],mid:[130,92],clay:['#1FA88E'],brow:'#06383C'},
10:{top:[52,150],slot:[120,166,62],eyes:[118,212,88],mid:[190,110],clay:['#2A3478','#333F90'],brow:'#0C1030'}}};
// Headgear for monsters that wear none of their own, standing on 0, 0
M.clubs[5].hat=()=>{const sn=(x,t,k)=>at(x,6,k,roll('M0 8C-8-10 6-20 0-36','#3E9A48',9,'M')+P('M-26-50C-24-26 24-26 26-50C14-44-14-44-26-50Z','#4FB04E','M')+F('M-22-52C-14-40 14-40 22-52Z','#8E1244')+[-16,-5,6,17].map(u=>F(`M${u-3.5}-44L${u}-58L${u+3.5}-44Z`,'#E9F5A0')).join('')+at(0,-54,1,P('M-27 0C-30-30 30-30 27 0C14-8-14-8-27 0Z','#62C456','M')+O(8,-15,4,'#3E9A48','S')+O(-9,-12,3,'#3E9A48','S')+[-18,-7,5,16].map(u=>F(`M${u-3.5}-6L${u}10L${u+3.5}-6Z`,'#F4FBC0')).join(''),-16),t);
 return sn(-34,-26,.8)+sn(36,24,.86)+sn(0,-2,1.12)};
M.spades[2].hat=()=>at(0,6,1.15,P('M-9 6C-12-16-8-26-2-34C-26-34-34-52-28-70C-18-58-8-58 2-52C10-62 22-66 34-62C34-42 22-32 8-32C6-22 8-10 10 6Z','#4F86E8','M')+groove('M-2-36L-18-56M4-38L22-54',3,.35));
M.spades[4].hat=()=>both(at(40,4,.72,roll('M0 14C2-4 6-10 8-22','#D8444E',17,'M')+P('M6-14C-24-22-28-66-8-94C-6-70 2-62 10-56C12-70 20-88 36-96C44-68 38-22 6-14Z','#F0585C','L')+G('S',[[-4,-64,60],[2,-52,40],[18,-60,-40],[26,-74,-60]].map(([x,y,t])=>K.fang(x,y,8,11,t,0,'#FFE9D8')).join('')),10));
M.spades[7].hat=()=>P('M-34 12C-26-28-2-62 30-74C20-44 24-14 36 12C14 20-14 20-34 12Z','#5E86BC','L')+groove('M-8-4C-4-22 4-38 14-50M10 0C10-16 14-30 18-40',3.5,.35);
M.spades[8].hat=()=>{const arm=at(0,0,1,roll('M12 8C14-24 46-30 44-54C42-70 24-68 26-56','#C4447E',15,'M')+[[15,-12,4.6],[28,-27,4.4],[39,-42,4],[37,-60,3.4]].map(([x,y,r])=>O(x,y,r,'#FFB8C8','S')+flat(x,y,r*.4,'#3A0E4A')).join(''));return both(arm)+O(0,2,17,'#C4447E','M',12)};

const split=pic=>{const out=[];let l='room';pic.split(/(<!--\w+-->)/).forEach(s=>{const m=s.match(/^<!--(\w+)-->$/);if(m)l=m[1];else if(s)out.push([l,s])});return out};
const parts=(suit,v)=>{SUITS[suit][v]();return split(last.pic)};
const only=(ps,...ls)=>ps.filter(p=>ls.includes(p[0])).map(p=>p[1]).join('');
const mid=(a,b,c)=>Math.max(a,Math.min(b,c));
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');

/** strong and weak: {suit, value}, the stronger first */
function fusion(strong,weak,bare){
 const s=M[strong.suit][strong.value],w=M[weak.suit][weak.value],sp=parts(strong.suit,strong.value),wp=parts(weak.suit,weak.value);
 const power=+strong.value+ +weak.value;
 // the two clays, pressed together down the middle
 const marble=(c,i)=>`<pattern id="mx${i}" patternUnits="userSpaceOnUse" x="-170" y="-60" width="340" height="480"><g transform="translate(170 60)"><rect x="-170" y="-60" width="340" height="480" fill="${c}"/><path d="M26-60C-8 10 54 46 20 92C-10 130 40 150 30 190C22 226-22 232 8 272C34 306 0 340 14 420H170V-60Z" fill="${w.clay[0]}"/><path d="M-70 120C-50 104-34 120-44 138C-52 152-72 144-70 120ZM-92 226C-66 214-46 232-58 254C-70 270-98 254-92 226ZM-40 292C-28 280-12 290-18 304C-26 314-42 308-40 292ZM-36 66C-26 56-14 64-18 76C-24 86-38 80-36 66Z" fill="${w.clay[0]}"/><path d="M62 104C78 92 94 104 86 120C76 132 58 124 62 104ZM60 236C80 222 98 238 88 258C76 270 56 258 60 236ZM52 318C64 308 78 318 72 330C62 340 48 332 52 318Z" fill="${c}"/></g></pattern>`;
 const body=s.body||s.clay,tint=x=>(s.thin?x.replace(/opacity="\.(85|6|5|55)"\/>/g,(m,o)=>`opacity="${n(('0.'+o)*s.thin)}"/>`):x).split('\u0000').reduce((_,x)=>body.reduce((t,c,i)=>t.split(`fill="${c}"`).join(`fill="url(#mx${i})"`),x),'');
 // headgear: behind the head, or on top of it
 const [ty,tw]=s.top,[gy,gw]=w.gear||w.top;const gk=mid(.62,tw/gw,1.3);
 const wear=(x,dy=0)=>x?at(0,0,1,`<g transform="translate(0 ${n(ty+dy)}) scale(${n(gk)}) translate(0 ${-gy})">${x}</g>`):'';
 const behind=wear(only(wp,'topb')),cap=only(wp,'cap');
 const front=(w.hat?at(0,ty+6,mid(.8,tw/110,1.25),w.hat()):'')+(cap?'':wear(only(wp,'top')));
 const capped=cap?wear(only(wp,'topb')+cap,16):'';
 // back pieces round the body
 const bk=mid(.8,s.mid[1]/w.mid[1],1.3);const back=only(wp,'back');
 const rear=back?`<g transform="translate(0 ${s.mid[0]}) scale(${n(bk)}) translate(0 ${-w.mid[0]})">${back}</g>`:'';
 // eyes
 let eyes='';const [ey,ew,eh]=s.slot;
 if(!w.eyes)eyes=only(sp,'eyes');
 else if(w.stalks){const k=mid(.8,tw/w.eyes[1],1.12);eyes=`<g transform="translate(0 ${ty+36}) scale(${n(k)}) translate(0 ${-w.stalks})">${only(wp,'eyes')}</g>`}
 else{const k=Math.min(ew/w.eyes[1],eh*1.2/w.eyes[2],1.4);eyes=`<g transform="translate(0 ${ey}) scale(${n(k)}) translate(0 ${-w.eyes[0]})">${w.under?w.under():''}${w.face?w.face():weak.suit==='spades'&&+weak.value===4?wp.filter(p=>p[0]==='eyes').pop()[1]:only(wp,'eyes')}</g>`;
  if(+weak.value<5&&+strong.value>5){const q=ew/2,d=mid(4,(power-6)*1.5,16),y=ey-eh*.5;eyes+=both(P(`M${n(q*.06)} ${n(y+d+6)}C${n(q*.3)} ${n(y+d*.2)} ${n(q*.7)} ${n(y-d*.9)} ${n(q*1.12)} ${n(y-d*.8)}C${n(q*1.16)} ${n(y-d*.1)} ${n(q*.9)} ${n(y+d*.1)} ${n(q*.7)} ${n(y+d*.35)}C${n(q*.44)} ${n(y+d*.7)} ${n(q*.3)} ${n(y+d+9)} ${n(q*.14)} ${n(y+d+14)}C${n(q*.02)} ${n(y+d+14)} 0 ${n(y+d+10)} ${n(q*.06)} ${n(y+d+6)}Z`,s.brow,'M'))}}
 // the stronger one, piece by piece in its own order
 let out='',eyed=false,reared=false,topped=false;const lastBody=sp.map(p=>p[0]).lastIndexOf('body');
 const firstEyes=sp.findIndex(p=>p[0]==='eyes'),hasCap=sp.some(p=>p[0]==='cap');
 // the headgear behind goes in just before the clay of the head
 const headAt=s.lump?-1:sp.reduce((at,p,i)=>p[0]==='body'&&i<(firstEyes<0?99:firstEyes)?i:at,0);
 const put=()=>{let x='';if(!topped){x+=front+capped;topped=true}return x};
 sp.forEach(([l,x],i)=>{
  if(l==='room')return;
  if(l==='back'){out+=x;return}
  if(!reared&&!s.lump){out+=rear;reared=true}
  if(l==='topb'||l==='top')return;
  if(l==='cap'){out+=behind+tint(x)+put();return}
  if(l==='eyes'){if(!eyed&&!s.lump){eyed=true;out+=(hasCap?'':put())+eyes}return}
  out+=(i===headAt&&!hasCap?behind:'')+tint(x)});
 if(s.lump)out=behind+tint(s.lump())+out+put()+eyes;else if(!eyed)out+=put()+eyes;else if(!topped)out+=put();
 // big ones step down a little so their headgear fits between the two corners
 const f=ty<96?mid(.84,(352-94)/(352-ty),1):1;
 const room=only(sp,'room');
 const pic=room+`<g filter="url(#soft)" opacity=".4">${flat(44,150,70,w.clay[0],90)}</g>`+`<g transform="translate(0 ${n(352*(1-f))}) scale(${n(f)})">${(s.lump?rear:'')+out}</g>`;
 const same=strong.suit===weak.suit,a=SUIT[strong.suit].frame,b=SUIT[weak.suit].frame;
 const defs=DEFS+body.map(marble).join('')+(same?'':`<linearGradient id="fr" gradientUnits="userSpaceOnUse" x1="-125" y1="0" x2="125" y2="0"><stop offset=".3" stop-color="${a}"/><stop offset=".7" stop-color="${b}"/></linearGradient>`);
 return K.card(defs,pic,frame(same?a:'url(#fr)')+corner(strong.value,strong.suit)+corner(weak.value,weak.suit,1));
}
module.exports={fusion,M};
