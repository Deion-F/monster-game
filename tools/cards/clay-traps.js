// Traps in clay. Each picture shows what the trap does; the suit's family lends the hands, horns and grin.
const K=require('./clay-pen');const {C,DEFS,P,O,F,G,flat,roll,groove,pit,room,shadow,corner,frame,ball,burn,fang,block,claw,flame,crack,both,at,card,pip,n}=K;
const TEAL='#21C7BE',GOLD='#FFC12E',STEEL='#DCE4F7';
const inside=s=>`<g clip-path="url(#card)">${s}</g>`;
const KIT={...require('./clay-trap-kits'),
 hearts:{base:'#D42B42',light:'#F2555F',dark:'#8E1230',deep:'#5A0A20',hand:'#F26A2A',handD:'#B8401A',claw:'#2A0E1C',eye:'#FFC21A',
  horns:(k=1,y=0)=>both(P(`M${n(38*k)} ${n(y-30*k)}C${n(80*k)} ${n(y-34*k)} ${n(104*k)} ${n(y-62*k)} ${n(92*k)} ${n(y-118*k)}C${n(132*k)} ${n(y-80*k)} ${n(128*k)} ${n(y-6*k)} ${n(58*k)} ${n(y+10*k)}Z`,C.horn,'L')+groove(`M${n(84*k)} ${n(y-34*k)}L${n(70*k)} ${n(y-50*k)}M${n(102*k)} ${n(y-60*k)}L${n(87*k)} ${n(y-70*k)}`,3.4,.42)),
  crest:(y,k=1)=>[[-44,-20,.5],[44,-20,.5],[-22,-36,.62],[22,-36,.62],[0,-44,.72]].map(([x,v,s])=>flame(x*k-4,y+v*k,s*k,'#F0661E','#FFC63A')).join(''),
  finger:(x,y,t,l,w,c,d)=>at(x,y,1,P(`M${-w*.62} ${-l+12}C${-w*.6} ${-l-10} ${-w*.1} ${-l-26} ${w*.3} ${-l-36}C${w*.8} ${-l-18} ${w*.8} ${-l} ${w*.62} ${-l+12}Z`,'#2A0E1C','S')+P(`M${-w} 20C${-w*1.15} ${-l*.55} ${-w*1.1} ${-l} 0 ${-l}C${w*1.1} ${-l} ${w*1.15} ${-l*.55} ${w} 20Z`,c,'M')+O(0,-l*.52,w*.62,d,'S',w*.5),t),
  beard:y=>[[-50,0,.62,'#F0661E','#FFC63A'],[50,0,.62,'#F0661E','#FFC63A'],[-26,10,.8,'#E8452A','#FFB52B'],[26,10,.8,'#E8452A','#FFB52B'],[0,16,.96,'#F0661E','#FFC63A']].map(([x,v,k,a,b])=>at(x,y+v,1,flame(-4*k,-10,k,a,b),180-x*.3)).join('')}
};
const sword=(x,y,t,l,w=15,grip=true)=>at(x,y,1,P(`M${-w} 0L${-w*.86} ${-l*.8}L0 ${-l}L${w*.86} ${-l*.8}L${w} 0Z`,STEEL,'M')+groove(`M0-10V${-l*.78}`,3,.3)+(grip?P('M-32-8C-20-2 20-2 32-8L34 8C20 14-20 14-34 8Z',GOLD,'M')+roll('M0 16V42','#7A2E6B',13,'S')+O(0,54,10,GOLD,'S'):''),t);
const crown=(y,w,h,gem)=>at(0,y,1,P(`M${-w} 0L${-w*1.18} ${-h*.78}L${-w*.5} ${-h*.4}L0 ${-h}L${w*.5} ${-h*.4}L${w*1.18} ${-h*.78}L${w} 0Q0 ${-h*.2} ${-w} 0Z`,GOLD,'M')+O(-w*1.16,-h*.8,7,gem)+O(w*1.16,-h*.8,7,gem)+O(0,-h,9,gem)+O(0,-h*.34,8,'#E8324F','S',6));
/** The small purple monster that gets the worst of every trap */
const victim=(x,y,k,face='panic')=>at(x,y,k,both(P('M20-32C26-50 42-58 56-54C56-40 50-30 38-22Z',C.horn,'S'))+P('M0-44C36-44 54-20 54 10C54 42 34 54 0 54C-34 54-54 42-54 10C-54-20-36-44 0-44Z','#9A6BFF','L')
 +ball(-20,-8,18,C.k,{p:.22,i:.24,ly:0})+ball(20,-8,18,C.k,{p:.22,i:.24,ly:0})+both(roll('M12-34Q24-38 36-28','#5B2BB8',6,'S'))
 +pit('M-22 36C-24 14 24 14 22 36C15 30 8 38 0 33C-8 38-15 30-22 36Z','#3A0A40')+both(P('M44-2C54 10 54 20 46 21C38 20 38 10 44-2Z','#8FE8FF','S')));
