// The Joker in each look: every suit at once, made of whatever the look is made of.
const K=require('./clay-pen'),{PIPS,star,rng,n,at,both,card}=K,J=require('./letters');
const inside=s=>`<g clip-path="url(#card)">${s}</g>`;
const spiral=(cx,cy,from,to,R=330,tw=120)=>{const pt=(a,r)=>`${n(cx+Math.cos(a+r/tw)*r)} ${n(cy+Math.sin(a+r/tw)*r)}`,s=[...Array(18)].map((_,i)=>i/17*R);return `M${s.map(r=>pt(from,r)).join('L')}L${[...s].reverse().map(r=>pt(to,r)).join('L')}Z`};
const SU=['hearts','spades','clubs','diamonds'];

/** Clay: four lumps of leftover clay squashed into one head. Button eye, star eye, a grin of everyone's teeth */
function clay(){const {C,DEFS,P,O,F,G,flat,roll,groove,pit,frame,fang,block}=K;const R='#F0395F',B='#4B78F0',GR='#35B45E',Y='#FFC12E',V='#6B2FB8';
 const swirl=[...Array(10)].map((_,i)=>F(spiral(0,196,i*Math.PI/5,(i+1.04)*Math.PI/5),['#4A1A86','#2A0A4D','#7A1E6E','#2A0A4D','#1E3A9A','#2A0A4D','#17694A','#2A0A4D','#8A4A12','#2A0A4D'][i])).join('');
 const bell=(x,y,r=13)=>O(x,y,r,Y,'S')+groove(`M${x-r*.55} ${y+r*.25}H${x+r*.55}`,3,.6)+flat(x,y+r*.55,2.4,'#5A2E00');
 const stripe=(d,c,lines)=>P(d,c,'L')+lines;
 const face='M0 126C50 122 82 150 82 196C82 250 48 294 0 296C-48 294-82 250-82 196C-82 150-50 122 0 126Z';
 const t=[];const U=u=>-20*Math.abs(u)**2.2*1.5,D=u=>46*(1-Math.abs(u)**2.4)-22*Math.abs(u)**2;
 const kinds=[['f',13,26],['b',13,17],['f',15,34],['b',14,20,Y],['f',13,24],['b',15,22],['f',16,36],['b',12,15],['f',13,25]];
 const top=kinds.map((q,i)=>{const u=-.84+i*.21;return q[0]==='f'?fang(n(u*70),n(232+U(u)-3),q[1],q[2],-u*14,0,q[3]||C.bone):block(n(u*70),n(232+U(u)-3),q[1],q[2],-u*12,q[3]||C.bone)}).join('');
 const low=[['b',13,16],['f',13,26],['b',14,14],['f',14,28],['b',13,17],['f',12,20]].map((q,i)=>{const u=-.6+i*.24;return (q[0]==='f'?fang:block)(n(u*70),n(232+D(u)+2),q[1],q[2],180+u*16,0,'#EBC9A6')}).join('').replace(/fill="0"/g,'fill="#EBC9A6"');
 const mouth=`M${[...Array(21)].map((_,i)=>{const u=i/10-1;return `${n(u*72)} ${n(232+U(u))}`}).join('L')}L${[...Array(21)].map((_,i)=>{const u=1-i/10;return `${n(u*72)} ${n(232+D(u))}`}).join('L')}Z`;
 return card(DEFS,`<rect x="-125" width="250" height="352" fill="#2A0A4D"/>`+G('BG',swirl)+`<radialGradient id="jg" gradientUnits="userSpaceOnUse" cx="0" cy="196" r="200"><stop offset=".3" stop-color="#12042A" stop-opacity="0"/><stop offset="1" stop-color="#12042A" stop-opacity=".7"/></radialGradient><rect x="-125" width="250" height="352" fill="url(#jg)"/>`
  +[['hearts',94,44,.36,22,R],['clubs',-98,262,.34,-24,GR],['diamonds',100,262,.34,20,Y],['spades',-26,30,.3,-20,B]].map(([s,x,y,k,r,c])=>at(x,y,1,`<path transform="scale(${k})" d="${PIPS[s]}" fill="${c}" filter="url(#M)"/>`,r)).join('')
  +[0,1,2,3,4,5,6].map(i=>{const a=(-66+i*22);return at(Math.sin(a*Math.PI/180)*-64,272+Math.cos(a*Math.PI/180)*26,1,P('M-19-16C-8-20 8-20 19-16C14 14 6 32 0 42C-6 32-14 14-19-16Z',[R,Y,B,GR,R,Y,B][i],'M')+bell(0,42,8),a*.8)}).join('')
  +P('M-44 156C-62 104-92 84-112 104C-122 118-116 138-102 140C-98 168-84 192-58 204Z',R,'L')+groove('M-100 110C-86 108-74 124-68 146',5,.35)+bell(-106,146,14)
  +P('M44 156C62 104 92 84 112 104C122 118 116 138 102 140C98 168 84 192 58 204Z',GR,'L')+groove('M100 110C86 108 74 124 68 146',5,.35)+bell(106,146,14)
  +P('M-52 156C-58 100-28 62 20 46C40 56 42 78 26 88C44 104 54 130 52 156Z',B,'L')+groove('M-30 142C-32 112-14 84 12 74',5,.35)+bell(28,54,14)
  +P(face,'#FFF0DC','L')+`<clipPath id="jf"><path d="M6 110L-8 150L14 186L-6 222L10 262L-4 310H130V110Z"/></clipPath><g clip-path="url(#jf)">${P(face,V,'L')}</g>`+groove('M6 124L-8 150L14 186L-6 222L8 240',3.5,.55)
  +[['M-14 138L0 146',1],['M-4 168L10 160',1],['M-2 202L10 212',1]].map(([d])=>roll(d,C.k,4,'S')).join('')
  // a button for an eye, sewn on; a burning star for the other
  +O(-38,182,25,Y,'M')+O(-38,182,18,'#F59A12','S')+[[-44,176],[-32,176],[-44,188],[-32,188]].map(([x,y])=>flat(x,y,3.2,C.k)).join('')+roll('M-44 176L-32 188M-32 176L-44 188','#B51747',3.4,'S')
  +pit('M14 184C20 152 62 148 70 178C66 210 24 214 14 184Z','#14021E')+`<g filter="url(#glow)" opacity=".9"><path d="${star(42,182,25,10,5,.1)}" fill="#FF8A1F"/></g>`+`<path d="${star(42,182,22,9,5,.1)}" fill="#FFD21A"/>`+flat(42,183,3,C.k,7)
  +P('M-70 152C-56 136-28 138-14 152C-28 148-52 150-66 162Z',R,'S')+P('M10 156C28 138 60 128 82 138C72 150 40 150 20 168Z',GR,'S')
  +pit(mouth,'#1C0210')+P('M-26 268C-20 250 20 248 28 264C26 272 14 277 0 278C-14 277-24 274-26 268Z',C.tongue,'S')+G('S',low)+G('S',top)
  +groove('M-72 204C-80 198-82 190-80 184M72 204C80 198 82 190 80 184',4,.55)
 ,frame('#FFC12E')+`<g clip-path="url(#card)">${P('M-130-6H-82V90C-82 104-88 110-100 110H-130Z','#2C1030','M')}<g filter="url(#S)">${J(-99,13,.98,18,'stroke="#FFF6E6" stroke-width="4.4"')}</g></g>`)}

