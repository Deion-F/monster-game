// Style: modelling clay. No outlines; every part is its own lump, shaped by light.
const {PIPS,n,rng,both,at,rank,pip,card,star}=require('./kit');
const C={h:'#F0395F',hd:'#B51747',hl:'#FF7A8C',horn:'#FFE3C2',y:'#FFC61A',w:'#FFF6E6',k:'#2A0E24',mouth:'#5E0A2C',g:'#35B45E',gd:'#137A4B',gl:'#8ADF76',cream:'#FFEFC9',b:'#4B78F0',bd:'#2A3FC0',bl:'#8FB6FF',pk:'#FF6FC4'};
const lump=(id,r,s,sp,sh,wide)=>`<filter id="${id}" x="-30%" y="-30%" width="160%" height="170%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="${r}" result="b"/>
<feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="3" seed="4" result="t"/><feColorMatrix in="t" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .9 0 0 0 -.1" result="ta"/>
<feComposite in="b" in2="ta" operator="arithmetic" k1="0" k2="1" k3="${n(.28/Math.sqrt(r))}" result="h"/>
<feDiffuseLighting in="h" surfaceScale="${s}" diffuseConstant="1.18" lighting-color="#FFF4EA" result="d"><feDistantLight azimuth="238" elevation="52"/></feDiffuseLighting>
<feBlend in="SourceGraphic" in2="d" mode="multiply" result="m${wide?'0':''}"/>${wide?`<feColorMatrix in="SourceAlpha" values="0 0 0 0 .2 0 0 0 0 0 0 0 0 0 .25 0 0 0 -1 1" result="inv"/><feGaussianBlur in="inv" stdDeviation="${wide}" result="ib"/><feOffset in="ib" dx="${-wide*.7}" dy="${-wide*.9}" result="io"/><feColorMatrix in="io" values="0 0 0 0 .22 0 0 0 0 0 0 0 0 0 .26 0 0 0 .5 0" result="dark"/><feColorMatrix in="SourceAlpha" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -1 1" result="inw"/><feGaussianBlur in="inw" stdDeviation="${wide*.7}" result="iw"/><feOffset in="iw" dx="${wide*.55}" dy="${wide*.7}" result="iwo"/><feColorMatrix in="iwo" values="0 0 0 0 1 0 0 0 0 .95 0 0 0 0 .82 0 0 0 .3 0" result="light"/><feMerge result="m"><feMergeNode in="m0"/><feMergeNode in="light"/><feMergeNode in="dark"/></feMerge>`:''}
<feSpecularLighting in="h" surfaceScale="${s*.8}" specularConstant="${sp}" specularExponent="18" lighting-color="#FFFFFF" result="s"><feDistantLight azimuth="235" elevation="58"/></feSpecularLighting>
<feComposite in="m" in2="s" operator="arithmetic" k2="1" k3=".55" result="l"/><feComposite in="l" in2="SourceAlpha" operator="in" result="lit"/>
<feGaussianBlur in="SourceAlpha" stdDeviation="${sh}" result="sb"/><feOffset in="sb" dx="${n(sh*.5)}" dy="${n(sh*.95)}" result="so"/><feColorMatrix in="so" values="0 0 0 0 .12 0 0 0 0 .02 0 0 0 0 .1 0 0 0 .55 0" result="sc"/>
<feMerge><feMergeNode in="sc"/><feMergeNode in="lit"/></feMerge></filter>`;
const DEFS=lump('S',1.6,3.2,.5,1.8)+lump('M',4,7,.5,3.4)+lump('L',8,15,.5,6,20)+`<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>`;
const P=(d,c,f='M')=>`<path d="${d}" fill="${c}" filter="url(#${f})"/>`;
const O=(x,y,r,c,f='S',ry=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}" filter="url(#${f})"/>`;
const flat=(x,y,r,c,ry=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}"/>`;
const grp=(f,s)=>`<g filter="url(#${f})">${s}</g>`;
const room=(a,b,floor,id='bg')=>`<defs><radialGradient id="${id}" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><rect x="-125" width="250" height="352" fill="url(#${id})"/>`+(floor?P('M-150 300C-70 284 70 284 150 300V380H-150Z',floor,'L'):'');
const shadow=(y,rx,o=.45)=>`<ellipse cx="0" cy="${y}" rx="${rx}" ry="${n(rx*.17)}" fill="#1a0614" opacity="${o}" filter="url(#soft)"/>`;
const corner=(t,s,x=-1,color='#FFF6E6')=>`<g clip-path="url(#card)">${P(x<0?'M-130-6H-62V76C-62 92-70 100-86 100H-130Z':'M130-6H62V76C62 92 70 100 86 100H130Z','#2C1030','M')}${rank('clay',t,x*91,55,t.length>1?35:42,`fill="${color}" filter="url(#S)"`)}${pip(s,x*91,77,.27,`fill="${{hearts:C.hl,clubs:C.gl,spades:C.bl}[s]}" filter="url(#S)"`)}</g>`;
const frame=(c,dash)=>`<g filter="url(#S)"><path fill-rule="evenodd" fill="${c}" d="M-107 0H107A18 18 0 0 1 125 18V334A18 18 0 0 1 107 352H-107A18 18 0 0 1-125 334V18A18 18 0 0 1-107 0ZM-102 11A12 12 0 0 0-114 23V329A12 12 0 0 0-102 341H102A12 12 0 0 0 114 329V23A12 12 0 0 0 102 11Z"/></g>`;
const ball=(x,y,r,iris,{look=0,slit=0,pr=.5}={})=>O(x,y,r,C.w)+flat(x+look*r,y+r*.08,r*.62,iris)+(slit?flat(x+look*r,y+r*.08,r*.17,C.k,r*.5):flat(x+look*r,y+r*.08,r*pr*.8,C.k))+flat(x-r*.24+look*r,y-r*.28,r*.17,'#fff');
const tooth=(x,y,w,h,turn=0)=>at(x,y,1,`<path d="M${-w/2} 0C${-w/2} ${h*.5} ${-w*.22} ${h} 0 ${h}C${w*.22} ${h} ${w/2} ${h*.5} ${w/2} 0C${w/4} ${-h*.16} ${-w/4} ${-h*.16} ${-w/2} 0Z" fill="${C.w}"/>`,turn);
const shroom=(x,y,k,t,cap=C.gd)=>at(x,y,k,P('M-9 2C-7-10-7-20-9-28H9C7-20 7-10 9 2Z',C.cream,'S')+P('M-28-24C-28-50-12-60 0-60C12-60 28-50 28-24C14-18-14-18-28-24Z',cap,'M')+O(-10,-40,5.5,C.y)+O(9,-46,6.5,C.y)+O(14,-31,4,C.y),t);
const hill=(x,y,r,c)=>O(x,y,r,c,'L',r*.7);

