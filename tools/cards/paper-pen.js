// Cut paper: the tools every paper card is made with. Same words as the clay pen, so the same monsters can be cut from sheets.
const kit=require('./kit');const {n,rng,both,at,rank,pip,star}=kit;
const last={};const now={suit:'hearts',rank:'2'};
/** A glow in paper is a stack of sheets, each a step brighter, so every blend turns into bands */
const bands=s=>s.replace(/(<(?:radial|linear)Gradient[^>]*>)(.*?)(<\/(?:radial|linear)Gradient>)/gs,(m,a,b,c)=>{const q=[...b.matchAll(/offset="([\d.]+)" stop-color="(#\w+)"/g)].map(x=>[+x[1],x[2]]);if(!q.length)return m;
 const N=6,at=t=>{let i=q.findIndex(x=>x[0]>=t);if(i<0)return q.at(-1)[1];if(!i)return q[0][1];const[x,y]=[q[i-1],q[i]];return mix(x[1],y[1],(t-x[0])/(y[0]-x[0]||1))};let o='';
 for(let i=0;i<N;i++){const k=at((i+.5)/N);o+=`<stop offset="${n(i/N)}" stop-color="${k}"/><stop offset="${n((i+1)/N)}" stop-color="${i<N-1?mix(k,'#3A0A1E',.18):k}"/>`}return a+o+c});
/** Soft light and soft dark become rings of see-through sheet */
const rings=s=>s.replace(/<g filter="url\(#soft\)"(?: opacity="([\d.]+)")?>(<ellipse cx="([-\d.]+)" cy="([-\d.]+)" rx="([-\d.]+)" ry="([-\d.]+)" fill="(#\w+)"[^>]*\/>)<\/g>/g,(m,o,_,x,y,a,b,c)=>[1.25,.95,.62].map(k=>`<ellipse cx="${x}" cy="${y}" rx="${n(a*k)}" ry="${n(b*k)}" fill="${c}" opacity="${n((o||.9)*.5)}"/>`).join(''));
const card=(defs,inner,over,r)=>{inner=rings(bands(inner));defs=defs.replace('<stop offset=".3"','<stop offset=".5"').replace('<stop offset=".7"','<stop offset=".5"');last.pic=inner;return kit.card(defs,inner.replace(/<!--\w+-->/g,''),over,r)};
const C={w:'#FFF8EA',k:'#1D0B2B',mouth:'#4A0A2A',tongue:'#F0647A',bone:'#FFF6E2',horn:'#FFF1D6',y:'#FFC22E'};
const hex=(c)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),un=v=>'#'+v.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return un(x.map((v,i)=>v*(1-t)+y[i]*t))};
/** Cut with scissors: curves become a run of short straight snips */
const cut=(d,tol=1.4)=>{const t=d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g);if(!t||/[a-zASTR]/.test(d.replace(/e-?\d/g,'')))return d;
 let i=0,x=0,y=0,sx=0,sy=0,c='',o='';const f=()=>+t[i++];const L=(a,b)=>{o+=`L${n(a)} ${n(b)}`};
 const go=(p,k)=>{const [x0,y0,x1,y1,x2,y2,x3,y3]=p,dx=x3-x0,dy=y3-y0,l=Math.hypot(dx,dy)||1,e=Math.max(Math.abs((x1-x0)*dy-(y1-y0)*dx),Math.abs((x2-x0)*dy-(y2-y0)*dx))/l+(l<2?Math.hypot(x1-x0,y1-y0):0);
  if(k>6||e*.75<tol){L(x3,y3);return}const m=(a,b)=>(a+b)/2,a=m(x0,x1),b=m(y0,y1),q=m(x1,x2),r=m(y1,y2),s=m(x2,x3),u=m(y2,y3),v=m(a,q),w=m(b,r),X=m(q,s),Y=m(r,u),cx=m(v,X),cy=m(w,Y);go([x0,y0,a,b,v,w,cx,cy],k+1);go([cx,cy,X,Y,s,u,x3,y3],k+1)};
 while(i<t.length){if(/[A-Z]/.test(t[i]))c=t[i++];
  if(c==='M'){x=f();y=f();sx=x;sy=y;o+=`M${n(x)} ${n(y)}`;c='L'}else if(c==='L'){x=f();y=f();L(x,y)}else if(c==='H'){x=f();L(x,y)}else if(c==='V'){y=f();L(x,y)}
  else if(c==='C'){const p=[x,y,f(),f(),f(),f(),f(),f()];go(p,0);x=p[6];y=p[7]}else if(c==='Q'){const a=f(),b=f(),X=f(),Y=f();go([x,y,x+(a-x)*2/3,y+(b-y)*2/3,X+(a-X)*2/3,Y+(b-Y)*2/3,X,Y],0);x=X;y=Y}
  else if(c==='Z'){o+='Z';x=sx;y=sy}else return d}
 return o};
