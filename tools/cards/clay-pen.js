// Modelling clay: the tools every clay card is made with. x from the card's middle, y from its top; card 250 x 352.
const kit=require('./kit');const {n,rng,both,at,rank,pip}=kit;
// The suits mark where back pieces, headgear and eyes begin. A card leaves the marks out; a fusion (clay-fusion.js) reads them from `last`
const last={};const card=(defs,inner,over,r)=>{last.pic=inner;return kit.card(defs,inner.replace(/<!--\w+-->/g,''),over,r)};
const C={w:'#FFF6E6',k:'#2A0E24',mouth:'#5E0A2C',tongue:'#F4607C',bone:'#FFE9CC',horn:'#FFDFB8',y:'#FFC61A'};
const lump=(id,r,s,sp,sh,wide)=>`<filter id="${id}" x="-30%" y="-30%" width="160%" height="170%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="${r}" result="b"/>
<feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="3" seed="4" result="t"/><feColorMatrix in="t" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .9 0 0 0 -.1" result="ta"/>
<feComposite in="b" in2="ta" operator="arithmetic" k1="0" k2="1" k3="${n(.28/Math.sqrt(r))}" result="h"/>
<feDiffuseLighting in="h" surfaceScale="${s}" diffuseConstant="1.18" lighting-color="#FFF4EA" result="d"><feDistantLight azimuth="238" elevation="52"/></feDiffuseLighting>
<feBlend in="SourceGraphic" in2="d" mode="multiply" result="m${wide?'0':''}"/>${wide?`<feColorMatrix in="SourceAlpha" values="0 0 0 0 .2 0 0 0 0 .0 0 0 0 0 .2 0 0 0 -1 1" result="inv"/><feGaussianBlur in="inv" stdDeviation="${wide}" result="ib"/><feOffset in="ib" dx="${-wide*.7}" dy="${-wide*.9}" result="io"/><feColorMatrix in="io" values="0 0 0 0 .25 0 0 0 0 .0 0 0 0 0 .2 0 0 0 .55 0" result="dark"/><feColorMatrix in="SourceAlpha" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -1 1" result="inw"/><feGaussianBlur in="inw" stdDeviation="${wide*.7}" result="iw"/><feOffset in="iw" dx="${wide*.55}" dy="${wide*.7}" result="iwo"/><feColorMatrix in="iwo" values="0 0 0 0 1 0 0 0 0 .9 0 0 0 0 .7 0 0 0 .2 0" result="light"/><feMerge result="m"><feMergeNode in="m0"/><feMergeNode in="light"/><feMergeNode in="dark"/></feMerge>`:''}
<feSpecularLighting in="h" surfaceScale="${s*.8}" specularConstant="${sp}" specularExponent="18" lighting-color="#FFFFFF" result="s"><feDistantLight azimuth="235" elevation="58"/></feSpecularLighting>
<feComposite in="m" in2="s" operator="arithmetic" k2="1" k3=".5" result="l"/><feComposite in="l" in2="SourceAlpha" operator="in" result="lit"/>
<feGaussianBlur in="SourceAlpha" stdDeviation="${sh}" result="sb"/><feOffset in="sb" dx="${n(sh*.5)}" dy="${n(sh*.95)}" result="so"/><feColorMatrix in="so" values="0 0 0 0 .12 0 0 0 0 .02 0 0 0 0 .1 0 0 0 .55 0" result="sc"/>
<feMerge><feMergeNode in="sc"/><feMergeNode in="lit"/></feMerge></filter>`;
/** The same clay for a shape as big as the card, lit only where the card is */
const sheet=(id,...a)=>lump(id,...a).replace('x="-30%" y="-30%" width="160%" height="170%"','filterUnits="userSpaceOnUse" x="-150" y="-25" width="300" height="402"');
const DEFS=sheet('BG',4,7,.5,3.4)+lump('S',1.6,3.2,.5,1.8)+lump('M',4,7,.5,3.4)+lump('L',8,15,.5,6,20)
+`<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter><filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="pit" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceAlpha" values="0 0 0 0 .08 0 0 0 0 0 0 0 0 0 .08 0 0 0 -1 1" result="i"/><feGaussianBlur in="i" stdDeviation="6" result="b"/><feOffset in="b" dx="3" dy="6" result="o"/><feComposite in="o" in2="SourceAlpha" operator="in" result="sh"/><feGaussianBlur in="SourceAlpha" stdDeviation="1" result="r"/><feOffset in="r" dx="1.4" dy="2" result="ro"/><feColorMatrix in="ro" values="0 0 0 0 1 0 0 0 0 .85 0 0 0 0 .8 0 0 0 .4 0" result="rim"/><feMerge><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/><feMergeNode in="sh"/></feMerge></filter>`;
const P=(d,c,f='M')=>`<path d="${d}" fill="${c}" filter="url(#${f})"/>`;
const O=(x,y,r,c,f='S',ry=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}" filter="url(#${f})"/>`;
const flat=(x,y,r,c,ry=r,o=1)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}"${o<1?` opacity="${o}"`:''}/>`;
const F=(d,c,o=1)=>`<path d="${d}" fill="${c}"${o<1?` opacity="${o}"`:''}/>`;
const G=(f,s)=>`<g filter="url(#${f})">${s}</g>`;
/** A rolled sausage of clay along a line */
const roll=(d,c,w,f='M')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${f})"/>`;
/** A line pressed in with a tool */
const groove=(d,w=3.5,o=.5)=>`<path d="${d}" transform="translate(1 1.6)" fill="none" stroke="#FFE3D0" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${n(o*.55)}"/><path d="${d}" fill="none" stroke="#2A0418" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const pit=(d,c=C.mouth)=>`<path d="${d}" fill="${c}" filter="url(#pit)"/>`;
const room=(a,b,floor)=>`<defs><radialGradient id="bg" cx=".5" cy=".46" r=".72"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><rect x="-125" width="250" height="352" fill="url(#bg)"/>`+(floor?P('M-150 300C-70 284 70 284 150 300V380H-150Z',floor,'L'):'');
const shadow=(y,rx,o=.45,x=0)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${n(rx*.17)}" fill="#1a0614" opacity="${o}" filter="url(#soft)"/>`;
const SUIT={hearts:{pip:'#FF7A8C',frame:'#FF6E7F'},diamonds:{pip:'#FFC94D',frame:'#F6B23C'},clubs:{pip:'#8ADF76',frame:'#62C46C'},spades:{pip:'#8FB6FF',frame:'#6C93F5'}};
const corner=(t,s,x=-1,color='#FFF6E6',bg='#2C1030')=>`<g clip-path="url(#card)">${P(x<0?'M-130-6H-62V76C-62 92-70 100-86 100H-130Z':'M130-6H62V76C62 92 70 100 86 100H130Z',bg,'M')}${rank('clay',t,x*91,55,t.length>1?35:42,`fill="${color}" filter="url(#S)"`)}${pip(s,x*91,77,.27,`fill="${SUIT[s].pip}" filter="url(#S)"`)}</g>`;
const frame=c=>`<g filter="url(#S)"><path fill-rule="evenodd" fill="${c}" d="M-107 0H107A18 18 0 0 1 125 18V334A18 18 0 0 1 107 352H-107A18 18 0 0 1-125 334V18A18 18 0 0 1-107 0ZM-102 11A12 12 0 0 0-114 23V329A12 12 0 0 0-102 341H102A12 12 0 0 0 114 329V23A12 12 0 0 0 102 11Z"/></g>`;
/** A ball eye. lx, ly: where it looks; p: pupil size; slit; lid: how far a lid of color lc comes down, turned by lt; low: lower lid */
const ball=(x,y,r,iris,{lx=0,ly=.06,p=.42,slit=0,i=.64,lid=0,lc='#B51747',lt=0,low=0,white=C.w}={})=>{const ex=n(lx*r),ey=n(ly*r);
 const id=`e${Math.round(x*7+900)}_${Math.round(y*7)}`;const cover=(t,c,dir)=>{const h=r*1.5;return `<g clip-path="url(#${id})"><g transform="rotate(${lt*dir})"><rect x="${-r*1.5}" y="${dir>0?-r*1.5:r-r*2*t}" width="${r*3}" height="${n(dir>0?r*.5+r*2*t:h)}" fill="${c}"/><path d="M${-r*1.5} ${n(dir>0?-r+r*2*t:r-r*2*t)}H${r*1.5}" stroke="#2A0418" stroke-width="${n(r*.13)}" opacity=".55"/></g></g>`};
 return at(x,y,1,`<clipPath id="${id}"><circle r="${n(r+.6)}"/></clipPath><g filter="url(#S)"><circle r="${r}" fill="${white}"/>`
 +flat(ex,ey,n(r*i),iris)+(slit?flat(ex,ey,n(r*.15),C.k,n(r*i*.92)):flat(ex,ey,n(r*p),C.k))+(lid?cover(lid,lc,1):'')+(low?cover(low,lc,-1):'')+'</g>'
 +(lid>.4?'':flat(n(ex-r*.24),n(ey-r*.3),n(r*.16),'#fff')))};