function club3(){
 return card(DEFS,room('#BDEB8C','#1F8A57')+hill(-95,300,70,'#3FAE5C')+hill(100,305,80,'#2F9A56')+P('M-150 298C-70 280 70 280 150 298V380H-150Z','#57C266','L')
 +shroom(-88,300,.72,-10,'#E85C4A')+shroom(95,304,.55,12,'#E85C4A')+shadow(306,70)
 // feet, body, arms
 +O(-26,301,19,C.gl,'M',13)+O(26,301,19,C.gl,'M',13)
 +P('M-46 214C-54 252-60 300 0 300C60 300 54 252 46 214Z',C.cream,'L')
 +P('M-46 246C-70 268-92 262-90 246C-86 234-70 240-44 226Z',C.cream,'M')+P('M48 236C72 232 86 250 78 262C68 270 60 254 46 252Z',C.cream,'M')
 +P('M-98 206C-104 130-56 92 0 92C56 92 104 130 98 206C92 226-92 226-98 206Z',C.gd,'L')
 +P('M-90 206C-60 222 60 222 90 206C84 226 50 232 0 232C-50 232-84 226-90 206Z','#0E5E3E','M')
 +O(-44,140,17,C.y)+O(18,122,21,C.y)+O(64,166,14,C.y)+O(-12,176,11,C.y)+O(-76,182,8,C.y)+O(42,194,7,C.y)
 +ball(-19,244,15,'#2F9A56',{look:.1})+ball(21,242,17,'#2F9A56',{look:-.1})
 +O(-35,264,7,'#FFB09A')+O(38,264,7,'#FFB09A')
 +`<path d="M-17 265C-6 271 8 271 19 264C18 282 9 289 1 289C-8 289-16 280-17 265Z" fill="${C.mouth}"/>`+flat(1,284,8,'#FF7D8E',4)+grp('S',tooth(-7,268,8,9)+tooth(9,267,8,9))
 ,frame('#8ADF76')+corner('3','clubs'))}