const grain=`<feTurbulence type="fractalNoise" baseFrequency=".55 .8" numOctaves="3" seed="2" result="t"/><feDiffuseLighting in="t" surfaceScale=".8" diffuseConstant="1.12" lighting-color="#fff" result="g"><feDistantLight azimuth="225" elevation="62"/></feDiffuseLighting>`;
const drop=(src,d,bl,o,to)=>`<feGaussianBlur in="${src}" stdDeviation="${bl}" result="b"/><feOffset in="b" dx="${n(d*.55)}" dy="${d}" result="o"/><feColorMatrix in="o" values="0 0 0 0 .07 0 0 0 0 .03 0 0 0 0 .16 0 0 0 ${o} 0" result="${to}"/>`;
const rim=(src,o,to)=>`<feOffset in="${src}" dx="1" dy="1.3" result="in"/><feComposite in="${src}" in2="in" operator="out" result="edge"/><feColorMatrix in="edge" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 ${o} 0" result="${to}"/>`;
const AREA='x="-30%" y="-30%" width="160%" height="170%"',WHOLE='filterUnits="userSpaceOnUse" x="-150" y="-25" width="300" height="402"';
const sheet=(id,d,bl,o,area=AREA)=>`<filter id="${id}" ${area} color-interpolation-filters="sRGB">${grain}<feBlend in="SourceGraphic" in2="g" mode="multiply" result="p"/><feComposite in="p" in2="SourceGraphic" operator="in" result="sh"/>${rim('SourceGraphic',.45,'hi')}${drop('SourceGraphic',d,bl,o,'s')}<feMerge><feMergeNode in="s"/><feMergeNode in="sh"/><feMergeNode in="hi"/></feMerge></filter>`;
/** Two sheets in one cut: a darker one underneath, and the same shape a little smaller on top */
const pair=(id,d,bl,o,inset,dark)=>`<filter id="${id}" ${AREA} color-interpolation-filters="sRGB">${grain}<feColorMatrix in="SourceGraphic" values="${dark} 0 0 0 0 0 ${n(dark*.92)} 0 0 0 0 0 ${dark} 0 .02 0 0 0 1 0" result="dk"/><feBlend in="dk" in2="g" mode="multiply" result="dp"/><feComposite in="dp" in2="SourceGraphic" operator="in" result="under"/>${rim('SourceGraphic',.35,'hi1')}${drop('SourceGraphic',d,bl,o,'s1')}
<feMorphology in="SourceGraphic" operator="erode" radius="${inset}" result="sm"/>${drop('sm',2.2,1.5,.5,'s2')}<feComposite in="s2" in2="SourceGraphic" operator="in" result="s3"/><feBlend in="sm" in2="g" mode="multiply" result="tp"/><feComposite in="tp" in2="sm" operator="in" result="top"/>${rim('sm',.45,'hi2')}
<feMerge><feMergeNode in="s1"/><feMergeNode in="under"/><feMergeNode in="hi1"/><feMergeNode in="s3"/><feMergeNode in="top"/><feMergeNode in="hi2"/></feMerge></filter>`;
const DEFS=sheet('BG',4,3,.55,WHOLE)+sheet('FR',7,6,.62,WHOLE)+sheet('S',1.6,1.1,.5)+sheet('M',3.4,2.4,.55)+pair('L',7,5,.6,5,.74)
+``+sheet('soft',1.2,2.4,.3)+`<filter id="glow" x="-80%" y="-80%" width="260%" height="260%" color-interpolation-filters="sRGB"><feMorphology in="SourceGraphic" operator="dilate" radius="3.5" result="w"/>${drop('w',1.6,1.1,.5,'s')}<feMerge><feMergeNode in="s"/><feMergeNode in="w"/></feMerge></filter>
<filter id="pit" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceAlpha" values="0 0 0 0 .03 0 0 0 0 0 0 0 0 0 .06 0 0 0 -1 1" result="i"/><feGaussianBlur in="i" stdDeviation="3" result="b"/><feOffset in="b" dx="2.4" dy="5" result="o"/><feComposite in="o" in2="SourceAlpha" operator="in" result="sh"/><feOffset in="SourceAlpha" dx="1" dy="1.4" result="ro"/><feColorMatrix in="ro" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .4 0" result="rim"/><feMerge><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/><feMergeNode in="sh"/></feMerge></filter>`;
const TOL={L:2.6,M:1.3,S:.7,BG:2,FR:.8};
const P=(d,c,f='M')=>`<path d="${cut(d,TOL[f]||1)}" fill="${c}" filter="url(#${f})"/>`;
const O=(x,y,r,c,f='S',ry=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}" filter="url(#${f})"/>`;
const flat=(x,y,r,c,ry=r,o=1)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}"${o<1?` opacity="${o}"`:''}/>`;
const F=(d,c,o=1)=>`<path d="${cut(d,.6)}" fill="${c}"${o<1?` opacity="${o}"`:''}/>`;
const G=(f,s)=>`<g filter="url(#${f})">${s}</g>`;
const roll=(d,c,w,f='M')=>`<path d="${cut(d,1.2)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${f})"/>`;
/** A slit cut through the sheet */
const groove=(d,w=3.5,o=.5)=>{const q=cut(d,1);return `<path d="${q}" transform="translate(.8 1.1)" fill="none" stroke="#fff" stroke-width="${n(w*.7)}" opacity="${n(o*.5)}"/><path d="${q}" fill="none" stroke="#1D0B2B" stroke-width="${n(w*.72)}" opacity="${n(Math.min(1,o*1.1))}"/>`};
const pit=(d,c=C.mouth)=>`<path d="${cut(d,1)}" fill="${c}" filter="url(#pit)"/>`;
const shadow=()=>'';
const SUIT={hearts:{pip:'#D9304F',frame:'#6E0E38'},diamonds:{pip:'#E0801A',frame:'#6A2C0E'},clubs:{pip:'#18805A',frame:'#0E5C4C'},spades:{pip:'#2E55C9',frame:'#101E62'}};
/** A sheet with a wavy or torn hole in it */
const hole=(c,rx,ry,cy,k,amp,seed,f='FR',spiky=false)=>{const r=rng(seed);let d='';const N=k*2,pts=[];for(let i=0;i<N;i++){const t=i/N*Math.PI*2,q=(i%2?1:1-amp)*(1+(r()-.5)*.06),se=u=>Math.sign(u)*Math.abs(u)**.5;pts.push([se(Math.cos(t))*rx*q,cy+se(Math.sin(t))*ry*q])}
 if(spiky)d='M'+pts.map(p=>p.map(n).join(' ')).join('L')+'Z';else{d=`M${n((pts[N-1][0]+pts[0][0])/2)} ${n((pts[N-1][1]+pts[0][1])/2)}`;pts.forEach((p,i)=>{const q=pts[(i+1)%N];d+=`Q${n(p[0])} ${n(p[1])} ${n((p[0]+q[0])/2)} ${n((p[1]+q[1])/2)}`});d+='Z'}
 return `<path fill-rule="evenodd" d="M-160-20H160V372H-160Z${d}" fill="${c}" filter="url(#${f})"/>`};
