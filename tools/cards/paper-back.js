// Loose sheets of paper: the back of a paper card, and what the paper Joker is cut from
const {n,rng,card}=require('./kit');
const sh=(id,d,bl,o)=>`<filter id="${id}" x="-25%" y="-25%" width="150%" height="160%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".55 .8" numOctaves="3" seed="2" result="t"/><feDiffuseLighting in="t" surfaceScale=".9" diffuseConstant="1.12" lighting-color="#fff" result="l"><feDistantLight azimuth="225" elevation="62"/></feDiffuseLighting>
<feBlend in="SourceGraphic" in2="l" mode="multiply" result="p"/><feComposite in="p" in2="SourceGraphic" operator="in" result="sheet"/>
<feOffset in="SourceGraphic" dx="1" dy="1.3" result="in"/><feComposite in="SourceGraphic" in2="in" operator="out" result="edge"/><feColorMatrix in="edge" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .5 0" result="hi"/>
<feGaussianBlur in="SourceGraphic" stdDeviation="${bl}" result="b"/><feOffset in="b" dx="${d*.55}" dy="${d}" result="o"/><feColorMatrix in="o" values="0 0 0 0 .07 0 0 0 0 .03 0 0 0 0 .16 0 0 0 ${o} 0" result="s"/>
<feMerge><feMergeNode in="s"/><feMergeNode in="sheet"/><feMergeNode in="hi"/></feMerge></filter>`;
const DEFS=sh('a',1.6,1.1,.5)+sh('b',4,3,.55)+sh('c',8,6,.6);
const P=(d,c,f='b')=>`<path d="${d}" fill="${c}" filter="url(#${f})"/>`;
const G=(f,s)=>`<g filter="url(#${f})">${s}</g>`;
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const E=(x,y,rx,c,f='a',ry=rx)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${f?`filter="url(#${f})"`:''}/>`;
/** A sheet with a wavy or spiky hole: the window the picture is seen through */
function hole(c,rx,ry,cy,k,amp,seed,f='c',spiky=false){const r=rng(seed);let d='';const N=k*2;const pts=[];for(let i=0;i<N;i++){const t=i/N*Math.PI*2,q=(i%2?1:1-amp)*(1+(r()-.5)*.06);const se=u=>Math.sign(u)*Math.abs(u)**.5;pts.push([se(Math.cos(t))*rx*q,cy+se(Math.sin(t))*ry*q])}
 if(spiky)d='M'+pts.map(p=>p.map(n).join(' ')).join('L')+'Z';else{d=`M${n((pts[N-1][0]+pts[0][0])/2)} ${n((pts[N-1][1]+pts[0][1])/2)}`;pts.forEach((p,i)=>{const q=pts[(i+1)%N];d+=`Q${n(p[0])} ${n(p[1])} ${n((p[0]+q[0])/2)} ${n((p[1]+q[1])/2)}`});d+='Z'}
 return `<path fill-rule="evenodd" d="M-160-20H160V372H-160Z${d}" fill="${c}" filter="url(#${f})"/>`}
function back(){const cs=['#D9304F','#FFB52B','#2FA06E','#4B78F0','#3A1552'];let o='<rect x="-125" width="250" height="352" fill="#1D0B2B"/>';
 o+=E(0,176,30,'#FFF8EA','a',26)+E(0,176,18,'#FFB52B')+path('M0 160L6 176L0 192L-6 176Z','#1D0B2B');[...cs].reverse();
 [[34,40],[52,62],[70,88],[88,116],[106,146]].forEach(([a,b],i)=>o+=hole(cs[i],a+6,b,176,9+i*2,.1,i+2,'c',i%2));
 return card(DEFS,o)}
module.exports={back,DEFS,P,G,path,E,hole};
