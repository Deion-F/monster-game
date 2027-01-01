// Panes of glass in lead: the back of a stained glass card, and what the glass Joker is cut from
const {n,rng,card,star}=require('./kit');
const LEAD='#14101C';
const DEFS=`<filter id="ripple" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".018 .05" numOctaves="3" seed="6" result="t"/><feDiffuseLighting in="t" surfaceScale="7" diffuseConstant="1.15" lighting-color="#fff"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting></filter>
<filter id="lead" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation=".8" result="b"/><feSpecularLighting in="b" surfaceScale="2.4" specularConstant=".8" specularExponent="14" lighting-color="#C9CCE8" result="s"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="si"/><feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="d"/><feMerge><feMergeNode in="d"/><feMergeNode in="SourceGraphic"/><feMergeNode in="si"/></feMerge></filter>
<filter id="bloom" filterUnits="userSpaceOnUse" x="-125" y="0" width="250" height="352"><feGaussianBlur stdDeviation="9"/></filter><radialGradient id="sun" gradientUnits="userSpaceOnUse" cx="-20" cy="120" r="250"><stop offset="0" stop-color="#FFF7D6" stop-opacity=".62"/><stop offset=".45" stop-color="#FFE9B0" stop-opacity=".12"/><stop offset="1" stop-color="#0A0424" stop-opacity=".62"/></radialGradient>`;
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mix=(a,b,t)=>{a=hex(a);b=hex(b);return '#'+a.map((v,i)=>Math.max(0,Math.min(255,Math.round(v+(b[i]-v)*t))).toString(16).padStart(2,'0')).join('')};
/** Voronoi panes over a box */
function cells(x0,y0,x1,y1,size,seed){const r=rng(seed),p=[];for(let y=y0-size;y<y1+size;y+=size)for(let x=x0-size;x<x1+size;x+=size)p.push([x+size*(.5+(r()-.5)*.95),y+size*(.5+(r()-.5)*.95)]);
 return p.map(([ax,ay])=>{let c=[[ax-size*2,ay-size*2],[ax+size*2,ay-size*2],[ax+size*2,ay+size*2],[ax-size*2,ay+size*2]];for(const[bx,by]of p){if((bx===ax&&by===ay)||Math.hypot(bx-ax,by-ay)>size*3.2)continue;const mx=(ax+bx)/2,my=(ay+by)/2,dx=bx-ax,dy=by-ay,o=[],f=q=>(q[0]-mx)*dx+(q[1]-my)*dy;c.forEach((q,i)=>{const s=c[(i+1)%c.length],a=f(q),b=f(s);if(a<=0)o.push(q);if(a*b<0){const t=a/(a-b);o.push([q[0]+(s[0]-q[0])*t,q[1]+(s[1]-q[1])*t])}});c=o;if(!c.length)break}return{c,x:ax,y:ay,r:r()}}).filter(q=>q.c.length>2&&q.x>x0-size&&q.x<x1+size)}
let uid=0;
/** A shape as panes. cols: the glass it is cut from; size: pane size (0 = one pane) */
function glass(d,cols,size=0,seed=1,w=4.6,bb=[-125,0,125,352]){const id='p'+(uid++);cols=[].concat(cols);const r=rng(seed+7);
 let panes='',lines='';
 if(size){cells(...bb,size,seed).forEach(q=>{const c=cols[Math.floor(q.r*cols.length)];const pd='M'+q.c.map(a=>a.map(n).join(' ')).join('L')+'Z';panes+=`<path d="${pd}" fill="${mix(c,r()>.5?'#ffffff':'#12003a',r()*.2)}"/>`;lines+=pd});}
 else panes=`<path d="${d}" fill="${cols[0]}"/>`;
 return {s:`<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${panes}</g>`,l:(size?`<g clip-path="url(#${id})"><path d="${lines}" fill="none" stroke="${LEAD}" stroke-width="2.7" stroke-linejoin="round"/></g>`:'')+(w?`<path d="${d}" fill="none" stroke="${LEAD}" stroke-width="${w}" stroke-linejoin="round"/><path d="${d}" transform="translate(-.7 -.8)" fill="none" stroke="#9A9CC4" stroke-width="${n(w*.17)}" stroke-linejoin="round" opacity=".75"/>`:'')}}
/** Parts are laid like paint (later ones cover earlier ones), each group with its lead */
const window_=(parts,corners,rim='#14101C')=>{const art=parts.flat(9).map(p=>p.s+p.l).join('');
 const colour=parts.flat(9).map(p=>p.s).join('');
 return card(DEFS,`<rect x="-125" width="250" height="352" fill="#111"/><g>${parts.flat(9).map(p=>p.s+p.l).join('')}</g>`
 +`<g style="mix-blend-mode:multiply" opacity=".55"><rect x="-125" width="250" height="352" filter="url(#ripple)"/></g><rect x="-125" width="250" height="352" fill="url(#sun)" style="mix-blend-mode:soft-light"/><g style="mix-blend-mode:screen" opacity=".28" filter="url(#bloom)">${colour}</g>`+corners
 +`<g><rect x="-121" y="4" width="242" height="344" rx="15" fill="none" stroke="${LEAD}" stroke-width="9"/><rect x="-114.5" y="10.5" width="229" height="331" rx="10" fill="none" stroke="${rim}" stroke-width="2.6"/></g>`)};
const g=(d,c,s,seed,w)=>glass(d,c,s,seed,w);
const eyeP=(x,y,w,h,iris)=>[g(`M${x-w} ${y}L${x-w*.3} ${y-h}L${x+w*.5} ${y-h*.9}L${x+w} ${y}L${x+w*.3} ${y+h}L${x-w*.5} ${y+h*.9}Z`,'#FFFBE8'),g(`M${x} ${y-h*.85}L${x+h*.72} ${y}L${x} ${y+h*.85}L${x-h*.72} ${y}Z`,iris,0,1,3),g(`M${x} ${y-h*.6}L${x+h*.2} ${y}L${x} ${y+h*.6}L${x-h*.2} ${y}Z`,LEAD,0,1,0)];
const spot=(x,y,r,c)=>g(star(x,y,r,r,4,.39),c,0,1,3.6);
const rays=(cx,cy,k,cols,seed=1)=>[...Array(k)].map((_,i)=>{const a=i/k*Math.PI*2,b=(i+1)/k*Math.PI*2,R=340;return g(`M${cx} ${cy}L${n(cx+Math.cos(a)*R)} ${n(cy+Math.sin(a)*R)}L${n(cx+Math.cos(b)*R)} ${n(cy+Math.sin(b)*R)}Z`,cols[i%cols.length],0,1,3.4)});
const LEAF=['#149457','#1FB267','#0D7A52','#35C36F'],RED=['#E3203F','#F0384B','#C40F3A','#FF5B4D'],FIRE=['#FF9A1F','#FFC02E','#FF7A1E','#FFD95A'],BLUE=['#2F6BFF','#4E8BFF','#1F49D8','#62A8FF'],BONE=['#FFE9B8','#FFF4D6','#F6D58E'];
function back(){return window_([rays(0,176,20,['#4B1E8F','#6A2FB8','#37146E','#8A3FCB']),g(star(0,176,112,66,8),['#E3203F','#FF9A1F','#1FB267','#2F6BFF','#FFC02E'],34,12,6),g(star(0,176,62,62,6),'#1B1230',0,1,6),eyeP(0,176,48,30,'#FFC02E')],'','#8A5BD0')}
module.exports={back,LEAD,g,rays,spot,window_,LEAF,RED,FIRE,BLUE,BONE};
