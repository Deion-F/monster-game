// Shared helpers for the style studies. Coordinates: x from the card's middle, y from its top; card 250 x 352.
const fs=require('fs'),path=require('path');
const GL=JSON.parse(fs.readFileSync(path.join(__dirname,'glyphs.json')));
const PIPS={
 hearts:'M0 46C-20 26-50 8-50-18C-50-40-34-50-22-50C-10-50-2-42 0-32C2-42 10-50 22-50C34-50 50-40 50-18C50 8 20 26 0 46Z',
 diamonds:'M0-54C10-32 24-16 42 0C24 16 10 32 0 54C-10 32-24 16-42 0C-24-16-10-32 0-54Z',
 clubs:'M0-50C16-50 26-38 26-25C26-19 24-14 21-10C38-14 52-2 52 13C52 28 40 38 27 38C18 38 11 34 7 28C8 38 12 46 18 50H-18C-12 46-8 38-7 28C-11 34-18 38-27 38C-40 38-52 28-52 13C-52-2-38-14-21-10C-24-14-26-19-26-25C-26-38-16-50 0-50Z',
 spades:'M0-52C18-28 50-14 50 12C50 28 38 36 27 36C18 36 11 32 7 25C8 36 12 46 18 50H-18C-12 46-8 36-7 25C-11 32-18 36-27 36C-38 36-50 28-50 12C-50-14-18-28 0-52Z'};
const n=v=>Math.round(v*100)/100;
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const both=s=>`<g transform="scale(-1 1)">${s}</g>${s}`;
const at=(x,y,k,s,r=0)=>`<g transform="translate(${n(x)} ${n(y)})${r?` rotate(${n(r)})`:''}${k===1?'':` scale(${k})`}">${s}</g>`;
/** A rank as one path, h tall, its baseline at y and its middle at x */
function rank(font,text,x,y,h,attrs){const k=h/100;let w=0,o='';for(const c of text)w+=GL[font][c][0];let px=-w/2;
 for(const c of text){o+=`<path transform="translate(${n(px)} 0)" d="${GL[font][c][1]}"/>`;px+=GL[font][c][0]}
 return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k*1000)/1000})" ${attrs}>${o}</g>`}
const pip=(s,x,y,k,attrs)=>`<path transform="translate(${n(x)} ${n(y)}) scale(${k})" d="${PIPS[s]}" ${attrs}/>`;
/** A card: defs, then the picture clipped to rounded corners. Contents use x from the middle */
const card=(defs,inner,over='',r=18)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 352" width="250" height="352"><defs><clipPath id="card"><rect x="-125" width="250" height="352" rx="${r}"/></clipPath>${defs}</defs><g transform="translate(125 0)"><g clip-path="url(#card)">${inner}</g>${over}</g></svg>`;
const star=(cx,cy,a,b,k,t0=0)=>{let d='';for(let i=0;i<k*2;i++){const t=t0+i*Math.PI/k-Math.PI/2,r=i%2?b:a;d+=(i?'L':'M')+n(cx+Math.cos(t)*r)+' '+n(cy+Math.sin(t)*r)}return d+'Z'};
module.exports={PIPS,n,rng,both,at,rank,pip,card,star};