// The demon: body, head and hands apart, so the fusion can press the mushroom into it
const claw=(x,y,k,t)=>at(x,y,k,P('M-27-8C-30-32 30-32 29-6C32 18 20 26 0 26C-20 26-30 16-27-8Z',C.h,'M')+[-19,0,19].map(u=>P(`M${u-8.5} 8C${u-9} 24 ${u-3} 38 ${u} 40C${u+3} 38 ${u+9} 24 ${u+8.5} 8Z`,C.horn,'S')+O(u,7,10.5,C.hl,'S',12)).join(''),t);
const horns=`<g transform="translate(0 30) scale(.84)">`+both(P('M34 92C60 92 78 76 74 54C72 40 62 36 64 24C66 12 84 12 94 28C112 62 92 112 46 120Z',C.horn,'M')+[[70,86,-38],[84,62,-8],[83,38,22]].map(([x,y,t])=>at(x,y,1,P('M-13-3.5C-5-1 5-1 13-3.5V2C5 4.5-5 4.5-13 2Z','#F2BF8D','S'),t)).join(''))+'</g>';
const torso=(fill,extra='')=>P('M-92 352C-112 250-70 206 0 206C70 206 112 250 92 352Z',fill,'L')+extra;
const headD='M0 62C50 62 74 96 76 140C78 196 54 236 0 236C-54 236-78 196-76 140C-74 96-50 62 0 62Z';
const grin=(y=168)=>at(0,y,1,`<path d="M-62-14C-30 4 30 4 62-14C66 34 34 56 0 56C-34 56-66 34-62-14Z" fill="${C.mouth}"/><path d="M-30 44C-18 26 18 26 30 44C18 56-18 56-30 44Z" fill="#FF7D8E"/>`
 +grp('S',[-46,-28,-9.5,9.5,28,46].map((x,i)=>tooth(x,-4+6*(1-(x/50)**2),17,[21,24,27,27,24,21][i],x*-.12)).join(''))+grp('S',[-34,-17,0,17,34].map(x=>at(x,49-Math.abs(x)*.28-(Math.abs(x)>30?4:0),1,tooth(0,0,14,17,180))).join('')));
const brows=c=>both(P('M6 112C18 108 46 92 62 96C70 102 66 112 54 114C38 118 22 126 10 126C2 124 0 116 6 112Z',c,'S'));
const spikes=both(P('M70 232C78 210 96 196 106 196C110 212 104 236 92 250Z',C.horn,'M'));
function heart10(){
 const flame=(x,y,k,c,c2)=>at(x,y,k,P('M0 20C-34 20-40-14-22-40C-18-28-12-26-8-30C-14-58 2-78 16-88C14-66 34-50 36-22C38 6 26 20 0 20Z',c,'M')+P('M4 20C-12 20-16 2-4-16C0-10 4-12 6-24C18-12 24 20 4 20Z',c2,'S'));
 return card(DEFS,room('#FF9A5C','#8E1240')+flame(-92,214,1.25,'#FF7A2B',C.y)+flame(90,206,1.35,'#FF7A2B',C.y)+flame(-50,120,.9,'#F5532F',C.y)+flame(50,112,.95,'#F5532F',C.y)+shadow(330,120,.5)
 +spikes+torso(C.h)+P('M-46 352C-54 290-30 256 0 256C30 256 54 290 46 352Z',C.hl,'L')+horns
 +P(headD,C.h,'L')+both(ball(31,134,19,C.y,{look:-.12,slit:1}))+brows(C.hd)+both(O(9,160,4,C.hd))+grin(174)
 +claw(-78,300,1.1,8)+claw(78,300,1.1,-8)
 ,frame('#FFB52B')+corner('10','hearts'))}