/** What grows at the edges: flames, crystals, ferns, weed */
const SCENE={
 hearts:(a,b,r)=>{const row=(c,y,h)=>{let d=`M-140 372V${y}`;for(let x=-140;x<140;x+=40){const t=y-h*(.55+r()*.5)*(.5+Math.abs(x+20)/130);d+=`C${x-6} ${n(y-h*.35)} ${n(x+14)} ${n(t+46)} ${n(x+14+r()*12)} ${n(t)}C${n(x+34)} ${n(t+38)} ${x+48} ${n(y-h*.3)} ${x+40} ${y}`}return P(d+'V372Z',c,'BG')};return row(mix(mix(a,b,.5),'#FF8A2A',.45),226,150)+row(mix(mix(a,b,.85),'#E8452A',.4),268,140)+row(mix(b,'#8E1240',.45),318,90)},
 diamonds:(a,b,r)=>{const sh=(x,y,w,h,t,c)=>at(x,y,1,`<g filter="url(#M)"><path d="M${-w} 0L${-w*1.1} ${-h*.72}L0 ${-h}L${w*1.1} ${-h*.72}L${w} 0Z" fill="${c}"/><path d="M${-w} 0L${-w*1.1} ${-h*.72}L0 ${-h}L${-w*.1} 0Z" fill="#fff" opacity=".22"/></g>`,t);return [-1,1].map(s=>sh(s*62,330,20,210+r()*40,s*9,mix(a,b,.34))+sh(s*112,340,24,230+r()*50,s*16,mix(a,b,.62))+sh(s*92,350,18,130+r()*30,s*24,mix(a,b,.85))).join('')},
 clubs:(a,b,r)=>{const leaf=(x,y,l,w,t,c)=>at(x,y,1,P(`M0 0C${-w*1.3} ${-l*.3} ${-w} ${-l*.75} 0 ${-l}C${w} ${-l*.75} ${w*1.3} ${-l*.3} 0 0Z`,c,'M')+`<path d="M0 -6V${-l*.86}" stroke="#00000033" stroke-width="2.4"/>`,t);return [-1,1].map(s=>leaf(s*70,330,210+r()*40,34,s*12,mix(a,b,.34))+leaf(s*118,300,190+r()*40,32,s*4,mix(a,b,.6))+leaf(s*100,350,150+r()*30,28,s*34,mix(a,b,.85))).join('')},
 spades:(a,b,r)=>{const weed=(x,h,w,t,c)=>{let L=`M${-w} 0`,R='';const k=6;for(let i=1;i<=k;i++){const y=-h*i/k,q=w*(1-i/(k+.6)),s=(i%2?1:-1)*w*.75;L+=`Q${n(-q+s*1.6)} ${n(y+h/k/2)} ${n(-q+s*.2)} ${n(y)}`;R=`Q${n(q+s*1.6)} ${n(y+h/k/2)} ${n(w*(1-(i-1)/(k+.6))-s*.2)} ${n(y+h/k)}`+R}return at(x,360,1,P(L+`L${n(w*.1)} ${-h-8}`+R+'Z',c,'M'),t)};return [-1,1].map(s=>weed(s*66,230+r()*40,15,s*4,mix(a,b,.34))+weed(s*112,260+r()*40,18,s*3,mix(a,b,.62))+weed(s*90,150+r()*30,15,s*8,mix(a,b,.85))).join('')+[[-70,90,7],[78,70,9],[60,110,5],[-88,130,5]].map(([x,y,q])=>O(x,y,q,mix(a,'#ffffff',.5),'S')).join('')}};