/** A grin w wide to each side: the lips sneer, the corners cut up into the cheeks, no two teeth match */
const maw=(x,y,w,h,{up=8,lo=7,c=C.bone,pitc='#2A0414',sneer=.5,tooth=fang}={})=>{const lip=u=>-h*(.05+.62*Math.abs(u)**2.2+sneer*.28*Math.exp(-(((u-.45)/.2)**2))),jaw=u=>h*(.62-1.3*Math.abs(u)**2.6);
 const us=[...Array(21)].map((_,i)=>i/10-1),e=(f,l)=>l.map(u=>`${n(u*w)} ${n(f(u))}`).join('L');const r=K.rng(Math.round(w*7+up));
 const row=(f,k,dir,len)=>[...Array(k)].map((_,i)=>{const u=-.84+1.68*(i+.5)/k,room=jaw(u)-lip(u),tw=w*1.68/k*.96;return tooth(n(u*w),n(f(u)-dir*2),n(tw),n(room*len*(.8+r()*.35)),dir>0?-u*12:180+u*12,(r()-.5)*4,dir>0?c:'#EBC9A6')}).join('');
 return at(x,y,1,pit(`M${e(lip,us)}L${e(jaw,[...us].reverse())}Z`,pitc)+G('S',row(jaw,lo,-1,.56))+G('S',row(lip,up,1,.74))+both(groove(`M${n(w*.98)} ${n(-h*.66)}C${n(w*1.1)} ${n(-h*.8)} ${n(w*1.14)} ${n(-h*.9)} ${n(w*1.12)} ${n(-h*1.06)}`,4,.5)))};