function fusion(){
 const clip=`<clipPath id="hd"><path d="${headD}"/></clipPath><clipPath id="td"><path d="M-92 352C-112 250-70 206 0 206C70 206 112 250 92 352Z"/></clipPath><filter id="swirl" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".012 .016" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="62" xChannelSelector="R" yChannelSelector="G"/></filter>`;
 const marb=(seed,y0,y1)=>{const r=rng(seed);let o='';for(let y=y0;y<y1;y+=27)o+=`<path d="M-140 ${y}L140 ${y-46}V${n(y-46+9+r()*9)}L-140 ${n(y+8+r()*11)}Z" fill="${r()>.35?C.g:C.gl}"/>`;return `<g filter="url(#swirl)">${o}</g>`};
 return card(DEFS+clip,room('#FFD36B','#7A2A5E')+hill(-100,250,60,'#B8426A')+hill(104,240,66,'#2F9A56')+shadow(330,120,.5)
 +shroom(-98,244,.95,-20)+shroom(100,240,1.05,18)
 +`<g filter="url(#L)"><path d="M-92 352C-112 250-70 206 0 206C70 206 112 250 92 352Z" fill="${C.h}"/><g clip-path="url(#td)">${marb(3,230,420)}</g></g>`
 +horns
 +`<g filter="url(#L)"><path d="${headD}" fill="${C.h}"/><g clip-path="url(#hd)">${marb(8,80,300)}</g></g>`
 +P('M-88 100C-92 40-50 14 0 14C50 14 92 40 88 100C60 112-60 112-88 100Z',C.gd,'L')+O(-30,48,13,C.y)+O(20,38,16,C.y)+O(60,74,11,C.y)+O(-62,80,10,C.y)+O(4,80,9,C.y)
 +ball(-33,134,24,'#2F9A56',{look:.1,slit:1})+ball(33,134,24,'#2F9A56',{look:-.1,slit:1})
 +grin(178)
 +claw(-78,300,1.1,8)+claw(78,300,1.1,-8)+shroom(-34,330,.42,-14)+shroom(8,338,.36,10,'#E85C4A')
 ,frame('#FFF0D2')+corner('10','hearts')+corner('3','clubs',1))}

function ace(){
 const finger=(x,y,t,l,w)=>at(x,y,1,P(`M${-w} 20C${-w*1.1} ${-l*.6} ${-w*1.25} ${-l} 0 ${-l}C${w*1.25} ${-l} ${w*1.1} ${-l*.6} ${w} 20Z`,C.b,'M')+[.18,.44,.68].map((u,i)=>O(0,-l*u-4,w*(.46-.06*i),C.bl,'S')+flat(0,-l*u-4,w*(.24-.03*i),C.bd)).join(''),t);
 let bub='';const r=rng(5);for(let i=0;i<9;i++)bub+=`<circle cx="${n(-110+r()*220)}" cy="${n(20+r()*300)}" r="${n(3+r()*7)}" fill="#BFF3FF" opacity=".5" filter="url(#S)"/>`;
 return card(DEFS,room('#3FC6D8','#122A86')+bub+P('M-150 318C-60 300 60 306 150 318V380H-150Z','#E8C07A','L')+shadow(318,90)
 +finger(-58,180,-17,98,22)+finger(-20,166,-5,122,23)+finger(22,166,6,116,23)+finger(60,180,19,90,21)
 +P('M-74 250C-106 246-122 214-116 190C-106 178-92 190-88 206C-82 214-70 214-62 214Z',C.b,'M')+O(-106,206,7,C.bl)
 +P('M-82 210C-84 164-44 152 0 152C44 152 84 164 82 210C84 284 56 318 0 318C-56 318-84 284-82 210Z',C.b,'L')
 +O(0,204,37,C.bd,'M',32)+O(0,206,29,C.w,'S',25)+flat(0,208,17,C.pk)+flat(0,208,5,C.k,15)+flat(-9,197,4.5,'#fff')
 +P('M-50 196C-30 170 30 170 50 196C34 190 18 196 0 200C-18 196-34 190-50 196Z',C.bd,'S')
 +`<path d="M-58 246C-28 262 28 262 58 246C60 284 32 300 0 300C-32 300-60 284-58 246Z" fill="#170B4E"/>`
 +grp('S',[-43,-26,-9,9,26,43].map((x,i)=>tooth(x,254+5*(1-(x/46)**2),15,[16,20,22,22,20,16][i])).join('')+[-33,-16,0,16,33].map(x=>at(x,295-Math.abs(x)*.26,1,tooth(0,0,13,14,180))).join(''))
 ,frame('#21C7BE')+corner('A','spades'))}
function back(){
 let o='';const c=[C.h,C.y,C.g,C.b];for(let i=0;i<8;i++)for(let j=0;j<6;j++)o+=O(-105+j*42+(i%2?21:0),22+i*44,11,c[(i*2+j)%4]);
 return card(DEFS,room('#5B2C9A','#33145F')+o+O(0,176,66,'#3D1C74','L')+O(0,172,40,C.w,'M',36)+flat(0,174,24,C.y)+flat(0,174,7,C.k,20)+flat(-12,160,6,'#fff')+P('M-56 164C-34 128 34 128 56 164C34 150-34 150-56 164Z','#6F3BBF','M'),frame('#8A55DB'))}
module.exports={club3,heart10,fusion,ace,back};