/** An eye that burns in a dark socket: no white, no mercy. Drawn for the right side */
const burn=(x,y,w,h,c,t=0,{slit=1,hot='#FFF6B0',socket='#1C0210'}={})=>at(x,y,1,G('pit',F(`M${-w*1.35} ${n(-h*.1)}C${-w*.9} ${-h*2} ${w*.8} ${-h*2.1} ${w*1.45} ${-h*.9}C${w*1.5} ${h*1.1} ${w*.2} ${h*1.9} ${-w*.7} ${h*1.2}C${-w*1.2} ${h*.9} ${-w*1.4} ${h*.4} ${-w*1.35} ${n(-h*.1)}Z`,socket))
 +`<g filter="url(#glow)" opacity=".85">${F(`M${-w} 0C${-w*.4} ${-h} ${w*.5} ${-h} ${w} ${-h*.5}C${w*.7} ${h*.8} ${-w*.4} ${h} ${-w} 0Z`,c)}</g>`
 +F(`M${-w} 0C${-w*.4} ${-h} ${w*.5} ${-h} ${w} ${-h*.5}C${w*.7} ${h*.8} ${-w*.4} ${h} ${-w} 0Z`,c)+flat(0,-h*.05,w*.42,hot,h*.5)+(slit?flat(0,-h*.05,w*.1,'#1C0210',h*.72):''),t);