const room=(a,b,floor)=>{const seed=+now.rank||{J:11,Q:12,K:13,A:14}[now.rank]||7,r=rng(seed*31+now.suit.length*7),trap=!+now.rank;
 let o=`<rect x="-125" width="250" height="352" fill="${mix(a,'#ffffff',.18)}"/>`;
 if(trap)o+=P(star(0,176,290,86,11,r()),mix(a,b,.4),'BG')+hole(mix(a,b,.62),112,160,176,11,.16,seed,'BG',true);
 else o+=O(0,150,84,mix(a,'#ffffff',.5),'BG')+SCENE[now.suit](a,b,r);
 return o+(floor?P('M-150 306C-110 288-60 300-20 290C30 280 80 300 150 286V380H-150Z',floor,'BG'):'')};
const corner=(t,s,x=-1,color,bg)=>{const trap=!+t,B=trap?'#21C7BE':'#FFF4DF',I=trap?'#0B1B4A':'#2B1238';
 return at(x*88,0,1,P('M-27-10H27V82L0 98L-27 82Z',B,'M')+rank('paper',t,0,51,39,`fill="${I}"`)+pip(s,0,71,.235,`fill="${trap?I:SUIT[s].pip}"`))};
const frame=c=>{const seed=(+now.rank||{J:11,Q:12,K:13,A:14}[now.rank]||7)+now.suit.length,trap=!+now.rank;const sp=trap||now.suit==='hearts'||now.suit==='diamonds';
 return `<g clip-path="url(#card)">${hole(trap?'#0B4A56':c,117,168,176,sp?15:17,trap?.085:sp?.06:.05,seed,'FR',sp)}</g>`};
const ball=(x,y,r,iris,{lx=0,ly=.06,p=.42,slit=0,i=.64,lid=0,lc='#B51747',lt=0,low=0,white=C.w}={})=>{const ex=n(lx*r),ey=n(ly*r),id=`e${Math.round(x*7+900)}_${Math.round(y*7)}`;
 const cover=(t,c,dir)=>`<g transform="rotate(${lt*dir})"><rect x="${-r*1.6}" y="${n(dir>0?-r*2:r-r*2*t)}" width="${n(r*3.2)}" height="${n(r+r*2*t)}" fill="${c}" filter="url(#S)"/></g>`;
 return at(x,y,1,`<clipPath id="${id}"><circle r="${n(r+.4)}"/></clipPath>`+O(0,0,r,white,'S')+`<g clip-path="url(#${id})">`+O(ex,ey,n(r*i),iris,'S')+(slit?`<path d="M${ex} ${n(ey-r*i*.92)}L${n(ex+r*.19)} ${ey}L${ex} ${n(ey+r*i*.92)}L${n(ex-r*.19)} ${ey}Z" fill="${C.k}"/>`:flat(ex,ey,n(r*p),C.k))+(lid>.4?'':flat(n(ex-r*.22),n(ey-r*.26),n(r*.12),'#fff'))+(lid?cover(lid,lc,1):'')+(low?cover(low,lc,-1):'')+'</g>')};