/** A fist round an upright handle; the back of the hand is on the left, mirror it for the other */
const fist=(x,y,k,c,d,t=0,flip=1)=>at(x,y,1,`<g transform="scale(${k*flip} ${k})">`+P('M-30-16C-30-28-8-30 6-28V28C-8 30-30 28-30 16Z',d,'M')+[-20,-6.7,6.7,20].map(v=>P(`M-10 ${v-7.5}H18C30 ${v-7.5} 30 ${v+7.5} 18 ${v+7.5}H-10C-20 ${v+7.5}-20 ${v-7.5}-10 ${v-7.5}Z`,c,'S')).join('')+P('M-26-10C-26-34 0-40 14-34C22-30 20-20 8-20C-2-20-8-14-12-4Z',c,'S')+'</g>',t);
const arm=(d,c,bx,by,t)=>roll(d,c,30,'M')+at(bx,by,1,P('M-9-19H9V19H-9Z',GOLD,'S')+O(0,0,5,'#E8324F','S'),t);
const spark=(x,y,r,c)=>P([...Array(16)].map((_,i)=>{const a=i*Math.PI/8,q=i%2?r*.42:(i%4?r*.72:r);return `${i?'L':'M'}${n(x+Math.sin(a)*q)} ${n(y-Math.cos(a)*q)}`}).join('')+'Z',c,'S');
/** Teeth shut like a trap: one zigzag from ear to ear */
const shut=(x,y,w,h,k=9)=>{const lip=u=>-h*(.1+.75*u*u),jaw=u=>h*(.8-1.25*Math.abs(u)**2.5);const us=[...Array(21)].map((_,i)=>i/10-1),e=(f,l)=>l.map(u=>`${n(u*w)} ${n(f(u))}`).join('L');let a='',b='';const S=.9*2/k;
 for(let i=0;i<k;i++){const u0=-.9+i*S,um=u0+S/2,u1=u0+S;a+=F(`M${n(u0*w+.8)} ${n(lip(u0))}L${n(um*w)} ${n(lip(um)+(jaw(um)-lip(um))*.93)}L${n(u1*w-.8)} ${n(lip(u1))}Z`,C.bone);if(i<k-1){const v0=um,vm=u1,v1=um+S;b+=F(`M${n(v0*w+1.6)} ${n(jaw(v0))}L${n(vm*w)} ${n(jaw(vm)-(jaw(vm)-lip(vm))*.86)}L${n(v1*w-1.6)} ${n(jaw(v1))}Z`,'#EBC9A6')}}
 return at(x,y,1,pit(`M${e(lip,us)}L${e(jaw,[...us].reverse())}Z`,'#1C0210')+G('S',b)+G('S',a)+both(groove(`M${n(w*.99)} ${n(-h*.8)}C${n(w*1.1)} ${n(-h*.95)} ${n(w*1.12)} ${n(-h*1.1)} ${n(w*1.08)} ${n(-h*1.3)}`,4,.5)))};
const brow=(x,y,w,t,c)=>at(x,y,1,P(`M${-w} 6C${-w*.6} ${-12} ${w*.5} ${-16} ${w*1.1} ${-10}C${w*.8} 4 ${-w*.2} 8 ${-w} 12Z`,c,'M'),t);
const done=(t,s,pic,over='')=>card(DEFS,pic,frame(TEAL)+(over?inside(over):'')+corner(t,s,-1,'#FFF6E6','#0B4A56'));
const T={};

// A ends the battle: a clawed hand slams a stop sign down and the swords snap on it
T.A=(s,k=KIT[s])=>{const oct=(r,c,f)=>P([...Array(8)].map((_,i)=>`${i?'L':'M'}${n(Math.cos((i+.5)*Math.PI/4)*r)} ${n(168+Math.sin((i+.5)*Math.PI/4)*r)}`).join('')+'Z',c,f);
 return done('A',s,room(...(k.room?.A||['#2F7FC4','#0C1446']))+oct(128,'#FFF3E2','L')+oct(112,'#E3202F','M')+groove('M-60 92L-98 60M-40 80L-52 44M72 96L104 72M84 140L116 132',4,.5)
  +at(96,92,1,sword(0,0,0,58,12,false),214)+at(74,58,1,P('M-12 30L-12-14L0-38L12-14L12 22L2 12L-4 26Z',STEEL,'M'),30)
  +[[-54,210,-20,92,17],[-20,196,-6,118,18],[18,196,7,114,18],[53,212,21,84,17]].map(a=>k.finger(...a,k.hand,k.handD)).join('')
  +k.finger(74,262,50,64,17,k.hand,k.handD)
  +(k.hands||(()=>P('M-76 206C-60 184 60 184 76 206C92 250 80 300 54 320C40 334 40 352 42 366H-42C-40 352-40 334-54 320C-80 300-92 250-76 206Z',k.hand,'L')))()
  +O(0,226,34,k.handD,'M',25)+ball(0,226,24,k.palmEye||'#FFD21A',{slit:1,ly:.16,lid:.34,lc:k.lid||'#8A2A12',lt:-9})+P('M-46 214C-30 190 34 196 50 222C30 212 16 210 0 212C-16 212-30 214-46 214Z',k.lid||'#8A2A12','M')
  +(k.palm||maw)(0,278,60,44,{up:8,lo:7,tooth:k.tooth})
  +both(groove('M40 246L54 240M42 254L56 254',3.5,.35)))};

