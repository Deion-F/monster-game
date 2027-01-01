// What each family lends its traps: head, horns, hands, brow, teeth and mood. Hearts live in clay-traps.js.
const K=require('./clay-pen');const {C,P,O,F,G,flat,roll,groove,pit,ball,fang,block,both,at,n,rng}=K;
const rp=(p,r=10)=>p.map((b,i)=>{const a=p[(i+p.length-1)%p.length],c=p[(i+1)%p.length],la=Math.hypot(a[0]-b[0],a[1]-b[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),qa=Math.min(r,la/2)/la,qc=Math.min(r,lc/2)/lc;
 return `${i?'L':'M'}${n(b[0]+(a[0]-b[0])*qa)} ${n(b[1]+(a[1]-b[1])*qa)}Q${b[0]} ${b[1]} ${n(b[0]+(c[0]-b[0])*qc)} ${n(b[1]+(c[1]-b[1])*qc)}`}).join('')+'Z';
const sym=h=>[...h,...h.slice().reverse().filter(p=>p[0]).map(([x,y])=>[-x,y])];
const rock=(h,c,f='L',r=12)=>P(rp(sym(h),r),c,f),stone=(p,c,f='M',r=9)=>P(rp(p,r),c,f);
const AQ=['#35D9CF','#A8FFF2','#118C9C'],VI=['#9B7BFF','#DCCBFF','#5A37C2'];
const gem=(x,y,w,l,t=0,[c,hi,lo]=AQ)=>at(x,y,1,G('S',F(`M${-w/2} 10V${n(-l*.64)}L${n(-w*.06)} ${-l}L${w/2} ${n(-l*.58)}V10Z`,c)+F(`M${-w/2} 10V${n(-l*.64)}L${n(-w*.06)} ${-l}L${n(-w*.16)} ${n(-l*.5)}V10Z`,hi,.75)+F(`M${w/2} 10V${n(-l*.58)}L${n(-w*.06)} ${-l}L${n(w*.2)} ${n(-l*.5)}V10Z`,lo,.7)),t);
// a tooth that is a splinter of crystal: straight sides, off-centre point, one lit face
const shardTooth=(x,y,w,h,t=0)=>at(x,y,1,F(`M${n(-w/2)} -2V${n(h*.5)}L${n(w*.12)} ${n(h*1.06)}L${n(w/2)} ${n(h*.42)}V-2Z`,'#EAFFFB')+F(`M${n(w*.1)} -2L${n(w*.12)} ${n(h*1.06)}L${n(w/2)} ${n(h*.42)}V-2Z`,'#7FDCD6'),t);
// a wide slab grin: two rows of tombstones ground together, no gap to hope for
const grind=(x,y,w,h)=>{const lip=u=>-h*(.2+.8*u*u),jaw=u=>h*(1.05-1.2*Math.abs(u)**2.4),us=[...Array(21)].map((_,i)=>i/10-1),e=(f,l)=>l.map(u=>`${n(u*w)} ${n(f(u))}`).join('L');let a='',b='';const cut=[-.92,-.64,-.4,-.1,.14,.44,.68,.92],cu2=[-.84,-.52,-.26,0,.3,.56,.84];
 const mid=u=>(lip(u)+jaw(u))/2;const row=(c,f,g,col)=>c.slice(0,-1).map((u,i)=>{const v=c[i+1],k=(i%3-1)*2;return F(rp([[u*w+1.3,f(u)],[v*w-1.3,f(v)],[v*w-1.5,g(v)+k],[u*w+1.5,g(u)+k]],3.5),col)}).join('');
 a=row(cut,lip,u=>mid(u)+.5,C.bone);b=row(cu2,u=>mid(u)+2,jaw,'#E4C79A');
 return at(x,y,1,pit(`M${e(lip,us)}L${e(jaw,[...us].reverse())}Z`,'#14060C')+G('S',b)+G('S',a)+both(groove(`M${n(w*1.0)} ${n(-h*.9)}L${n(w*1.13)} ${n(-h*1.25)}L${n(w*1.06)} ${n(-h*1.6)}`,4.5,.55)))};
const LF='#5FBF45',LL='#9BE05A';
const leaf=(x,y,w,l,t=0,c=LF,f='M')=>at(n(x),n(y),1,P(`M0 0C${n(-w)} ${n(-l*.25)} ${n(-w*.9)} ${n(-l*.75)} 0 ${n(-l)}C${n(w*.9)} ${n(-l*.75)} ${n(w)} ${n(-l*.25)} 0 0Z`,c,f)+groove(`M0 ${n(-l*.1)}V${n(-l*.8)}`,2.6,.28),t);
const thorn=(x,y,w,l,t=0,c='#F0E6A8')=>at(x,y,1,P(`M${-w/2} 4C${-w*.4} ${-l*.5} ${-w*.2} ${-l*.8} ${w*.35} ${-l}C${w*.3} ${-l*.6} ${w*.5} ${-l*.3} ${w/2} 4Z`,c,'S'),t);
const needle=(x,y,w,l,t=0,b=0,c='#F2FFFB')=>at(x,y,1,F(`M${n(-w/2)} -3C${n(-w*.42)} ${n(l*.4)} ${n(b-w*.1)} ${n(l*.8)} ${n(b)} ${n(l)}C${n(b+w*.2)} ${n(l*.7)} ${n(w*.5)} ${n(l*.4)} ${n(w/2)} -3Z`,c)+F(`M${n(w*.08)} -3C${n(w*.1)} ${n(l*.4)} ${n(b)} ${n(l*.8)} ${n(b)} ${n(l)}C${n(b+w*.2)} ${n(l*.7)} ${n(w*.5)} ${n(l*.4)} ${n(w/2)} -3Z`,'#8FC8D8',.8),t);
const coral=(x,y,t,k,c)=>at(n(x),n(y),n(k),roll('M0 12C-2-18 5-34 1-62',c,17,'M')+roll('M0-18C16-28 24-40 24-58',c,13,'M')+roll('M-1-34C-16-42-22-54-21-70',c,12,'M')+O(1,-64,10,c,'S')+O(24,-60,8.5,c,'S')+O(-21,-72,8,c,'S'),t);
const fin=(x,y,t,k,c,c2)=>at(n(x),n(y),n(k),P('M-4 16C6-16 30-44 66-58C60-44 62-34 70-26C60-20 58-10 64 0C52 2 48 10 50 22C34 24 14 30-2 34Z',c,'M')+roll('M4 10C20-16 38-34 56-46',c2,4.5,'S')+roll('M6 16C24 0 40-12 58-20',c2,4.5,'S')+roll('M6 24C22 14 36 8 50 6',c2,4.5,'S'),t);
module.exports={
 diamonds:{base:'#C58A3C',light:'#DDA552',dark:'#6B3F1E',deep:'#4A2812',hand:'#A8693A',handD:'#6E3F20',claw:'#35D9CF',eye:'#35FFE8',lid:'#4A2812',palmEye:'#35D9CF',
  room:{A:['#7A4FD0','#1A0C44'],J:['#2E6FC0','#0C1244'],Q:['#C0406A','#2E0A34'],K:['#5A58C8','#140C3C']},
  tooth:shardTooth,grinK:grind,
  lash:[[60,112,80,100],[64,122,84,118]],
  brow:(x,y,w,t,c)=>at(x,y,1,stone([[-w,0],[-w*.5,-12],[w*.9,-16],[w*1.2,-4],[w*.6,6],[-w*.8,12]],c,'M',4),t),
  horns:(k=1,y=0)=>both(gem(n(62*k),n(y-24*k),n(34*k),n(104*k),20)+gem(n(86*k),n(y-10*k),n(26*k),n(70*k),42,VI)),
  crest:(y,k=1)=>gem(-34*k,y-10*k,24*k,54*k,-16)+gem(34*k,y-10*k,24*k,48*k,16)+gem(0,y-16*k,32*k,76*k,0,VI),
  ears:()=>both(stone([[78,102],[112,84],[128,94],[116,120],[84,136]],'#A06A2C','M',6)+gem(112,96,14,34,48)),
  headJ:()=>rock([[0,44],[54,42],[88,78],[94,140],[70,196],[40,216],[0,218]],'#C58A3C','L',13)+F('M-50 48H50L82 82L40 76H-40L-82 82Z','#FFEBB8',.28)+groove('M80 150L68 156L72 170M-84 128L-72 134L-76 146',3.6,.5),
  headQ:()=>rock([[0,66],[48,66],[84,98],[80,146],[46,204],[22,228],[0,230]],'#C58A3C','L',12)+F('M-46 72H46L78 100L40 96H-40L-78 100Z','#FFEBB8',.28)+groove('M70 158L60 160L58 172',3.4,.5),
  headK:()=>rock([[0,56],[62,56],[92,86],[94,150],[70,188],[0,194]],'#C58A3C','L',13)+F('M-58 62H58L86 90H-86Z','#FFEBB8',.28)+groove('M84 104L72 110L76 124M-62 178L-52 170L-56 160',3.6,.5),
  hands:()=>stone([[-74,200],[-20,190],[30,192],[78,204],[86,262],[66,312],[44,326],[46,368],[-46,368],[-44,326],[-68,312],[-86,258]],'#A8693A','L',13)+groove('M-76 236L-62 242L-66 256M58 306L46 312L50 326',3.8,.5)+gem(66,214,14,30,34),
  finger:(x,y,t,l,w,c,d)=>at(x,y,1,at(0,-l+8,1,gem(0,0,w*1.15,40,0))+stone([[-w*1.05,20],[-w*1.15,-l*.42],[w*1.1,-l*.46],[w,20]],c,'M',5)+stone([[-w,-l*.42],[-w*.95,-l],[w*.9,-l-4],[w*1.05,-l*.44]],c,'M',6)+groove(`M${-w*.7} ${-l*.42}H${w*.7}`,3,.4)+stone([[-w*.5,-l*.64],[w*.4,-l*.7],[w*.5,-l*.58],[-w*.3,-l*.54]],d,'S',3),t),
  shoulder:()=>gem(82,186,18,40,10)+gem(104,192,18,48,24,VI),
  beard:y=>[[-52,-2,22,52,AQ],[52,-2,22,52,AQ],[-27,6,26,66,VI],[27,6,26,66,VI],[0,8,30,84,AQ]].map(([x,v,w,l,c])=>gem(x,y+v,w,l,180-x*.35,c)).join('')},
 // Clubs: a thorn hedge wearing a face
 clubs:{base:'#3E9450',light:'#63B858',dark:'#1E5238',deep:'#173420',hand:'#8A5A34',handD:'#55331F',claw:'#F0E6A8',eye:'#FFD23A',lid:'#3E2416',palmEye:'#9BE05A',
  room:{A:['#B8742E','#2A1020'],J:['#8E3FB0','#1A0A3C'],Q:['#C2386E','#2A0A30'],K:['#A8782E','#241026']},
  tooth:(x,y,w,h,t=0,b,c)=>at(x,y,1,F(`M${n(-w*.46)} -2C${n(-w*.5)} ${n(h*.5)} ${n(-w*.1)} ${n(h*.85)} ${n(w*.42)} ${n(h*1.16)}C${n(w*.3)} ${n(h*.7)} ${n(w*.5)} ${n(h*.4)} ${n(w*.46)} -2Z`,c===C.bone||!c?'#F4EFB4':'#C9C27A'),t),
  // K: the mouth is a slash sewn up with its own thorns, each a different length, crossing in the middle
  grinK:(x,y,w,h)=>{const lip=u=>-h*(.15+.95*u*u),jaw=u=>h*(1-1.55*Math.abs(u)**2.2),us=[...Array(21)].map((_,i)=>i/10-1),e=(f,l)=>l.map(u=>`${n(u*w)} ${n(f(u))}`).join('L');const r=rng(4);let a='',b='';
   for(let i=0;i<8;i++){const u=-.86+i*.246,gap=jaw(u)-lip(u);a+=at(u*w,lip(u)-2,1,F(`M-7-1C-6 ${n(gap*.5)} -2 ${n(gap*.9)} ${i%2?6:-6} ${n(gap*(.95+r()*.35))}C6 ${n(gap*.6)} 7 ${n(gap*.3)} 7-1Z`,'#F4EFB4'),-u*14);if(i<7){const v=u+.123,g=jaw(v)-lip(v);b+=at(v*w,jaw(v)+2,1,F(`M-6 1C-5 ${n(-g*.5)} -2 ${n(-g*.8)} ${i%2?-5:5} ${n(-g*(.85+r()*.3))}C5 ${n(-g*.5)} 6 ${n(-g*.3)} 6 1Z`,'#C9C27A'),-v*10)}}
   return at(x,y,1,pit(`M${e(lip,us)}L${e(jaw,[...us].reverse())}Z`,'#1A0616')+G('S',b)+G('S',a)+both(groove(`M${n(w*1)} ${n(-h*1.1)}C${n(w*1.1)} ${n(-h*1.25)} ${n(w*1.13)} ${n(-h*1.5)} ${n(w*1.08)} ${n(-h*1.8)}`,4.5,.55)))},
  brow:(x,y,w,t,c)=>at(x,y,1,P(`M${-w*1.05} 10C${-w*.7} ${-8} ${w*.2} ${-16} ${w*1.15} ${-22}C${w*1.05} ${-12} ${w*.9} ${-6} ${w*1.2} 0C${w*.6} 0 ${w*.5} 4 ${w*.3} 12C${w*.1} 4 ${-w*.1} 4 ${-w*.3} 14C${-w*.5} 8 ${-w*.8} 10 ${-w*1.05} 10Z`,c,'M'),t),
  lash:[[58,116,78,102],[63,124,84,116]],
  horns:(k=1,y=0)=>both(P(`M${n(44*k)} ${n(y-8*k)}C${n(64*k)} ${n(y-30*k)} ${n(70*k)} ${n(y-54*k)} ${n(66*k)} ${n(y-84*k)}C${n(80*k)} ${n(y-74*k)} ${n(84*k)} ${n(y-62*k)} ${n(84*k)} ${n(y-50*k)}C${n(94*k)} ${n(y-60*k)} ${n(98*k)} ${n(y-80*k)} ${n(94*k)} ${n(y-104*k)}C${n(112*k)} ${n(y-86*k)} ${n(114*k)} ${n(y-62*k)} ${n(104*k)} ${n(y-42*k)}C${n(112*k)} ${n(y-42*k)} ${n(118*k)} ${n(y-46*k)} ${n(122*k)} ${n(y-52*k)}C${n(120*k)} ${n(y-24*k)} ${n(100*k)} ${n(y-10*k)} ${n(84*k)} ${n(y+2*k)}L${n(60*k)} ${n(y+12*k)}Z`,'#8A5A34','L')+leaf(100*k,y-30*k,10*k,26*k,70,LL,'S')),
  crest:(y,k=1)=>[[-38,-4,-52],[38,-4,52],[-20,-12,-26],[20,-12,26],[0,-14,0]].map(([x,v,t],i)=>leaf(x*k,y+v*k,18*k,52*k,t,i%2?LL:LF)).join(''),
  ears:()=>both(leaf(80,122,20,56,78,'#3E9450')),
  hands:()=>P('M-76 204C-64 186 62 184 78 204C90 246 82 296 58 318C46 334 50 352 62 368H-62C-50 352-46 334-58 318C-82 296-92 246-76 204Z','#8A5A34','L')+groove('M-66 222C-74 250-70 280-58 300M66 222C74 250 70 280 58 300M-20 330C-22 344-26 352-30 360M18 330C20 344 24 352 30 360',4,.42)+leaf(-62,312,11,28,-120,LF,'S')+leaf(64,214,10,26,60,LL,'S'),
  finger:(x,y,t,l,w,c,d)=>at(x,y,1,P(`M${-w*.5} ${-l+16}C${-w*.5} ${-l-8} ${-w*.1} ${-l-22} ${w*.5} ${-l-34}C${w*.5} ${-l-14} ${w*.9} ${-l} ${w*.6} ${-l+16}Z`,'#F0E6A8','S')+P(`M${-w} 20C${-w*1.3} ${-l*.3} ${-w*.7} ${-l*.45} ${-w*1.05} ${-l*.6}C${-w*.9} ${-l*.85} ${-w*.8} ${-l} 0 ${-l}C${w*.9} ${-l} ${w*.9} ${-l*.8} ${w*.95} ${-l*.62}C${w*1.3} ${-l*.45} ${w*.8} ${-l*.3} ${w} 20Z`,c,'M')+groove(`M${-w*.5} ${-l*.62}H${w*.4}M${-w*.4} ${-l*.52}H${w*.5}`,3,.45)+thorn(w*.95,-l*.34,8,15,70),t),
  shoulder:()=>thorn(80,186,14,34,6)+thorn(104,190,14,38,22)+leaf(122,206,11,30,50,LF,'S'),
  beard:y=>[[-50,0,16,56,LF],[50,0,16,56,LF],[-26,8,19,68,LL],[26,8,19,68,LL],[0,10,21,84,'#3E9A48']].map(([x,v,w,l,c])=>leaf(x,y+v-8,w,l,180-x*.35,c)).join('')},
 // Spades: something up from the deep, all fins and needles
 spades:{base:'#3F62C8',light:'#5F8AE8',dark:'#1E2E7E',deep:'#121C52',hand:'#4A78D8',handD:'#2A4AA6',claw:'#E8FFF8',eye:'#FF6FC8',lid:'#1E2E7E',palmEye:'#FF6FC8',
  room:{A:['#1F9A90','#062438'],J:['#C4604A','#2A0E34'],Q:['#8E3FB0','#160A3C'],K:['#1F8E8A','#071E36']},
  tooth:(x,y,w,h,t=0,b=0,c)=>needle(x,y,w*.86,h*1.28,t,b*.8,c===C.bone||!c?'#F2FFFB':'#C4E4E8'),
  // K: needles that don't fit: the top row hangs out over the chin, the bottom row climbs the lip
  grinK:(x,y,w,h)=>{const lip=u=>-h*(.05+.85*u*u),jaw=u=>h*(.7-1.3*Math.abs(u)**2.2),us=[...Array(21)].map((_,i)=>i/10-1),e=(f,l)=>l.map(u=>`${n(u*w)} ${n(f(u))}`).join('L');const r=rng(9);
   const top=[...Array(9)].map((_,i)=>{const u=-.88+i*.22,big=i%2===0;return needle(n(u*w),n(lip(u)),big?10:8,n((jaw(u)-lip(u))*(big?1.55+r()*.35:1.05)+4),n(-u*10),i<4?-2:2)}).join(''),bot=[...Array(8)].map((_,i)=>{const u=-.77+i*.22;return needle(n(u*w),n(jaw(u)),8,n((jaw(u)-lip(u))*(i%2?1.45:1)+4),n(180+u*10),i<4?2:-2,'#C4E4E8')}).join('');
   return at(x,y,1,pit(`M${e(lip,us)}L${e(jaw,[...us].reverse())}Z`,'#10041E')+G('S',bot)+G('S',top)+both(groove(`M${n(w*1)} ${n(-h*.9)}C${n(w*1.1)} ${n(-h*1.05)} ${n(w*1.13)} ${n(-h*1.3)} ${n(w*1.08)} ${n(-h*1.6)}`,4.5,.55)))},
  brow:(x,y,w,t,c)=>at(x,y,1,P(`M${-w*1.05} 8C${-w*.7} ${-16} ${w*.5} ${-22} ${w*1.25} ${-12}C${w*1.35} ${-4} ${w*1.2} 2 ${w} 0C${w*.4} ${-4} ${-w*.3} 2 ${-w*.8} 14C${-w*1.0} 18 ${-w*1.12} 14 ${-w*1.05} 8Z`,c,'M'),t),
  lash:[[58,114,72,96],[64,120,82,106],[66,128,86,120]],
  horns:(k=1,y=0)=>both(coral(74*k,y-22*k,26,k*1.05,'#FF7A9E')),
  crest:(y,k=1)=>P(`M${-34*k} ${y-8*k}C${-40*k} ${y-40*k} ${-34*k} ${y-60*k} ${-24*k} ${y-74*k}C${-20*k} ${y-58*k} ${-14*k} ${y-54*k} ${-9*k} ${y-62*k}C${-6*k} ${y-82*k} ${-2*k} ${y-92*k} ${4*k} ${y-100*k}C${8*k} ${y-80*k} ${14*k} ${y-66*k} ${20*k} ${y-62*k}C${26*k} ${y-68*k} ${30*k} ${y-74*k} ${34*k} ${y-78*k}C${42*k} ${y-54*k} ${42*k} ${y-30*k} ${36*k} ${y-8*k}Z`,'#8FB6FF','M')+G('S',`<path d="M${-22*k} ${y-12*k}L${-23*k} ${y-62*k}M${3*k} ${y-14*k}L${4*k} ${y-86*k}M${26*k} ${y-12*k}L${33*k} ${y-66*k}" stroke="#FF7A9E" stroke-width="${n(7*k)}" stroke-linecap="round" fill="none"/>`),
  ears:()=>both(fin(78,116,18,.86,'#5F8AE8','#FF7A9E')),
  backQ:()=>both(fin(60,142,4,1.05,'#5F8AE8','#FF7A9E')),
  hands:()=>P('M-76 206C-60 184 60 184 76 206C92 250 80 300 54 320C40 334 40 352 42 366H-42C-40 352-40 334-54 320C-80 300-92 250-76 206Z','#4A78D8','L')+[[-58,222,5],[62,232,6],[-66,244,4],[54,216,4],[-48,324,5],[40,340,4]].map(([x,y,r])=>O(x,y,r,'#8FB6FF','S',r*.75)).join(''),
  finger:(x,y,t,l,w,c,d)=>at(x,y,1,P(`M${-w*.5} ${-l+14}C${-w*.5} ${-l-12} ${-w*.1} ${-l-26} ${w*.2} ${-l-38}C${w*.7} ${-l-20} ${w*.7} ${-l} ${w*.5} ${-l+14}Z`,'#E8FFF8','S')+P(`M${-w} 20C${-w*1.15} ${-l*.55} ${-w*1.1} ${-l} 0 ${-l}C${w*1.1} ${-l} ${w*1.15} ${-l*.55} ${w} 20Z`,c,'M')+[.34,.56,.76].map((u,i)=>O(0,-l*u,w*(.5-i*.09),'#FFB8D8','S',w*(.44-i*.08))+flat(0,-l*u,w*.17,'#2A0E4A',undefined,.45)).join(''),t),
  shoulder:()=>P('M66 190C70 164 84 148 98 140C98 152 102 158 108 160C114 152 122 148 132 148C126 164 126 182 130 196Z','#8FB6FF','M')+G('S','<path d="M82 184L94 154M108 186L122 158" stroke="#FF7A9E" stroke-width="5" stroke-linecap="round"/>'),
  beard:y=>[[-52,-2,-10,46,10],[52,-2,10,46,10],[-27,4,-6,58,12],[27,4,6,58,12],[0,8,4,70,13]].map(([x,v,b,l,w],i)=>{const c=i%2?'#3F62C8':'#5F8AE8';return roll(`M${x} ${y+v}C${x-b} ${y+v+l*.4} ${x+b*2} ${y+v+l*.7} ${x+b} ${y+v+l}`,c,w*2,'M')+[.25,.5,.75].map(u=>O(n(x+b*(u-.3)),n(y+v+l*u),n(w*.42),'#FFB8D8','S')).join('')}).join('')}
};