/** Paper: a mask torn out of four sheets, on a folded paper spring, with the dark showing through the tear it grins with */
function paper(){const H=require('./paper-back'),{DEFS,P,G,path,E,hole}=H;const R='#D9304F',B='#3D63DD',GR='#2FA06E',Y='#FFB52B',V='#4A1C78',INK='#1D0B2B',W='#FFF4DF';
 const tear=(x0,x1,y,amp,seed,k)=>{const r=rng(seed);return [...Array(k+1)].map((_,i)=>[n(x0+(x1-x0)*i/k),n(y(i/k)+(r()-.5)*amp)])};
 const pts=a=>a.map(p=>p.join(' ')).join('L');
 const curl=(x,y,k,c,t)=>at(x,y,k,P('M0 0C30-6 44 22 26 40C10 54-16 44-14 24C-12 10 8 8 12 20C14 28 4 32 0 26C6 26 6 20 0 20C-6 24-2 36 10 34C26 30 22 8 0 10Z',c,'b'),t);
 const conf=rng(12);let bits='';for(let i=0;i<22;i++)bits+=at(n(-112+conf()*224),n(14+conf()*200),1,path(i%3?'M-5-3H5V3H-5Z':'M0-5L5 4H-5Z',[R,B,GR,Y,W][i%5]),n(conf()*180));
 // the grin: a long tear, cheek to cheek
 const T=tear(-66,66,t=>216+34*Math.sin(t*Math.PI)-20*(1-Math.sin(t*Math.PI)),5,5,12),L=tear(66,-66,t=>216+80*Math.sin(t*Math.PI)**.8-20*(1-Math.sin(t*Math.PI)),6,8,12);
 const mouth=`M-78 186L${pts(T)}L78 184L${pts(L)}Z`;
 const tooth=(x,y,w,h,t)=>at(x,y,1,path(`M${-w/2} 0L${w*.06} ${h}L${w/2} -1Z`,W),t);
 const face='M-78 150L-40 132L0 138L42 130L78 152L84 200L70 250L36 290L0 300L-38 288L-70 248L-84 198Z';
 return card(DEFS,`<rect x="-125" width="250" height="352" fill="${Y}"/>`+[R,Y,B,GR,V].map((c,i)=>[...Array(7)].map((_,j)=>j).filter(j=>j%5===i||j%5===i-5).map(j=>P(`M0 176L${n(Math.cos(j*.898+.2)*330)} ${n(176+Math.sin(j*.898+.2)*330)}L${n(Math.cos(j*.898+.75)*330)} ${n(176+Math.sin(j*.898+.75)*330)}Z`,c,'a')).join('')).join('')+G('a',bits)
  // the folded spring it jumps up on
  +[0,1,2,3].map(i=>P(`M${i%2?-50:-42} ${344-i*16}L${i%2?42:50} ${334-i*16}L${i%2?50:42} ${322-i*16}L${i%2?-42:-50} ${332-i*16}Z`,[B,Y,GR,R][i],'b')).join('')
  +[-3,-2,-1,0,1,2,3].map(i=>at(i*23,282-Math.abs(i)*9,1,P('M-17-18H17L0 36Z',[R,Y,B,W,GR,Y,R][i+3],'b')+E(0,36,6,Y),-i*16)).join('')
  // the cap: three cut points, each with its strips
  +P('M-36 156C-58 104-92 86-116 108C-122 126-112 142-98 140C-94 170-80 192-62 200Z',R,'c')+P('M-100 106L-88 102L-84 142L-94 140ZM-76 108L-66 118L-64 178L-76 168Z','#F4778A','a')+E(-108,146,12,Y,'b')
  +P('M36 156C58 104 92 86 116 108C122 126 112 142 98 140C94 170 80 192 62 200Z',GR,'c')+P('M100 106L88 102L84 142L94 140ZM76 108L66 118L64 178L76 168Z','#7CC76B','a')+E(108,146,12,Y,'b')
  +P('M-54 158C-58 104-30 62 24 40C44 54 40 76 26 84C46 104 54 132 54 158Z',B,'c')+P('M-30 102L-16 84L2 150H-20ZM8 66L20 58L36 150H22Z','#8FB0FF','a')+E(30,46,12,Y,'b')
  +P(face,W,'c')+`<clipPath id="pf"><path d="M4 120L16 150L-4 176L14 204L2 232L16 262L4 310H130V120Z"/></clipPath><g filter="url(#b)"><g clip-path="url(#pf)">${path(face,V)}</g></g>`+path('M4 136L16 150L-4 176L14 204L6 222L1 222L9 204L-10 176L10 150L1 137Z','#FFFDF6')
  // one eye is rings cut smaller and smaller, the other a hole shaped like a star
  +E(-38,178,27,R,'a')+E(-38,178,20,W,'a')+E(-38,178,14,B,'a')+E(-38,178,8,Y,'a')+E(-38,178,3.4,INK,'')
  +P(star(44,178,30,13,5,.12),Y,'a')+path(star(44,178,22,9,5,.12),INK)+E(44,179,4.4,R,'')
  +P('M-76 146L-42 128L-10 148L-16 156L-42 142L-70 158Z',INK,'a')+P('M14 156L50 122L86 140L82 150L52 138L22 164Z',INK,'a')
  +P(mouth,'#FFFDF6','a').replace('<path','<path stroke="#FFFDF6" stroke-width="7" stroke-linejoin="round"')+path(mouth,INK)
  +`<clipPath id="pm"><path d="${mouth}"/></clipPath>`+G('a','<g clip-path="url(#pm)">'+[[-58,203,15,20,8],[-43,214,15,30,6],[-27,225,17,25,2],[-9,230,17,38,1],[9,232,16,24,0],[26,227,18,40,-4],[43,216,15,26,-6],[58,204,15,20,-8]].map(a=>tooth(...a)).join('')+[[-45,18,18,160],[-29,19,28,168],[-10,19,24,177],[9,20,33,181],[28,18,26,190],[45,17,18,200]].map(([x,w,h,t])=>{const q=Math.sin((66-x)/132*Math.PI);return tooth(x,n(216+80*q**.8-20*(1-q)+1),w,h,t)}).join('')+'</g>')
  +P('M-140 352L-120 322L-98 338L-74 318L-52 340L-30 326L-4 344L22 326L48 342L70 320L96 338L120 320L140 352V372H-140Z',V,'c')+hole(V,118,169,176,15,.07,11,'c',true)
 ,at(-98,0,1,P('M-17-10H17V116L0 104L-17 116Z',INK,'b')+G('a',J(0,8,.95,18,'stroke="#FFF4DF" stroke-width="4"'))))}

