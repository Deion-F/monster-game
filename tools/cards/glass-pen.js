// Stained glass: the tools every glass card is made with. Same words as the clay pen, so the same monsters can be leaded from panes.
const kit=require('./kit');const {n,rng,both,at,rank,pip,star}=kit;const {cut,mix,bands,rings}=require('./paper-pen');
const last={};const now={suit:'hearts',rank:'2'};const LEAD='#14101C';
const C={w:'#FFFBEA',k:'#120A1E',mouth:'#4B0822',tongue:'#FF5A6E',bone:'#FFF3D2',horn:'#FFE9B8',y:'#FFC02E'};
/** Glass is clear color: deeper and cleaner than clay. Dull browns turn to amber, greys to violet */
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h};
/** The panes a box breaks into: each spot belongs to the nearest of a loose grid of points */
const cells=(x0,y0,x1,y1,size,seed)=>{const r=rng(seed),p=[];for(let i=0;i<5;i++)r();for(let y=y0-size;y<y1+size;y+=size)for(let x=x0-size;x<x1+size;x+=size)p.push([x+size*(.5+(r()-.5)*.95),y+size*(.5+(r()-.5)*.95)]);
 return p.map(([ax,ay])=>{let c=[[ax-size*2,ay-size*2],[ax+size*2,ay-size*2],[ax+size*2,ay+size*2],[ax-size*2,ay+size*2]];
  for(const[bx,by]of p){if((bx===ax&&by===ay)||Math.hypot(bx-ax,by-ay)>size*3.2)continue;const mx=(ax+bx)/2,my=(ay+by)/2,dx=bx-ax,dy=by-ay,o=[],f=q=>(q[0]-mx)*dx+(q[1]-my)*dy;
   c.forEach((q,i)=>{const s=c[(i+1)%c.length],a=f(q),b=f(s);if(a<=0)o.push(q);if(a*b<0){const t=a/(a-b);o.push([q[0]+(s[0]-q[0])*t,q[1]+(s[1]-q[1])*t])}});c=o;if(!c.length)break}
  return{c,r:r(),q:r()}}).filter(q=>q.c.length>2)};