const burn=(x,y,w,h,c,t=0,{slit=1,hot='#FFF6B0',socket='#16031A'}={})=>{const e=(k)=>`M${n(-w*k)} 0L${n(-w*.35*k)} ${n(-h*.78*k)}L${n(w*.45*k)} ${n(-h*.95*k)}L${n(w*k)} ${n(-h*.5*k)}L${n(w*.55*k)} ${n(h*.5*k)}L${n(-w*.3*k)} ${n(h*.72*k)}Z`;
 return at(x,y,1,pit(`M${-w*1.35} ${n(-h*.1)}C${-w*.9} ${-h*2} ${w*.8} ${-h*2.1} ${w*1.45} ${-h*.9}C${w*1.5} ${h*1.1} ${w*.2} ${h*1.9} ${-w*.7} ${h*1.2}C${-w*1.2} ${h*.9} ${-w*1.4} ${h*.4} ${-w*1.35} ${n(-h*.1)}Z`,socket)
 +`<path d="${e(1.12)}" fill="${mix(c,'#C01020',.45)}" filter="url(#S)"/><path d="${e(.84)}" fill="${c}" filter="url(#S)"/><path d="${e(.46)}" fill="${hot}"/>`+(slit?`<path d="M0 ${n(-h*.86)}L${n(w*.13)} ${n(-h*.05)}L0 ${n(h*.66)}L${n(-w*.13)} ${n(-h*.05)}Z" fill="${C.k}"/>`:''),t)};
/** Teeth are straight cuts: a long triangle */
const fang=(x,y,w,h,t=0,bend=0,c=C.bone)=>at(x,y,1,`<path d="M${n(-w*.54)} ${n(-w*.2)}H${n(w*.54)}L${n(w*.36+bend*.4)} ${n(h*.55)}L${n(bend)} ${n(h*1.03)}L${n(-w*.36+bend*.4)} ${n(h*.55)}Z" fill="${c}"/>`,t);
const block=(x,y,w,h,t=0,c=C.bone)=>at(x,y,1,`<path d="M${n(-w*.5)} 0H${n(w*.5)}L${n(w*.45)} ${n(h*.96)}L${n(-w*.43)} ${h}Z" fill="${c}"/>`,t);
const claw=(x,y,k,t,c,tip=C.horn)=>at(x,y,k,G('S',[-19,0,19].map(u=>`<path d="M${u-9} 8L${u} 45L${u+9} 8Z" fill="${tip}"/>`).join(''))+P('M-27-8C-30-32 30-32 29-6C34 10 32 18 28 24C22 30 14 28 10 20C6 30-6 30-10 20C-14 28-24 30-28 22C-32 16-30 4-27-8Z',c,'M')+'<path d="M-10 18V2M10 18V2" stroke="#00000038" stroke-width="2.6" stroke-linecap="round"/>',t);
const flame=(x,y,k,c,c2,t=0)=>at(x,y,k,P('M0 20C-34 20-40-14-22-40C-18-28-12-26-8-30C-14-58 2-78 16-88C14-66 34-50 36-22C38 6 26 20 0 20Z',c,'M')+P('M4 20C-12 20-16 2-4-16C0-10 4-12 6-24C18-12 24 20 4 20Z',c2,'S'),t);
const crack=(d,w=5,c='#FFB52B')=>{const q=cut(d,1);return `<path d="${q}" fill="none" stroke="#3A0618" stroke-width="${n(w*2.1)}" stroke-linejoin="round"/><path d="${q}" transform="translate(.6 1)" fill="none" stroke="#FF6A1F" stroke-width="${n(w*1.3)}"/><path d="${q}" transform="translate(.8 1.4)" fill="none" stroke="${c}" stroke-width="${n(w*.7)}"/>`};
module.exports={...kit,card,last,now,C,DEFS,P,O,F,G,flat,roll,groove,pit,room,shadow,corner,frame,ball,burn,fang,block,claw,flame,crack,SUIT,cut,mix,hole,sheet,bands,rings};