// J sends the attack elsewhere: a trickster ducks behind someone smaller and holds them up instead
T.J=(s,k=KIT[s])=>{const v=252;return done('J',s,room(...(k.room?.J||['#17A0A8','#0A1C50']))+k.horns(1.02,118)
 +P('M-134 362V286C-116 226-70 214 0 214C70 214 116 226 134 286V362Z',k.dark,'L')
 +(k.headJ?k.headJ():P('M0 40C52 40 86 76 88 122C90 168 56 214 0 214C-56 214-90 168-88 122C-86 76-52 40 0 40Z',k.base,'L'))+k.crest(74,.72)
 +(k.ears?k.ears():both(P('M84 104C104 92 122 92 134 100C124 110 112 132 86 136Z',k.base,'M')))
 +burn(36,112,23,11,k.eye,-14,{slit:1})+`<g transform="scale(-1 1)">${burn(36,110,24,13,k.eye,-4,{slit:1})}</g>`
 +(k.brow||brow)(38,92,30,-10,k.deep)+`<g transform="scale(-1 1)">${(k.brow||brow)(38,80,30,6,k.deep)}</g>`
 +(k.grinJ||maw)(0,162,72,40,{up:13,lo:12,sneer:0,tooth:k.tooth})
 ,both(sword(132,318,-62,84,11,false))+victim(0,v,1.12)
 +both(at(78,v+22,.86,P('M-27-8C-30-40 40-60 60-20C60 18 20 30 0 26C-20 26-30 16-27-8Z',k.light,'M')+[-20,0,20].map(u=>P(`M${u-9} 10C${u-9} 26 ${u-3} 38 ${u} 44C${u+3} 38 ${u+9} 26 ${u+9} 10Z`,k.claw,'S')+O(u,6,11.5,k.light,'S',15)).join(''),90)))};

// Q cancels a trap: two curved blades have just met through the middle of it
T.Q=(s,k=KIT[s])=>{const blade=x=>at(x*70,318,1,P('M-12 0C-40-60-34-130 30-196C34-124 32-62 13 0Z',STEEL,'M')+groove('M-3-16C-18-66-12-118 20-166',3,.3)+P('M-28-6C-16 0 16 0 28-6L28 10C14 14-14 14-28 10Z',GOLD,'M')+roll('M0 14L.5 46','#7A2E6B',13,'S'),x<0?50:-50);
 const half=x=>at(x*90,236,1,x<0?P('M-24-44H14L4-22L16-4L2 18L12 44H-24Z','#3A35B8','M')+groove('M-14-32H-2M-14-32V30M-14 30H-4',4,0)+F('M-16-35H-1V-29H-10V27H-3V33H-16Z','#21C7BE')+F('M-2-16L-12 6H-4L-8 22L6 2H0L4-16Z',GOLD):P('M24-44H-10L-20-22L-8-4L-22 18L-12 44H24Z','#3A35B8','M')+F('M16-35H3V-29H10V27H1V33H16Z','#21C7BE')+F('M6-14L-4 8H3L-2 22L11 2H5L9-14Z',GOLD),x*15);
 return done('Q',s,room(...(k.room?.Q||['#B02FB0','#260A4E']))+k.horns(.92,126)
 +P('M-134 362V300C-110 236-60 214 0 214C60 214 110 236 134 300V362Z',k.dark,'L')+both(P('M30 226C70 214 110 226 128 262C96 250 66 252 44 270Z',k.light,'M'))
 +(k.backQ?k.backQ():'')+(k.headQ?k.headQ():P('M0 66C48 66 80 92 80 128C80 160 62 176 44 200C30 216 16 226 0 226C-16 226-30 216-44 200C-62 176-80 160-80 128C-80 92-48 66 0 66Z',k.base,'L'))
 +crown(82,46,54,k.eye)
 +both(burn(35,128,21,9,k.eye,-20,{slit:1})+(k.lash||[[56,116,74,100],[61,123,80,113]]).map(l=>roll(`M${l[0]} ${l[1]}L${l[2]} ${l[3]}`,k.deep,5,'S')).join('')+(k.brow||brow)(34,108,27,-26,k.deep))
 +at(4,182,1,(k.grinQ||maw)(0,0,52,34,{up:8,lo:7,sneer:1,tooth:k.tooth}),-9)
 ,half(-1)+half(1)+`<g filter="url(#glow)" opacity=".8">${flat(0,262,44,'#FFF2A8')}</g>`+blade(-1)+blade(1)+spark(0,262,34,'#FFF3B8')
 +both(fist(82,332,.95,k.light,k.dark,-50,-1)))};