const box=d=>{const v=d.replace(/e-?\d+/g,'').match(/-?\d+\.?\d*/g).map(Number);let a=1e9,b=1e9,c=-1e9,e=-1e9;for(let i=0;i<v.length-1;i+=2){a=Math.min(a,v[i]);c=Math.max(c,v[i]);b=Math.min(b,v[i+1]);e=Math.max(e,v[i+1])}return [a,b,c,e]};
/** Panes over a shape: each lets the light through a little differently, with lead between them */
const panes=(d,size,w=2.3,seed=hash(d))=>{if(/[a-zA-KN-Y]/.test(d))return'';let [a,b,c,e]=box(d);a=Math.max(a,-135);c=Math.min(c,135);b=Math.max(b,-150);e=Math.min(e,360);if(c-a<4||e-b<4)return'';
 const id='p'+hash(d+size).toString(36);let s='',l='';cells(a,b,c,e,size,seed).forEach(q=>{const k='M'+q.c.map(z=>z.map(n).join(' ')).join('L')+'Z';
  s+=q.q<.45?`<path d="${k}" fill="#fff" opacity="${n(.04+q.r*.24)}"/>`:q.q<.85?`<path d="${k}" fill="#1A0040" opacity="${n(.04+q.r*.24)}"/>`:`<path d="${k}" fill="#FFB52E" opacity="${n(.08+q.r*.14)}"/>`;l+=k});
 return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${s}<path d="${l}" fill="none" stroke="${LEAD}" stroke-width="${w}" stroke-linejoin="round"/></g>`};
/** The lead round a shape, with a thread of light along it */
const came=(d,w)=>`<path d="${d}" fill="none" stroke="${LEAD}" stroke-width="${w}" stroke-linejoin="round"/>`+(w>3?`<path d="${d}" transform="translate(-.7 -.8)" fill="none" stroke="#A6A8D0" stroke-width="${n(w*.17)}" stroke-linejoin="round" opacity=".7"/>`:'');
const HOW={L:{tol:6.5,w:5.6},M:{tol:3.4,w:4.4},S:{tol:1.6,w:3},BG:{tol:6,w:4},FR:{tol:2,w:5}};
const size=(d,f)=>{const [a,b,c,e]=box(d),w=Math.min(c,140)-Math.max(a,-140),h=Math.min(e,360)-Math.max(b,-60),s=Math.sqrt(Math.max(1,w*h));return f==='S'||Math.min(w,h)<26||s<44?0:f==='BG'?46:Math.max(22,Math.min(36,s*.27))};
const piece=(d,c,f='M')=>{const h=HOW[f]||HOW.S,z=/[a-zA-KN-Y]/.test(d)?0:size(d,f);return `<path d="${d}" fill="${c}"/>`+(z?panes(d,z):'')+came(d,h.w)};
const P=(d,c,f='M')=>piece(cut(d,(HOW[f]||HOW.S).tol),c,f);
/** Round things are cut with straight sides */
const poly=(x,y,rx,ry,k,t=Math.PI/k)=>'M'+[...Array(k)].map((_,i)=>{const a=t+i/k*Math.PI*2-Math.PI/2;return n(x+Math.cos(a)*rx*1.03)+' '+n(y+Math.sin(a)*ry*1.03)}).join('L')+'Z';
const sides=r=>r<7?6:r<20?8:r<50?10:12;
const O=(x,y,r,c,f='S',ry=r)=>piece(poly(+x,+y,+r,+ry,sides(Math.max(r,ry))),c,f);
const flat=(x,y,r,c,ry=r,o=1)=>`<path d="${poly(+x,+y,+r,+ry,sides(Math.max(r,ry)))}" fill="${c}"${o<1?` opacity="${o}"`:''}/>`;
const F=(d,c,o=1)=>`<path d="${cut(d,1)}" fill="${c}"${o<1?` opacity="${o}"`:''}/>`;
const G=(f,s)=>`<g filter="url(#${f})">${s}</g>`;
/** A long strip, cut across by lead */
const roll=(d,c,w,f='M')=>{const q=cut(d,f==='S'?1.4:3),e=f==='S'?2.6:3.8,a=w>7?`<path d="${q}" fill="none" stroke="${LEAD}" stroke-width="${w}" stroke-dasharray="2.4 ${n(w*1.5)}" stroke-dashoffset="${n(-w*.9)}"/>`:'';
 return `<path d="${q}" fill="none" stroke="${LEAD}" stroke-width="${n(w+e*2-1)}" stroke-linejoin="round" stroke-linecap="square"/><path d="${q}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`+a};
const groove=(d,w=3.5,o=.5)=>`<path d="${cut(d,1.6)}" fill="none" stroke="${LEAD}" stroke-width="${n(Math.max(1.8,w*.72))}" stroke-linejoin="round" stroke-linecap="round" opacity="${n(Math.min(1,.45+o))}"/>`;
const pit=(d,c=C.mouth)=>{const q=cut(d,2),z=size(q,'M');return `<path d="${q}" fill="${c}"/>`+(z?panes(q,z*1.15,1.8):'')+came(q,5.2)};
const shadow=()=>'';
/** An outline of lead for whatever is inside */
const leaded=(id,r,more='')=>`<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="${r}" result="w"/><feColorMatrix in="w" values="0 0 0 0 .078 0 0 0 0 .063 0 0 0 0 .11 0 0 0 1 0" result="l"/><feMerge><feMergeNode in="l"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const DEFS=leaded('S',1.3)+leaded('M',1.9)+leaded('L',2.4)+leaded('BG',1.6)+leaded('pit',2.2)
+`<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter><filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="ripple" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".018 .05" numOctaves="3" seed="6" result="t"/><feDiffuseLighting in="t" surfaceScale="6" diffuseConstant="1.25" lighting-color="#fff"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting></filter>
<filter id="bloom" filterUnits="userSpaceOnUse" x="-125" y="0" width="250" height="352" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="saturate" values="1.45" result="v"/><feGaussianBlur in="v" stdDeviation="9" result="b"/><feColorMatrix in="b" values=".34 0 0 0 0 0 .34 0 0 0 0 0 .34 0 0 0 0 0 1 0" result="d"/><feBlend in="v" in2="d" mode="screen"/></filter>
<radialGradient id="sun" gradientUnits="userSpaceOnUse" cx="-20" cy="120" r="250"><stop offset="0" stop-color="#FFF7D6" stop-opacity=".6"/><stop offset=".45" stop-color="#FFE9B0" stop-opacity=".12"/><stop offset="1" stop-color="#0A0424" stop-opacity=".62"/></radialGradient>`;
/** The window: the picture glows a little past its lead, ripples run through the glass, and the sun stands behind it. Nothing reaches over the lead at the edge */
const card=(defs,inner,over,r)=>{inner=bands(rings(inner));defs=defs.replace('<stop offset=".3"','<stop offset=".5"').replace('<stop offset=".7"','<stop offset=".5"');last.pic=inner;
 const m=over.match(/^(<!--frame-->[\s\S]*?<!--\/frame-->)([\s\S]*?)(<!--tag-->[\s\S]*)$/)||['',over,'',''],bare=t=>t.replace(/<!--[\w/]+-->/g,'');
 return kit.card(defs,`<g filter="url(#bloom)">${bare(inner+bands(rings(m[2])))}</g><g style="mix-blend-mode:multiply" opacity=".42"><rect x="-125" width="250" height="352" filter="url(#ripple)"/></g><rect x="-125" width="250" height="352" fill="url(#sun)" style="mix-blend-mode:soft-light"/>`,bare(m[1]+m[3]),r)};
const SUIT={hearts:{pip:'#FF5A6E',frame:'#E0A23A'},diamonds:{pip:'#FFB52E',frame:'#F0C04A'},clubs:{pip:'#62E08A',frame:'#5FAE6E'},spades:{pip:'#7DB2FF',frame:'#5A8CE8'}};
/** The sky behind a monster: sunbeams, and the land of its suit leaded along the foot */
const SKY={hearts:['#FF9A1F','#FFC02E','#FF7A1E','#FFD95A'],diamonds:['#F4D27A','#8FDCD8','#FFE9A8','#5CC6CC'],clubs:['#8ED6C2','#B9E79A','#F4E48A','#7CC9B8'],spades:['#2FA6C8','#7FD6E0','#3C7FD0','#A8E6EE']};
const beams=(cx,cy,k,cols,t0=0)=>[...Array(k)].map((_,i)=>{const a=t0+i/k*Math.PI*2,b=t0+(i+1)/k*Math.PI*2,R=360;const d=`M${cx} ${cy}L${n(cx+Math.cos(a)*R)} ${n(cy+Math.sin(a)*R)}L${n(cx+Math.cos(b)*R)} ${n(cy+Math.sin(b)*R)}Z`;return `<path d="${d}" fill="${cols[i%cols.length]}"/>`+came(d,3.2)}).join('');
const SCENE={
 hearts:(a,b,r)=>[-1,1].map(s=>[[108,352,46,190,'#F0384B'],[70,352,38,130,'#FF7A1E'],[122,352,34,110,'#FFC02E']].map(([x,y,w,h,c])=>{x+=r()*8;h+=r()*40;return P(`M${s*(x-w)} ${y}L${s*(x-w*.8)} ${n(y-h*.45)}L${s*(x-w*.2)} ${n(y-h*.62)}L${s*x} ${n(y-h)}L${n(s*(x+w*.5))} ${n(y-h*.6)}L${s*(x+w)} ${y}Z`,c,'M')}).join('')).join(''),
 diamonds:(a,b,r)=>[-1,1].map(s=>[[104,350,26,230,'#1FA9A6'],[70,350,20,160,'#E0A23A'],[120,352,22,120,'#62D8D2']].map(([x,y,w,h,c])=>{h+=r()*40;const q=s*x,l=`M${q-w} ${y}L${n(q-w*1.1)} ${n(y-h*.74)}L${q} ${n(y-h)}L${n(q+w*1.1)} ${n(y-h*.74)}L${q+w} ${y}Z`;return piece(l,c,'M')+groove(`M${q} ${n(y-h)}L${q} ${y}M${n(q-w*1.1)} ${n(y-h*.74)}L${q} ${n(y-h*.6)}L${n(q+w*1.1)} ${n(y-h*.74)}`,3,.5)}).join('')).join(''),
 clubs:(a,b,r)=>[-1,1].map(s=>[[74,340,30,180,8,'#1FB267'],[112,345,32,200,2,'#149457'],[104,352,24,120,26,'#8FD14F']].map(([x,y,w,h,t,c])=>{h+=r()*36;return at(s*x,y,1,P(`M0 0L${-w} ${n(-h*.35)}L${n(-w*.7)} ${n(-h*.75)}L0 ${-h}L${n(w*.7)} ${n(-h*.75)}L${w} ${n(-h*.35)}Z`,c,'S')+groove(`M0 0V${n(-h)}M0 ${n(-h*.3)}L${-w} ${n(-h*.45)}M0 ${n(-h*.3)}L${w} ${n(-h*.45)}M0 ${n(-h*.58)}L${n(-w*.75)} ${n(-h*.73)}M0 ${n(-h*.58)}L${n(w*.75)} ${n(-h*.73)}`,3,.5),s*t)}).join('')).join(''),
 spades:(a,b,r)=>[['#2F6BFF',210,34],['#1F49D8',252,30],['#10308F',296,26]].map(([c,y,h])=>{let d=`M-130 360L-130 ${y}`;for(let x=-130,i=0;x<130;x+=32,i++)d+=`L${x+10} ${n(y-h*(.5+r()*.5)*(.35+Math.abs(x+16)/130))}L${x+24} ${n(y-h*.15)}L${x+32} ${n(y+h*.1)}`;return piece(d+'L130 360Z',c,'BG')}).join('')+[[-72,80,8],[80,62,10],[62,112,6],[-92,124,6]].map(([x,y,q])=>O(x,y,q,'#DDF8FF','S')).join('')};
const room=(a,b,floor)=>{const r=rng((+now.rank||{J:11,Q:12,K:13,A:14}[now.rank]||7)*31+now.suit.length*7),trap=!+now.rank;r();r();
 if(trap){const q=['#0E8F8C','#16B8B0','#1B6FB0','#35CFC6'];return beams(0,176,18,q.map(c=>mix(c,a,.28)),r())+P(star(0,176,108,80,12,r()),mix(b,'#1B6FB0',.3),'BG')+(floor?P('M-130 300L-60 286L0 302L66 284L130 298V360H-130Z',floor,'BG'):'')}
 return beams(0,150,16,SKY[now.suit].map(c=>mix(c,a,.35)),r())+SCENE[now.suit](a,b,r)+(floor?P('M-130 304L-70 290L0 300L64 286L130 302V360H-130Z',floor,'BG'):'')};
const corner=(t,s,x=-1,color,bg)=>{const trap=!+t;
 return `<!--tag--><g><path d="${x<0?'M-125 0H-60V76L-80 100H-125Z':'M125 0H60V76L80 100H125Z'}" fill="${trap?'#0E8F8C':'#1B1230'}"/><path d="${x<0?'M-60 0V76L-80 100H-125':'M60 0V76L80 100H125'}" fill="none" stroke="${LEAD}" stroke-width="5"/>${rank('glass',t,x*90,57,t.length>1?38:43,`fill="#FFF3D0"`)}${pip(s,x*92,80,.26,`fill="${trap?'#0B1B4A':SUIT[s].pip}"`)}</g>`};
const frame=c=>`<!--frame--><g clip-path="url(#card)"><path fill-rule="evenodd" fill="${LEAD}" d="M-130-5H130V357H-130ZM-106 9L-116 19V333L-106 343H106L116 333V19L106 9Z"/><path d="M-106 9L-116 19V333L-106 343H106L116 333V19L106 9Z" fill="none" stroke="${c}" stroke-width="3"/></g><!--/frame-->`;
const ball=(x,y,r,iris,{lx=0,ly=.06,p=.42,slit=0,i=.64,lid=0,lc='#B51747',lt=0,low=0,white=C.w}={})=>{const ex=n(lx*r),ey=n(ly*r),id=`e${Math.round(x*7+900)}_${Math.round(y*7)}`,o=poly(0,0,r,r,10);
 const cover=(t,c,dir)=>{const y0=n(dir>0?-r*2:r-r*2*t),h=n(r+r*2*t);return `<g transform="rotate(${lt*dir})"><rect x="${-r*1.6}" y="${y0}" width="${n(r*3.2)}" height="${h}" fill="${c}"/><path d="M${-r*1.6} ${n(dir>0?-r+r*2*t:r-r*2*t)}H${n(r*1.6)}" stroke="${LEAD}" stroke-width="3"/></g>`};
 return at(x,y,1,`<clipPath id="${id}"><path d="${o}"/></clipPath><path d="${o}" fill="${white}"/><g clip-path="url(#${id})"><path d="${poly(ex,ey,r*i,r*i,8)}" fill="${iris}" stroke="${LEAD}" stroke-width="2.4"/>`
 +(slit?`<path d="M${ex} ${n(ey-r*i*.9)}L${n(ex+r*.2)} ${ey}L${ex} ${n(ey+r*i*.9)}L${n(ex-r*.2)} ${ey}Z" fill="${C.k}"/>`:`<path d="${poly(ex,ey,r*p,r*p,8)}" fill="${C.k}"/>`)+(lid>.4?'':`<path d="M${n(ex-r*.34)} ${n(ey-r*.2)}L${n(ex-r*.2)} ${n(ey-r*.38)}L${n(ex-r*.08)} ${n(ey-r*.16)}Z" fill="#fff"/>`)+(lid?cover(lid,lc,1):'')+(low?cover(low,lc,-1):'')+`</g>`+came(o,Math.max(3,Math.min(5,r*.2))))};
/** Eyes that burn: the brightest panes in the window */
const burn=(x,y,w,h,c,t=0,{slit=1,hot='#FFF6B0',socket='#16031A'}={})=>{const e=k=>`M${n(-w*k)} 0L${n(-w*.35*k)} ${n(-h*.82*k)}L${n(w*.45*k)} ${n(-h*.98*k)}L${n(w*k)} ${n(-h*.5*k)}L${n(w*.55*k)} ${n(h*.55*k)}L${n(-w*.3*k)} ${n(h*.76*k)}Z`;
 return at(x,y,1,pit(`M${-w*1.35} ${n(-h*.1)}L${n(-w*.5)} ${n(-h*1.6)}L${n(w*.7)} ${n(-h*1.75)}L${n(w*1.45)} ${n(-h*.9)}L${n(w*.9)} ${n(h*.9)}L${n(-w*.4)} ${n(h*1.3)}Z`,socket)
 +`<g filter="url(#glow)" opacity=".9"><path d="${e(1.1)}" fill="${c}"/></g><path d="${e(1)}" fill="${c}"/>`+came(e(1),2.6)+`<path d="${e(.5)}" fill="${hot}"/>`+(slit?`<path d="M0 ${n(-h*.9)}L${n(w*.13)} ${n(-h*.05)}L0 ${n(h*.7)}L${n(-w*.13)} ${n(-h*.05)}Z" fill="${C.k}"/>`:''),t)};
const fang=(x,y,w,h,t=0,bend=0,c=C.bone)=>at(x,y,1,`<path d="M${n(-w*.54)} ${n(-w*.16)}H${n(w*.54)}L${n(w*.3+bend*.5)} ${n(h*.55)}L${n(bend)} ${n(h*1.04)}L${n(-w*.3+bend*.5)} ${n(h*.55)}Z" fill="${c}" stroke="${LEAD}" stroke-width="1.7" stroke-linejoin="round"/>`,t);
const block=(x,y,w,h,t=0,c=C.bone)=>at(x,y,1,`<path d="M${n(-w*.5)} 0H${n(w*.5)}V${n(h*.8)}L${n(w*.32)} ${h}H${n(-w*.32)}L${n(-w*.5)} ${n(h*.8)}Z" fill="${c}" stroke="${LEAD}" stroke-width="1.7" stroke-linejoin="round"/>`,t);
const claw=(x,y,k,t,c,tip=C.horn)=>at(x,y,k,[-19,0,19].map(u=>piece(`M${u-9} 8L${u} 46L${u+9} 8Z`,tip,'S')).join('')+piece('M-28 6L-26-12L-10-27H12L27-12L29 6L22 24L10 21L9 27H-9L-10 21L-22 24Z',c,'S')+groove('M-10 20L-7-4M10 20L7-4M-7-4H7M-7-4L-10-26M7-4L12-26',3.2,.6),t);
const flame=(x,y,k,c,c2,t=0)=>at(x,y,k,piece('M0 20L-26 12L-32-12L-22-40L-8-30L-6-60L16-88L20-56L36-22L26 12Z',c,'S')+piece('M4 18L-10 8L-4-16L6-26L16-8L14 10Z',c2,'S')+groove('M-32-12L-4-16M6-26L-8-30M6-26L20-56M16-8L36-22',3,.5),t);
const crack=(d,w=5,c='#FFB52B')=>{const q=cut(d,1);return `<g filter="url(#glow)" opacity=".75"><path d="${q}" fill="none" stroke="#FF6A1F" stroke-width="${w*1.4}"/></g><path d="${q}" fill="none" stroke="${LEAD}" stroke-width="${n(w*2)}" stroke-linejoin="round"/><path d="${q}" fill="none" stroke="${c}" stroke-width="${n(w*.9)}"/>`};
module.exports={...kit,card,last,now,C,DEFS,P,O,F,G,flat,roll,groove,pit,room,shadow,corner,frame,ball,burn,fang,block,claw,flame,crack,SUIT,cut,mix,piece,panes,came,beams,poly,LEAD};