/** Glass: a window that has been broken and leaded back together by something with a sense of humour */
function glass(){const X=require('./glass').H,{g,two,rays,spot,window_,RED,LEAF,BLUE,FIRE,BONE,LEAD}=X;const VI=['#6A2FB8','#8A3FCB','#4B1E8F','#A04BE0'];
 const sw=[...Array(16)].map((_,i)=>g(spiral(0,200,i*Math.PI/8,(i+1)*Math.PI/8,340,210),['#E3203F','#3A1470','#FFB02E','#4B1E8F','#1FB267','#3A1470','#2F6BFF','#4B1E8F'][i%8],0,1,3.4));
 const tri=(a,b,y0,y1,c='#FFFBE8')=>g(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}L${y0} ${y1}Z`,c,0,1,2.8);
 const up=[[-72,196],[-52,214],[-32,226],[-10,232],[12,232],[34,226],[54,213],[74,192]],dn=[[-62,232],[-42,256],[-20,270],[2,275],[24,270],[44,255],[64,230]];
 const mouth=`M${up.map(p=>p.join(' ')).join('L')}L${[...dn].reverse().map(p=>p.join(' ')).join('L')}Z`;
 const tU=up.slice(0,-1).map((p,i)=>{const q=up[i+1],L=[18,28,24,36,26,34,20][i];return tri(p,q,(p[0]+q[0])/2+(i<3?2:-2),(p[1]+q[1])/2+L,i===3?'#FFC02E':'#FFFBE8')});
 const tD=dn.slice(0,-1).map((p,i)=>{const q=dn[i+1],L=[12,16,15,15,18,12][i];return tri(p,q,(p[0]+q[0])/2,(p[1]+q[1])/2-L,'#FFE9B8')});
 const col=[-3,-2,-1,0,1,2,3].map(i=>{const x=i*25,y=278-Math.abs(i)*9,t=-i*14*Math.PI/180,q=(a,b)=>`${n(x+a*Math.cos(t)-b*Math.sin(t))} ${n(y+a*Math.sin(t)+b*Math.cos(t))}`;return [g(`M${q(-17,-14)}L${q(17,-14)}L${q(0,46)}Z`,[RED,FIRE,BLUE,VI,LEAF,FIRE,RED][i+3],22,i+9,4.4),g(star(+q(0,50).split(' ')[0],+q(0,50).split(' ')[1],7,7,4,.39),'#FFD95A',0,1,3)]});
 const L='M0 128L-44 130L-78 156L-86 200L-70 250L-36 288L0 298L10 262L-8 232L12 200L-8 168Z',Rr='M0 128L44 130L78 156L86 200L70 250L36 288L0 298L10 262L-8 232L12 200L-8 168Z';
 const corner=`<g><path d="M-125 0H-78V92L-90 106H-125Z" fill="#1B1230"/><path d="M-78 0V92L-90 106H-125" fill="none" stroke="${LEAD}" stroke-width="5"/>${J(-98,17,.92,17.2,'stroke="#FFF3D0" stroke-width="3.6"')}</g>`;
 return window_([sw,col,
  g('M-30 150L-56 106L-92 92L-114 108L-116 130L-98 142L-88 176L-58 200Z',RED,28,3,5.4),g('M30 150L56 106L92 92L114 108L116 130L98 142L88 176L58 200Z',LEAF,28,5,5.4),
  g('M-54 152L-50 108L-24 68L22 44L42 58L40 78L26 88L46 112L54 152Z',BLUE,30,7,5.4),spot(-108,148,13,'#FFD95A'),spot(108,148,13,'#FFD95A'),spot(34,52,13,'#FFD95A'),
  g(L,BONE,34,4,6),g(Rr,VI,30,8,6),
  // an eye of rings, and an eye that is a star
  g(star(-40,182,29,29,6),'#E3203F',0,1,4),g(star(-40,182,20,20,6),'#FFFBE8',0,1,3.4),g(star(-40,182,12,12,5),'#2F6BFF',0,1,3),g(star(-40,182,4.5,4.5,4),LEAD,0,1,0),
  g(star(42,180,32,13,4),'#FFC02E',0,1,4),g('M42 164L48 180L42 196L36 180Z',LEAD,0,1,0),
  g('M-80 156L-44 134L-12 156L-20 162L-46 148L-74 168Z','#2A0E4E',0,1,3),g('M12 160L46 132L84 146L80 156L48 146L20 170Z','#2A0E4E',0,1,3),
  g(mouth,'#3A0630',0,1,5.4),tD,tU],corner,'#FFC02E')}
module.exports={clay,paper,glass};