// K halves the attacker: one blow, and only one half still has a light on
T.K=(s,k=KIT[s])=>{const part=x=>{const c=x<0?'#9A6BFF':'#77708F';return at(x*52,300,1,`<g transform="scale(${x} 1)">`+P('M26-44C36-62 54-70 70-64C70-48 62-38 48-30Z',C.horn,'S')+P('M-6-48C42-50 66-26 68 10C70 42 60 56 38 58H-6L4 34L-8 16L4-6L-8-26Z',c,'L')+'</g>'
   +(x<0?ball(-26,-12,17,C.k,{p:.26,i:.28,lx:.3,ly:0})+pit('M-46 32C-46 10-10 8-8 32C-16 28-22 36-28 31C-34 36-40 28-46 32Z','#3A0A40')+P('M-50-4C-42 8-42 18-50 19C-58 18-58 8-50-4Z','#8FE8FF','S'):groove('M18-22L36-4M36-22L18-4',6,.8)+roll('M12 26Q20 18 28 26T44 24','#3E3858',5,'S')+P('M26 26C40 24 42 46 32 48C22 48 22 34 26 26Z','#F4849C','S')),x*11)};
 return done('K',s,room(...(k.room?.K||['#3C78D0','#120C40']))+k.horns(1.04,112)
 +P('M-134 362V250C-120 190-76 168 0 168C76 168 120 190 134 250V362Z',k.dark,'L')+both(P('M50 186C84 162 126 176 132 214C110 232 74 232 54 214Z',k.light,'M')+(k.shoulder||(()=>at(84,182,.34,flame(0,0,1,'#F0661E','#FFC63A'))+at(108,188,.34,flame(0,0,1,'#F0661E','#FFC63A'))))())
 +k.beard(168)
 +(k.headK?k.headK():P('M0 54C54 54 84 84 84 124C84 158 62 184 0 184C-62 184-84 158-84 124C-84 84-54 54 0 54Z',k.base,'L'))+crown(74,54,52,k.eye)
 +both(burn(37,112,24,13,k.eye,-16,{slit:0})+(k.brow||brow)(36,92,34,-20,k.deep))+groove('M-5 96V112M5 96V112',3.5,.5)
 +(k.grinK||shut)(0,150,66,26,9)
 ,`<g filter="url(#glow)" opacity=".7">${F('M-26 236H26L10 352H-10Z','#FFF2A8')}</g>`+part(-1)+part(1)
 +at(0,248,1,P('M-15 0L-13 78L0 104L13 78L15 0Z',STEEL,'M')+groove('M0 12V74',3,.3)+roll('M0-44V-8','#7A2E6B',13,'S')+P('M-38-8C-22-2 22-2 38-8L40 8C22 14-22 14-40 8Z',GOLD,'M'))
 +arm('M-120 196C-100 226-70 226-34 208',k.light,-66,218,-8)+fist(-2,205,.82,k.light,k.dark)+arm('M120 204C104 244 70 250 34 236',k.light,68,241,8)+fist(2,234,.82,k.light,k.dark,0,-1))};
module.exports={T,KIT,victim,sword,crown,maw,brow,inside,done};