/** Teeth, root at 0,0 pointing down */
const fang=(x,y,w,h,t=0,bend=0,c=C.bone)=>at(x,y,1,F(`M${-w/2} 0C${-w/2} ${n(h*.45)} ${n(-w*.3+bend*.6)} ${n(h*.8)} ${bend} ${h}C${n(w*.3+bend*.6)} ${n(h*.8)} ${w/2} ${n(h*.45)} ${w/2} 0C${n(w/4)} ${n(-w*.3)} ${n(-w/4)} ${n(-w*.3)} ${-w/2} 0Z`,c),t);
const block=(x,y,w,h,t=0,c=C.bone)=>at(x,y,1,`<rect x="${-w/2}" y="0" width="${w}" height="${h}" rx="${n(Math.min(w,h)*.28)}" fill="${c}"/>`,t);
const claw=(x,y,k,t,c,tip=C.horn,nail='#00000000')=>at(x,y,k,P('M-27-8C-30-32 30-32 29-6C32 18 20 26 0 26C-20 26-30 16-27-8Z',c,'M')+[-19,0,19].map(u=>P(`M${u-8.5} 8C${u-9} 24 ${u-3} 38 ${u} 42C${u+3} 38 ${u+9} 24 ${u+8.5} 8Z`,tip,'S')+O(u,7,10.5,c,'S',12)).join(''),t);
const flame=(x,y,k,c,c2,t=0)=>at(x,y,k,P('M0 20C-34 20-40-14-22-40C-18-28-12-26-8-30C-14-58 2-78 16-88C14-66 34-50 36-22C38 6 26 20 0 20Z',c,'M')+P('M4 20C-12 20-16 2-4-16C0-10 4-12 6-24C18-12 24 20 4 20Z',c2,'S'),t);
/** Molten cracks */
const crack=(d,w=5,c='#FFB52B')=>`<g filter="url(#glow)" opacity=".8"><path d="${d}" fill="none" stroke="#FF5A1F" stroke-width="${w*1.8}" stroke-linecap="round" stroke-linejoin="round"/></g>`+groove(d,w*1.9,.75)+`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
module.exports={...kit,card,last,C,DEFS,P,O,F,G,flat,roll,groove,pit,room,shadow,corner,frame,ball,burn,fang,block,claw,flame,crack,SUIT};
