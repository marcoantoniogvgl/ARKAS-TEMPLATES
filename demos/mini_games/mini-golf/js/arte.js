/* ===== arte: utilidades, temas y fondos ===== */
const cv=document.getElementById('c');let g=cv.getContext('2d');
const W=336,H=252,T=24,OX=12,OY=12,TINTA='#1b1030';
let cx=g,reloj=0,mundo=0,camX=0,camY=0;
const r=(x,y,w,h,c)=>{cx.fillStyle=c;cx.fillRect(Math.round(x),Math.round(y),w,h)};
function disco(x,y,rad,c){x=Math.round(x);y=Math.round(y);cx.fillStyle=c;
  for(let j=-rad;j<rad;j++){const w=Math.round(Math.sqrt(rad*rad-(j+.5)**2));cx.fillRect(x-w,y+j,w*2,1)}}
const azar=n=>{const s=Math.sin(n*127.1)*43758.5;return s-Math.floor(s)};
const TEMAS=[
 {a:'#8bdc4c',b:'#79cc42',d:'#52a32f',l:'#c4f57e',t1:'#b86f42',t2:'#8a4b32',t3:'#5c2f27',muro:['#c9c3e4','#ece8fb','#8279a8']},
 {a:'#f7e3a1',b:'#efd68e',d:'#c9a95c',l:'#fff6cf',t1:'#d6a86b',t2:'#b0804c',t3:'#7a5232',muro:['#ffb59a','#ffd9c9','#c76a5a']},
 {a:'#eaf6ff',b:'#d6ebfb',d:'#9cc4e6',l:'#ffffff',t1:'#6fa8d8',t2:'#47729f',t3:'#2c4a73',muro:['#9fe0f5','#e2fbff','#4a93c0']},
 {a:'#f0c46a',b:'#e7b65a',d:'#bf8a3a',l:'#ffe19a',t1:'#c9703c',t2:'#a04e30',t3:'#6d2f28',muro:['#e0955a','#f7bd80','#9c5535']},
 {a:'#5fbf4f',b:'#4fae44',d:'#2f7a34',l:'#9cf07a',t1:'#7a5a3a',t2:'#5a3f2a',t3:'#3a281c',muro:['#8a7a5a','#b8a67a','#5a4a34']},
 {a:'#5a4650',b:'#4d3b45',d:'#2e222a',l:'#8a6f7a',t1:'#7a3a2a',t2:'#4d2220',t3:'#2a1216',muro:['#3a3040','#6a5a78','#1e1626']},
 {a:'#a9b4c2',b:'#98a4b4',d:'#6c788c',l:'#d3dce8',t1:'#59607a',t2:'#3d4258',t3:'#272a3c',muro:['#d8704f','#f29a72','#8d3f37']},
 {a:'#9a7be0',b:'#8a6bd1',d:'#6548a8',l:'#c3a8ff',t1:'#4b347f',t2:'#35245c',t3:'#211540',muro:['#5fd0c0','#b5fff0','#2c7f83']},
 {a:'#ffffff',b:'#eaf4ff',d:'#b9d3f0',l:'#ffffff',t1:'#a8c8ec',t2:'#7fa6d8',t3:'#5a7fb8',muro:['#ffd24a','#fff0a0','#c98a1a']}
];
/* ---- fondos: capas con profundidad (estático en capaFondo) + animación en fondo() ---- */
const capaFondo=document.createElement('canvas');capaFondo.width=W;capaFondo.height=H;
const BAY=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
const hexRgb2=h=>[1,3,5].map(k=>parseInt(h.substr(k,2),16));
function cielo(stops,y0=0,y1=H){const S=stops.map(([p,c])=>[p,hexRgb2(c)]);
  for(let y=y0;y<y1;y++){const t=(y-y0)/(y1-y0);let k=0;while(k<S.length-2&&t>S[k+1][0])k++;
    const [p0,c0]=S[k],[p1,c1]=S[k+1],u=Math.max(0,Math.min(1,(t-p0)/(p1-p0)));let run=0,cur=null;
    for(let x=0;x<=W;x++){const c=x<W?(u>BAY[y&3][x&3]/16?c1:c0):null;
      if(c!==cur){if(cur){cx.fillStyle=`rgb(${cur})`;cx.fillRect(x-run,y,run,1)}cur=c;run=0}run++}}}
const rn=(x,s)=>Math.sin(x*.013+s)*.5+Math.sin(x*.031+s*2.3)*.3+Math.sin(x*.07+s*4.1)*.2;
function sil(base,amp,s,col,rim,sombra,paso=1){for(let x=0;x<W;x+=paso){const y=Math.round(base+rn(x,s)*amp);r(x,y,paso,H-y,col);if(rim)r(x,y,paso,2,rim);
  if(sombra)for(let k=0;k<14;k++)if(BAY[(y+k)&3][x&3]/16>k/14)r(x,y+2+k,paso,1,sombra)}}
const rnAlt=(x,base,amp,s)=>Math.round(base+rn(x,s)*amp);
function nubeB(x,y,s,c1,c2,c3){[[0,0,9],[11,-5,11],[24,-1,10],[13,3,11],[-7,4,6],[33,4,6]].forEach(([bx,by,br])=>{disco(x+bx*s,y+by*s+3*s,br*s,c3)});
  [[0,0,9],[11,-5,11],[24,-1,10],[13,3,11],[-7,4,6],[33,4,6]].forEach(([bx,by,br])=>{disco(x+bx*s,y+by*s,br*s,c2)});
  [[0,-2,6],[11,-8,7],[24,-4,6]].forEach(([bx,by,br])=>{disco(x+bx*s,y+by*s,br*s,c1)})}
function arbol(x,y,h,c1,c2,c3,tr){r(x-1,y-h*.4,3,h*.5,tr);const R2=Math.round(h*.38);disco(x+1,y-h*.6,R2,c3);disco(x,y-h*.64,R2,c2);disco(x-R2*.3,y-h*.72,Math.round(R2*.5),c1)}
function pino(x,y,h,c1,c2,nieve){r(x-1,y-4,3,6,'#3a281c');for(let k=0;k<h;k+=3){const w=Math.round((h-k)*.38)+1;r(x-w,y-h+k,w*2,3,c2);r(x-w,y-h+k,w,3,c1);if(nieve)r(x-w+1,y-h+k,w*2-2,1,nieve)}}
function palmera(x,y,h,c1,c2,tr){for(let k=0;k<h;k+=2)r(x+Math.round(Math.sin(k*.07)*5),y-k,3,2,k%4?tr:'#5a3a1e');
  const px=x+Math.round(Math.sin(h*.07)*5);for(let a=0;a<7;a++){const an=a*.9+.1;for(let k=2;k<18;k+=2){const ax=px+Math.cos(an)*k,ay=y-h+Math.sin(an)*k*.45+k*k*.014;r(ax,ay,3,3,k%4?c1:c2)}}disco(px,y-h+2,2,'#8a5a22')}
function cactus(x,y,h,c,l){r(x,y-h,5,h,c);r(x+1,y-h,1,h,l);r(x-5,y-h*.6,5,3,c);r(x-5,y-h*.6-6,3,8,c);r(x+5,y-h*.4,5,3,c);r(x+8,y-h*.4-7,3,9,c)}
function nieblaFondo(){
  cx=capaFondo.getContext('2d');cx.clearRect(0,0,W,H);
  if(mundo===0){
    cielo([[0,'#3a86e6'],[.35,'#5aa8f2'],[.62,'#9ad4f8'],[1,'#e7f7ee']]);
    [[276,44,40,'rgba(255,240,150,.10)'],[276,44,30,'rgba(255,240,150,.16)'],[276,44,23,'rgba(255,240,150,.3)']].forEach(([a,b,rd,c])=>disco(a,b,rd,c));disco(276,44,17,'#ffe566');disco(276,44,14,'#fff3a8');disco(271,39,5,'#fffbe0');
    sil(138,16,1,'#8aa8dc','#b4ccf0','#7792c8');sil(160,14,3,'#78c094','#a8e2b4','#5ea878');
    // molino
    r(54,126,12,34,'#e8e0d0');r(54,126,5,34,'#fff4e0');r(58,126,8,34,'#c8bca8');r(52,122,16,6,'#b83a3a');r(55,118,10,5,'#d85a4a');r(58,146,5,14,'#7a4a2a');
    sil(176,10,5,'#4fb26e','#8de0a0','#3f9a5c');
    for(let i=0;i<9;i++)arbol(20+i*38+azar(i)*14,200+azar(i+3)*10,26+azar(i+7)*10,'#5ccf7a','#2f9a52','#1f7a42','#6b3b25');
    sil(214,8,7,'#3f9a52','#7bd45a','#2f7a3a');
    for(let x=0;x<W;x+=3){const y=232+rnAlt(x,0,3,9);r(x,y,2,H-y,'#2a7a38');r(x,y-2+(x%2)*2,1,3,'#5ccf7a')}
    for(let i=0;i<80;i++){r(azar(i)*W,216+azar(i+5)*34,2,2,['#fff','#ffd24a','#ff8fb8','#a8d8ff'][i%4])}}
  if(mundo===1){
    cielo([[0,'#4ab0ee'],[.25,'#86d4f6'],[.46,'#d8f2f8'],[.5,'#ffe9b0']],0,126);
    [[210,100,34,'rgba(255,230,140,.12)'],[210,100,25,'rgba(255,230,140,.2)']].forEach(([a,b,rd,c])=>disco(a,b,rd,c));disco(210,100,19,'#ffe066');disco(210,100,15,'#fff2a8');
    cielo([[0,'#58d8e4'],[.35,'#2ab4d4'],[.7,'#1a8cc0'],[1,'#126aa6']],126,H);
    for(let y=128;y<H;y+=2){const w=Math.max(4,56-(y-128)*.5);if(Math.abs(y%8)<2)r(210-w/2,y,w,1,'rgba(255,240,170,.55)')}
    r(0,124,W,3,'#d8fbff');sil(130,3,2,'#2f8f8a',null,null);
    palmera(300,134,18,'#2f8f4a','#1f6f3a','#6a4a2a');sil(121,5,9,'#3f9a7a','#70c8a0',null,2);
    for(let x=0;x<W;x+=2){const y=232+rnAlt(x,0,4,3);r(x,y,2,H-y,'#f0d890');r(x,y,2,2,'#fff2c0')}
    palmera(26,236,66,'#3fb25a','#2a8f48','#8a5a32');palmera(318,242,80,'#3fb25a','#2a8f48','#8a5a32');
    for(let i=0;i<14;i++){const x=azar(i)*W,y=238+azar(i+3)*12;disco(x,y,2,'#ffd9e8');r(x,y,2,1,'#ff9ec0')}}
  if(mundo===2){
    cielo([[0,'#070b2e'],[.3,'#101e56'],[.6,'#27478c'],[.85,'#5a8fc2'],[1,'#a8cce4']]);
    for(let i=0;i<90;i++){const y=azar(i+50)*140;r(azar(i)*W,y,1,1,i%7?'#dfe8ff':'#fff');if(i%11===0){r(azar(i)*W-1,y,3,1,'#fff');}}
    disco(54,42,18,'rgba(220,240,255,.15)');disco(54,42,14,'#eef6ff');disco(60,37,12,'#101e56');
    sil(112,24,4,'#4a6aa8','#e8f4ff','#3a5290');sil(138,20,6,'#38548f','#d0e8ff','#2c4378');sil(166,14,8,'#26406f','#b8d8ff','#1c3260');
    for(let i=0;i<12;i++)pino(10+i*29+azar(i)*8,206+azar(i+3)*8,22+azar(i+8)*12,'#2f6a98','#1f4a78','#e8f6ff');
    sil(222,6,2,'#d8ecff','#fff','#b8d4f0');
    for(let i=0;i<7;i++){const x=azar(i+20)*W,y=214+azar(i+25)*30,h=8+azar(i+30)*14;for(let k=0;k<h;k++)r(x-(h-k)/4,y-k,Math.max(1,(h-k)/2),1,k%3?'#bfeaff':'#fff')}}
  if(mundo===3){
    cielo([[0,'#34205c'],[.22,'#6a3478'],[.4,'#b04a70'],[.58,'#e8704c'],[.76,'#fbac4c'],[1,'#fde08a']]);
    [[168,140,70,'rgba(255,220,120,.10)'],[168,140,56,'rgba(255,220,120,.16)'],[168,140,46,'rgba(255,230,140,.3)']].forEach(([a,b,rd,c])=>disco(a,b,rd,c));disco(168,140,38,'#ffd24a');disco(168,140,32,'#fff0a0');
    for(let i=0;i<12;i++)r(60+i*18,116+i%3*4,16,2,'rgba(120,50,100,.35)');
    r(20,150,46,40,'#9a4a58');r(60,150,30,40,'#7a3a4c');r(24,146,38,6,'#b4607a');
    [[84,190,40],[248,188,52]].forEach(([x,y,a])=>{for(let i=0;i<a;i+=1){r(x-i,y-a+i,i,1,'#e8a05a');r(x,y-a+i,i,1,'#a85a48');if(i%4===0){r(x-i,y-a+i,i*2,1,'#fbd080')}}});
    sil(196,10,3,'#c0624a','#f2a060','#a4503f');sil(214,12,5,'#a24444','#dc7850','#8a3a3a');sil(238,10,9,'#7a3040','#b85a50','#5a2434');
    [28,300,214].forEach((x,i)=>cactus(x,236,26+i*6,'#2a1a38','#4a2a54'));
    for(let i=0;i<30;i++)r(azar(i)*W,240+azar(i+3)*10,2,1,'#5a2a40')}
  if(mundo===4){
    cielo([[0,'#0a2a22'],[.3,'#10432f'],[.65,'#1a6a45'],[1,'#3c9a58']]);
    for(let i=0;i<5;i++){const x=40+i*70+azar(i)*20;for(let y=0;y<H;y++){const o=(y*.18)|0;if(BAY[y&3][(x+y)&3]<9)r(x-y*.18,y,22,1,'rgba(220,255,160,.07)')}}
    for(let k=0;k<7;k++){const x=k*54-10+azar(k)*14;r(x,0,16,H,'#07201a');r(x+3,0,5,H,'#0e3a2c');r(x+12,0,3,H,'#051812');for(let y=14;y<H;y+=30)r(x+16,y,8,4,'#07201a');r(x-8,H-26,34,26,'#07201a')}
    for(let x=0;x<W;x+=4){const y=14+Math.round(Math.sin(x*.07)*6+Math.sin(x*.19)*4);disco(x,y,10,'#0e4a30');disco(x+2,y-3,6,'#1d7a48')}
    for(let k=0;k<12;k++){const x=azar(k+30)*W,l=26+azar(k+40)*70;for(let y=14;y<l;y+=2)r(x+Math.sin(y*.1+k)*2,y,2,2,'#2a8f4a');disco(x,l,3,'#7ae088')}
    r(268,60,16,170,'#9ae8ff');for(let y=60;y<230;y+=3)r(268+(y%6?1:0),y,3,2,'#e8fbff');r(262,226,28,10,'rgba(255,255,255,.6)');
    for(let x=0;x<W;x+=3){const y=228+rnAlt(x,0,6,5);r(x,y,3,H-y,'#0d3a26');r(x,y,3,2,'#2a8f4a')}
    for(let k=0;k<10;k++){const x=azar(k+60)*W,y=224+azar(k+70)*20;for(let a=0;a<7;a++){const an=a*.9-.4;for(let q=2;q<18;q+=2)r(x+Math.cos(an)*q*1.2,y-Math.abs(Math.sin(an))*q*.5+q*q*.02,3,2,q%4?'#2f9a52':'#5ccf7a')}}}
  if(mundo===5){
    cielo([[0,'#0e0610'],[.28,'#2a0c1a'],[.5,'#5a1822'],[.72,'#a8381a'],[.9,'#f07a1c'],[1,'#ffc040']]);
    for(let i=0;i<30;i++)r(azar(i)*W,azar(i+9)*100,1,1,'#ffb88a');
    for(let k=0;k<9;k++){const x=80+k*22+azar(k)*10,y=60-k*2;disco(x,y+40,18+k*1.5,`rgba(70,40,48,${.22})`);}
    const vx=170;for(let i=0;i<110;i++){r(vx-i,100+i,i*2,1,i<12?'#5a2a30':i%9<2?'#3a1a20':'#2a1218')}r(vx-14,100,28,5,'#ff7a1a');r(vx-8,98,16,3,'#ffd24a');
    for(const dx of [-6,10,-1]){for(let y=105;y<210;y+=1)r(vx+dx+Math.sin(y*.12+dx)*7*(y-100)/110,y,3,1,'#ff6a1a')}
    sil(168,16,2,'#2a1218','#5a2a30',null);sil(188,12,6,'#1c0c12','#3a1a20','#2a1218');
    cielo([[0,'#ff9a2a'],[.5,'#e0561a'],[1,'#a82810']],222,H);r(0,221,W,2,'#ffe080');
    for(let x=0;x<W;x+=6)r(x,218-azar(x)*6,6,6,'#140a10')}
  if(mundo===6){
    cielo([[0,'#0e1a2c'],[.3,'#1a3a4e'],[.6,'#2f6066'],[.85,'#689078'],[1,'#a8ac80']]);
    for(let x=0,i=0;x<W;i++){const an=14+Math.floor(azar(i)*24),y=108+Math.floor(azar(i+7)*44);r(x,y,an,H-y,'#2a4658');r(x,y,an,2,'#4a6e80');if(i%4===0){r(x+4,y-26,6,26,'#2a4658');r(x+3,y-28,8,3,'#3a5a6c')}
      for(let a=x+3;a<x+an-3;a+=6)for(let b=y+6;b<H;b+=9)if(azar(a*b)>.75)r(a,b,2,3,'#ffd76a');x+=an+1}
    for(let x=0,i=0;x<W;i++){const an=20+Math.floor(azar(i+40)*30),y=150+Math.floor(azar(i+47)*40);r(x,y,an,H-y,'#14283a');r(x,y,an,2,'#243e52');for(let a=x+4;a<x+an-4;a+=7)for(let b=y+6;b<H;b+=10)if(azar(a*b+9)>.82)r(a,b,2,3,'#ffb84a');x+=an+2}
    for(let x=0;x<W;x+=1){r(x,226,1,3,'#3a2a22')}r(0,229,W,H,'#1a1620');for(let x=0;x<W;x+=12)r(x,229,2,H,'#2a2630');r(0,236,W,2,'#4a4048')}
  if(mundo===7){
    cielo([[0,'#05030f'],[.4,'#0e0828'],[.75,'#1c1048'],[1,'#2e1860']]);
    for(let i=0;i<500;i++){const x=azar(i)*W,y=azar(i+300)*H;if(BAY[(y|0)&3][(x|0)&3]<6&&Math.sin(x*.02+y*.03)>.1)r(x,y,1,1,['#4a2a8a','#2a5a8a','#8a2a6a'][i%3])}
    for(let i=0;i<150;i++)r(azar(i+9)*W,azar(i+400)*H,1,1,['#fff','#9ad8ff','#ffd9f0'][i%3]);
    disco(262,70,30,'#e0805c');disco(262,70,28,'#ff9d6c');for(let k=0;k<7;k++){r(236,50+k*6,52,2,k%2?'#e0705c':'#ffbd86')}
    disco(250,58,12,'rgba(255,255,255,.18)');r(222,70,80,3,'#ffe6a8');r(216,72,92,2,'#fff4d0');r(226,76,72,2,'#c89868');
    disco(48,196,16,'#5fd0c0');disco(43,191,7,'#b5fff0');disco(54,202,6,'#2c9a8a');
    for(let i=0;i<40;i++){const t=i/40,x=20+t*300,y=230-t*110+azar(i)*14;disco(x,y,1+azar(i+4)*2,'#6a5a7a')}}
  if(mundo===8){
    cielo([[0,'#4aa8ff'],[.4,'#8fd0ff'],[.75,'#d6f0ff'],[1,'#fff6d8']]);
    [[60,50,34,'rgba(255,255,255,.12)'],[60,50,26,'rgba(255,255,255,.2)']].forEach(([a,b,rd,c])=>disco(a,b,rd,c));disco(60,50,18,'#fff6a8');disco(60,50,14,'#ffe14d');disco(56,46,4,'#fffbe0');
    for(let i=0;i<5;i++){const x=40+i*70+azar(i)*20,y=120+azar(i+3)*70;r(x-14,y,28,5,'#f2f9ff');r(x-12,y+5,24,4,'#bcd8f2');r(x-8,y+9,16,3,'#9cc0e6');r(x-3,y+12,6,4,'#7fa6d8');r(x-10,y-5,5,5,'#7ad07a');r(x-4,y-8,7,8,'#5cc06a')}
    for(let i=0;i<4;i++)nubeB(20+i*88,150+i*22,1.1,'#fff','#f6fbff','#cfe4f7');
    for(let x=0;x<W;x+=1){const y=214+Math.sin(x*.05)*6+Math.sin(x*.13)*3;r(x,y,1,H-y,'#ffffff');r(x,y,1,2,'#e8f4ff')}
    for(let x=0;x<W;x+=1){const y=232+Math.sin(x*.07+2)*5;r(x,y,1,H-y,'#eaf4ff')}}
  cx=g;
}
const WX=()=>(NIV&&NIV.v?NIV.v[0]:0);
function fondo(){
  g.drawImage(capaFondo,0,0);
  const wv=1+Math.abs(WX())*1.2,mod=(a,b)=>((a%b)+b)%b;
  if(mundo===0){for(let i=0;i<5;i++)nubeB(mod(i*83+reloj*(4+i%3*3)*wv*(WX()<0?-1:1),W+80)-50,22+(i*47)%90,.7+(i%3)*.15,'#fff','#eaf5ff','#c4def5');
    const bx=60,by=124;for(let k=0;k<4;k++){const a=reloj*(1.4+Math.abs(WX())*.8)+k*Math.PI/2;for(let q=2;q<26;q+=2)r(bx+Math.cos(a)*q,by+Math.sin(a)*q,2,2,q%6?'#f4ece0':'#c8bca8')}disco(bx,by,2,TINTA);
    for(let i=0;i<4;i++){const x=mod(i*130+reloj*(16+i*4)*wv,W+30)-15,y=60+i*30+Math.sin(reloj*2+i)*10,a=Math.floor(reloj*9+i)%2;r(x-3,y-a,3,1,TINTA);r(x,y,1,2,TINTA);r(x+1,y-a,3,1,TINTA)}}
  if(mundo===1){for(let i=0;i<4;i++)nubeB(mod(i*97+reloj*(5+i*2)*wv,W+80)-50,16+(i*43)%70,.6+(i%2)*.2,'#fff','#fdf6e8','#f0d8b8');
    for(let y=130;y<H-18;y+=5){const k=(y-128)/110;for(let x=0;x<W;x+=18+Math.round(k*10)){const o=Math.round(Math.sin(reloj*1.6+x*.1+y*.3)*3*(1+k));r(x+o+(y%10?7:0),y,5+Math.round(k*5),1,'rgba(255,255,255,.55)')}}
    for(let k=0;k<5;k++){const t=(reloj*.5+k*.2)%1,y=128+t*100,w=30+t*120;if(y<232)r(W/2-w/2+Math.sin(k*3)*60,y,w,1,'rgba(255,255,255,'+(.5*(1-t))+')')}
    for(let i=0;i<3;i++){const x=mod(i*140+reloj*20*wv,W+30)-15,y=40+i*16+Math.sin(reloj*3+i)*6,a=Math.floor(reloj*6+i)%2;r(x-3,y+a,3,1,'#fff');r(x,y,1,1,'#fff');r(x+1,y+a,3,1,'#fff')}
    const bx=mod(reloj*10,W+60)-30;r(bx,116,16,3,'#7a4a2a');r(bx+7,98,1,18,'#7a4a2a');for(let k=0;k<13;k++)r(bx+8,100+k,Math.max(1,9-Math.floor(k*.6)),1,'#fff');
    for(let i=0;i<10;i++)if(Math.sin(reloj*4+i*2)>.5)r(190+azar(i)*40,130+azar(i+9)*40,2,1,'#fff6c0')}
  if(mundo===2){for(let x=0;x<W;x+=3){const y=36+Math.sin(x*.025+reloj*.45)*20+Math.sin(x*.07-reloj*.8)*7;
      for(let k=0;k<30;k++){const a=(1-k/30)*(.28);g.fillStyle=`rgba(80,255,190,${a})`;g.fillRect(x,y+k,3,1)}
      for(let k=0;k<16;k++){g.fillStyle=`rgba(180,120,255,${.2*(1-k/16)})`;g.fillRect(x,y-k,3,1)}}
    const wd=WX();for(let i=0;i<70;i++){const s=1+i%2;r(mod(azar(i)*W+Math.sin(reloj+i)*8+reloj*(8+i%5*3)*(wd||.3)*3,W),mod(azar(i+70)*H+reloj*(14+i%5*6),H),s,s,'#fff')}}
  if(mundo===3){for(let i=0;i<3;i++){const x=mod(i*130+reloj*9*wv,W+40)-20,y=36+i*16+Math.sin(reloj+i)*6,a=Math.sin(reloj*4+i)>0?2:0;r(x-6,y-a,5,1,TINTA);r(x-1,y,3,2,TINTA);r(x+2,y-a,5,1,TINTA)}
    for(let y=150;y<200;y+=4){const o=Math.round(Math.sin(reloj*3+y*.4)*2);r(100+o,y,140,1,'rgba(255,235,180,.12)')}
    for(let i=0;i<40;i++)r(mod(azar(i)*W+reloj*(50+i%4*20)*wv,W),200+azar(i+5)*44,3,1,'#ffe19a99');
    const tx0=mod(reloj*22,W+30)-15,ty=238+Math.abs(Math.sin(reloj*6))*-4;disco(tx0,ty,4,'#7a5a3a');r(tx0-3,ty,7,1,'#a8845a')}
  if(mundo===4){const pu=.5+.5*Math.sin(reloj*.8);for(let i=0;i<3;i++)for(let y=0;y<H;y+=2){if(BAY[y&3][(y>>1)&3]<7)r(60+i*90+y*.25,y,14+i*4,2,`rgba(230,255,170,${.05+.04*pu})`)}
    for(let i=0;i<24;i++){const x=azar(i)*W+Math.sin(reloj*.8+i)*14,y=azar(i+20)*H+Math.cos(reloj*.6+i*2)*10;if(Math.sin(reloj*3+i*5)>-.2){r(x,y,2,2,'#f6ff8a');r(x-1,y,4,1,'#f6ff8a55');r(x,y-1,1,4,'#f6ff8a55')}}
    for(let k=0;k<3;k++){const y=70+k*55;for(let x=0;x<W;x+=6)r(x,y+Math.sin(x*.05+reloj*.7+k)*5,6,8,'rgba(255,255,255,.07)')}
    const px=mod(reloj*26,W+40)-20,py=40+Math.sin(reloj*2)*10;r(px,py,6,3,'#ff4757');r(px+4,py-1,3,3,'#ffd24a');r(px-6,py+1,6,2,'#3a9ae8');r(px+8,py,2,1,TINTA)}
  if(mundo===5){const f=.5+.5*Math.sin(reloj*2);for(const dx of [-6,10]){for(let y=108;y<200;y+=3)if(Math.sin(y*.3-reloj*3)>.2)r(170+dx+Math.sin(y*.12+dx)*7*(y-100)/110,y,3,2,'#ffd24a')}
    for(let k=0;k<6;k++){const t=(reloj*.25+k*.17)%1;disco(170+Math.sin(k*3+reloj*.4)*14,96-t*70,6+t*14,`rgba(80,50,60,${.5*(1-t)})`)}
    for(let i=0;i<46;i++){const t=(reloj*(10+i%5*4)+i*37)%250;r((azar(i)*W+Math.sin(reloj+i)*10+W)%W,H-t,1+i%2,1+i%2,i%3?'#ffb05a':'#fff')}
    for(let k=0;k<12;k++){const x=azar(k+3)*W,t=(reloj*.8+k*.31)%1;disco(x,H-8-t*16,2+Math.round((1-t)*3),'#ffd070')}
    g.fillStyle=`rgba(255,120,30,${.08+.05*f})`;g.fillRect(0,0,W,H)}
  if(mundo===6){engranaje(24,40,18,reloj*.6,'#2b4a5c');engranaje(52,66,11,-reloj*1.1,'#35586a');engranaje(312,86,22,-reloj*.4,'#2b4a5c');engranaje(286,60,10,reloj*.9,'#35586a');
    for(const sx of [110,224]){for(let i=0;i<9;i++){const t=(reloj*.3+i/9)%1;disco(sx+t*26*wv*(WX()<0?-1:1)+Math.sin(i+t*6)*3,112-t*100,3+Math.round(t*9),`rgba(200,215,220,${.45*(1-t)})`)}}
    for(let i=0;i<30;i++)if(Math.sin(reloj*1.5+i*7)>.92){const x=azar(i)*W,y=120+azar(i+9)*100;r(x,y,2,3,'#ffd76a')}
    for(let i=0;i<5;i++){const t=(reloj*.8+i*.2)%1;r(mod(t*W,W),226,6,3,['#c04a3a','#4a7ac0','#e0b84a'][i%3]);}}
  if(mundo===7){for(let i=0;i<34;i++)if(Math.sin(reloj*3+i*2)>.5){const x=azar(i+11)*W,y=azar(i+31)*H;r(x-2,y,5,1,'#fff');r(x,y-2,1,5,'#fff')}
    const t=(reloj%5)/1.1;if(t<1)for(let k=0;k<16;k++)r(40+t*240-k*3,10+t*90-k*1.2,2,1,`rgba(255,255,255,${1-k/16})`);
    const sx=mod(reloj*8,W+60)-30;r(sx,196,18,3,'#8a8aa8');r(sx+7,190,4,15,'#6a6a88');r(sx-8,197,8,1,'#4cc9f0');r(sx+18,197,8,1,'#4cc9f0');
    for(let i=0;i<16;i++){const a=reloj*.1+i*.4,x=262+Math.cos(a)*50,y=70+Math.sin(a)*8;if(Math.sin(a)>0)r(x,y,2,1,'#fff2d0')}}

  if(mundo===8){for(let i=0;i<5;i++)nubeB(mod(i*90+reloj*(6+i*2)*wv*(WX()<0?-1:1),W+90)-60,18+(i*37)%110,.7+(i%3)*.2,'#fff','#f6fbff','#c9def2');
    for(let i=0;i<3;i++){const x=mod(i*120+reloj*(18+i*5)*wv,W+30)-15,y=50+i*40+Math.sin(reloj*2+i)*8,a=Math.floor(reloj*8+i)%2;r(x-3,y-a,3,1,TINTA);r(x,y,1,2,TINTA);r(x+1,y-a,3,1,TINTA)}
    for(let i=0;i<14;i++)if(Math.sin(reloj*3+i*5)>.7){const x=azar(i+4)*W,y=azar(i+22)*H;r(x-2,y,5,1,'#fffbd0');r(x,y-2,1,5,'#fffbd0')}}
}
function engranaje(x,y,rad,gi,c){for(let i=0;i<8;i++){const a=gi+i*Math.PI/4;r(x+Math.cos(a)*rad-3,y+Math.sin(a)*rad-3,6,6,c)}disco(x,y,rad,c);disco(x,y,Math.round(rad/3),'#1a3a4e')}

/* ===== arte: casillas, objetos y pelota ===== */
const SKINS=[
 {n:'Clásica',p:['#ffffff','#ff5d8f','#4c7bf0'],pat:0},
 {n:'Pradera',p:['#7ed348','#ffffff','#2f8f3a'],pat:1},
 {n:'Playa',p:['#ff7ab0','#fff4d6','#4cc9f0'],pat:2},
 {n:'Glaciar',p:['#bfeeff','#ffffff','#5fb4e6'],pat:3},
 {n:'Desierto',p:['#f0b24a','#fff0b8','#c1632a'],pat:4},
 {n:'Selva',p:['#4fbf5a','#d6ff6e','#7a3fc0'],pat:5},
 {n:'Volcán',p:['#35263f','#ff9a1f','#ff4757'],pat:6},
 {n:'Fábrica',p:['#9aa7b8','#c9d3e0','#ff9f1c'],pat:7},
 {n:'Cosmos',p:['#2b1b6b','#ffffff','#b388ff'],pat:8},
 {n:'Cielo',p:['#8fd4ff','#ffffff','#ffe14d'],pat:9}
];
const hexRgb=h=>[1,3,5].map(k=>parseInt(h.substr(k,2),16));
const tono=(h,f)=>{const c=hexRgb(h).map(v=>Math.max(0,Math.min(255,Math.round(f>1?v+(255-v)*(f-1)*1.4:v*f))));return `rgb(${c})`};
SKINS.forEach(s=>s.sh=s.p.map(c=>[tono(c,1.35),c,tono(c,.74),tono(c,.5)]));
const hash3=(x,y,z)=>{const s=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453;return s-Math.floor(s)};
function patron(pat,x,y,z){
  switch(pat){
  case 0:{if(Math.abs(y)<.2)return 1;if(Math.abs(x)<.12&&Math.abs(y)<.8)return 2;return Math.sin(x*6)*Math.sin(y*6)*Math.sin(z*6)>.45?2:0}
  case 1:{if(Math.abs(x)<.09)return 2;return Math.sin(x*6+1)*Math.sin(y*6)*Math.sin(z*6)>.3?1:0}
  case 2:{const a=Math.floor((Math.atan2(x,z)+Math.PI)/(Math.PI/3));if(Math.abs(y)>.82)return 2;return a%3}
  case 3:{if(Math.abs(y)>.72)return 2;return hash3(Math.floor(x*5),Math.floor(y*5),Math.floor(z*5))>.82?1:0}
  case 4:{if(Math.sin(x*7+y*3)*Math.sin(z*7)>.6)return 2;return Math.floor((y+1)*3)%2}
  case 5:{if(Math.abs(x)<.08)return 2;return Math.sin(y*7)*Math.sin(z*7+x*3)>.35?1:0}
  case 6:{if(Math.abs(Math.sin(x*5+Math.sin(y*4)*2))<.12)return 1;return Math.sin(z*9)*Math.sin(y*9)>.8?2:0}
  case 7:{if(Math.abs(Math.sin(y*5))<.1||Math.abs(Math.sin(x*5))<.1)return 0;return Math.abs(Math.sin(x*5)*Math.sin(y*5))>.9?2:1}
  case 9:{if(Math.abs(y)>.82)return 2;return Math.sin(x*4+z*2)*Math.sin(y*5+x)>.25?1:0}
  case 8:{if(hash3(Math.floor(x*7),Math.floor(y*7),Math.floor(z*7))>.9)return 1;return Math.sin(x*3+y*2)>.55?2:0}
  }return 0}
const qMat=q=>{const[w,x,y,z]=q;return[[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],[2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],[2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]]};
const qMul=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
const qNorm=q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)};
const LUZ=(()=>{const l=Math.hypot(-.5,-.6,.65);return[-.5/l,-.6/l,.65/l]})();
/* pelota esférica: el dibujo rueda de verdad. op: ojos(0 cerrados,.5,1) mx my susto clipY hund alto */
function pintaBola(c,x,y,rad,ski,q,op={}){
  const sk=SKINS[ski],M=qMat(q),n=Math.ceil(rad)+1;x=Math.round(x);y=Math.round(y);
  const lim=op.hund!==undefined?y+rad*(1-2*op.hund)-1:op.clipY!==undefined?op.clipY:1e9;
  for(let j=-n;j<n;j++)for(let i=-n;i<n;i++){
    const dx=i+.5,dy=j+.5,d=Math.hypot(dx,dy);if(d>rad+1)continue;if(y+j>=lim)continue;
    if(d>rad){c.fillStyle=TINTA;c.fillRect(x+i,y+j,1,1);continue}
    const nx=dx/rad,ny=dy/rad,nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
    const px=M[0][0]*nx+M[1][0]*ny+M[2][0]*nz,py=M[0][1]*nx+M[1][1]*ny+M[2][1]*nz,pz=M[0][2]*nx+M[1][2]*ny+M[2][2]*nz;
    const k=patron(sk.pat,px,py,pz),lum=nx*LUZ[0]+ny*LUZ[1]+nz*LUZ[2];
    const lv=lum>.62?0:lum>.12?1:lum>-.3?2:3;
    c.fillStyle=sk.sh[k][lv];c.fillRect(x+i,y+j,1,1);
  }
  if(op.ojos===undefined||rad<4)return;
  const mx=op.mx||0,my=op.my||0,e=op.ojos,fx=x+mx,fy=y+my,P=(u,v,w,h,col)=>{if(fy+v>=lim)return;c.fillStyle=col;c.fillRect(fx+u,fy+v,w,h)};
  if(e===1){[-4,2].forEach(u=>{P(u,-3,2,4,TINTA);P(u,-3,1,1,'#fff')})}
  else if(e===.5){[-4,2].forEach(u=>P(u,-1,2,2,TINTA))}
  else{[-4,2].forEach(u=>{P(u,-1,1,1,TINTA);P(u+1,-2,1,1,TINTA);P(u+2,-1,1,1,TINTA)})}
  if(op.susto){P(-1,3,2,2,TINTA)}else if(e>0){P(-2,3,1,1,TINTA);P(-1,4,2,1,TINTA);P(1,3,1,1,TINTA)}else P(-1,3,2,1,TINTA);
  if(e>0){P(-6,1,2,1,'#ff9dba');P(4,1,2,1,'#ff9dba')}
}
const caraCache={};
function miniBola(ski,tam=32){const k=ski+'_'+tam;if(caraCache[k])return caraCache[k];
  const cc=document.createElement('canvas');cc.width=cc.height=16;pintaBola(cc.getContext('2d'),8,8,6.4,ski,[1,0,0,0],{ojos:1});
  return caraCache[k]=cc.toDataURL()}
/* ---- casillas ---- */
const ALTURA=ALT;
function cara(x,y,t,tm,n){
  let c1=tm.t1,c2=tm.t2,c3=tm.t3;
  if(t==='I'){c1='#d8f4ff';c2='#8fd0ee';c3='#4a93c0'}
  else if(t==='A'){c1='#e9c777';c2='#cba352';c3='#8a6a30'}
  else if(t==='M'){c1='#ffc844';c2='#e89a1a';c3='#a8620c'}
  else if(DIR[t]){c1='#7a809a';c2='#4a4f68';c3='#272a3c'}
  else if(t==='C'){c1='#c99458';c2='#9a6a3a';c3='#4d2f18'}
  else if(t==='F'){c1='#ff9a2a';c2='#c8421a';c3='#6a1a10'}
  r(x,y,T,15,TINTA);r(x,y,T,13,c2);r(x,y,T,5,c1);r(x,y+11,T,2,c3);
  if(t==='I'){for(let k=0;k<6;k++)r(x+k*4,y+5,3,2+Math.floor(azar(n*3+k)*8),'#eefcff');r(x+5,y+3,1,6,'#fff');r(x+15,y+4,5,1,'#fff')}
  else if(t==='A'){for(let u=0;u<T;u++)r(x+u,y+4+Math.round(Math.sin(u*.6+n)*1.2),1,1,c3);for(let k=0;k<3;k++){const f=(reloj*14+k*9+n*3)%14;r(x+4+k*8,y+2+f,1,1,c1)}}
  else if(t==='M'){for(let k=0;k<3;k++){const l=5+Math.round(Math.sin(reloj*2+k+n)*2);r(x+3+k*7,y+4,4,l,'#ffd45a');r(x+3+k*7,y+4+l,4,1,'#fff0b0')}}
  else if(DIR[t]){r(x+2,y+2,2,2,'#c4cae2');r(x+20,y+2,2,2,'#c4cae2');r(x+2,y+9,2,2,'#c4cae2');r(x+20,y+9,2,2,'#c4cae2');r(x+8,y+5,8,2,'#272a3c');
    if(Math.sin(reloj*11+n*2.3)>.7){let px=x+3,py=y+4;for(let k=0;k<6;k++){const nx=px+4,ny=y+3+Math.round(azar(k+Math.floor(reloj*14)+n)*7);r(px,py,nx-px+1,1,'#7af7ff');r(nx,Math.min(py,ny),1,Math.abs(ny-py)+1,'#fff');px=nx;py=ny}}}
  else if(t==='C'){for(let k=6;k<T;k+=6)r(x+k,y+1,1,12,c3);r(x+3,y+4,5,1,c3);r(x+14,y+8,6,1,c3)}
  else if(t==='F'){for(let k=0;k<4;k++)r(x+2+k*6,y+3+Math.round(Math.sin(reloj*3+k)*2),3,5,'#ffd24a')}
  else{for(let k=0;k<4;k++){r(x+2+azar(n+k)*18,y+5+azar(n+k+4)*6,3,2,c3);r(x+1+azar(n+k+8)*20,y+6+azar(n+k+2)*4,2,1,c1)}
    for(let k=0;k<T;k+=4)r(x+k,y,2,1+Math.floor(azar(n*7+k)*4),tm.d)}
}
function rampa(x,y,rd,tm){
  const [dx,dy]=rd,A=ALT,K=T-1,cl=f=>tono(tm.a,.66+f*.5),dk=tono(tm.d,.85),ln=tono(tm.d,1.1);
  const chev=(px,py,f)=>{for(let s=0;s<3;s++){if(dx)r(px-dx*s,py+s,2,1,f),r(px-dx*s,py-s,2,1,f);else r(px+s,py-dy*s,1,2,f),r(px-s,py-dy*s,1,2,f)}};
  if(dx){
    for(let u=0;u<T;u++){const f=dx>0?u/K:1-u/K,h=Math.round(f*A);
      r(x+u,y-h,1,T,cl(f));r(x+u,y+T-h,1,h+1,dk);r(x+u,y-h-1,1,1,TINTA);
      if(u%6===3)r(x+u,y-h,1,T,ln)}
    r(x,y+T,T,1,TINTA);r(dx>0?x:x+K,y,1,T,TINTA);
    for(let k=0;k<2;k++){const u=Math.round(((reloj*5+k*12)%T)),f=dx>0?u/K:1-u/K;chev(x+u,y-Math.round(f*A)+12,'rgba(255,255,255,.7)')}
  }else{
    for(let sy=-A;sy<T;sy++){const v=(sy+A)/(1+A/K),f=dy<0?1-v/K:v/K;if(v<0||v>K+.5)continue;
      r(x,y+sy,T,1,cl(Math.max(0,Math.min(1,f))));if(Math.round(v)%6===3)r(x,y+sy,T,1,ln)}
    r(x,y-(dy<0?A:0),1,T+(dy<0?A:0),TINTA);r(x+K,y-(dy<0?A:0),1,T+(dy<0?A:0),TINTA);
    for(let k=0;k<2;k++){const t=((reloj*.8+k*.5)%1),v=dy<0?K*(1-t):K*t,f=dy<0?1-v/K:v/K,py=Math.round(y+v-f*A);chev(x+12,py,'rgba(255,255,255,.7)')}
  }
}
function rampaFila(niv,i,j){
  const t=celda(niv,i,j,bola);if(!RAMPA[t])return;
  rampa(OX+i*T,OY+j*T,RAMPA[t],TEMAS[mundo])}
function suelo(niv,i,j){
  const t=celda(niv,i,j,bola);if(t==='.'||esMuro(t))return;
  const n=j*niv.C+i,tm=TEMAS[mundo],par=(i+j)%2;let x=OX+i*T,y=OY+j*T;
  const vac=(a,b)=>celda(niv,a,b,bola)==='.';
  const cp=bola.crack.get(n);if(t==='C'&&cp>1.2)x+=Math.round(Math.sin(reloj*60)*1);
  if(vac(i,j+1)){const tt=t==='*'||t==='S'||t==='H'||t==='P'||t==='Q'?'#':t;cara(x,y+T,tt,tm,n)}
  let a=tm.a,b=tm.b;
  if(t==='I'){a='#c8f4ff';b='#a8e6fc'}if(t==='A'){a='#dcb862';b='#d2ac56'}if(t==='M'){a='#f6a821';b='#e8940f'}
  if(DIR[t]){a=b='#4a416b'}if(t==='C'){a='#dca25e';b='#cd9250'}
  if(t==='F'){a='#ff7a1a';b='#ff8f24'}
  const p=(u,v,w,h,c)=>r(x+u,y+v,w,h,c);
  if(RAMPA[t]){}
  else{
  r(x,y,T,T,par?a:b);
  if('#SHBPQW*JTKDX_'.includes(t)){
    for(let k=0;k<9;k++){const u=1+Math.floor(azar(n*3+k)*21),v=1+Math.floor(azar(n*5+k)*21);p(u,v,1,2,k%3?tm.d:tm.l);if(k<3&&mundo!==6)p(u+1,v+1,1,1,tm.d)}
    if(mundo===6){p(2,2,2,2,tm.d);p(20,2,2,2,tm.d);p(2,20,2,2,tm.d);p(20,20,2,2,tm.d)}
    else if(mundo===0&&azar(n+99)>.86){const f=['#fff','#ff9ec0','#9ad8ff'][n%3];p(14,15,5,1,f);p(16,13,1,5,f);p(15,14,3,3,f);p(16,15,1,1,'#ffcf2e')}
    else if(mundo===1&&azar(n+7)>.9){p(14,15,6,3,'#fff4d6');p(15,14,4,1,'#ff9ec0');p(16,16,2,1,'#c76a5a')}
    else if(mundo===4&&azar(n+5)>.82){p(4,14,8,3,'#2f7a34');p(6,12,4,3,'#7bd45a');p(5,13,1,1,'#fff')}
    else if(mundo===5&&azar(n+3)>.8){p(5,6,10,1,'#ff7a1a');p(9,7,1,4,'#ff7a1a');p(12,11,5,1,'#ff4a1a')}
  }
  if(t==='I'){p(4,4,7,1,'#fff');p(4,5,1,5,'#fff');p(14,17,5,1,'#fff');p(18,13,1,4,'#fff');for(let k=0;k<7;k++)p(8+k,15-k,1,1,'#fff');if(Math.sin(reloj*3+n)>.9){p(16,6,5,1,'#fff');p(18,4,1,5,'#fff')}}
  if(t==='A'){
    const sp=bola.arena>0&&Math.floor(bola.x)===i&&Math.floor(bola.y)===j?bola.arena/3:0;
    for(let k=1;k<=3;k++){const rd=((k*4+reloj*(3+sp*8))%13)+1;for(let an=0;an<6.28;an+=.3){p(12+Math.cos(an)*rd*(1+sp*.2),12+Math.sin(an)*rd*.8,2,1,k%2?'#b98d3c':'#c79a48')}}
    disco(x+12,y+12,2+Math.round(sp*3),'#8a6a30');
    for(let k=0;k<12;k++)p(Math.floor(azar(n+k)*23),Math.floor(azar(n+k+40)*23),1,1,k%2?'#a8803a':'#fff0b8');
    if(Math.sin(reloj*2+n*3)>.9)p(10,10,3,3,'#e8c870');
  }
  if(t==='M'){for(let k=0;k<3;k++){const u=3+k*7,l=6+Math.round(Math.sin(reloj*2+k+n)*3)+6;p(u,0,4,l,'#ffc844');p(u+1,l,2,2,'#ffc844');p(u+1,1,1,l-3,'#fff0b0')}}
  if(t==='F'){for(let k=0;k<5;k++){const ph=(reloj*.8+azar(n+k))%1,u=2+Math.floor(azar(n*2+k)*18),v=2+Math.floor(azar(n*3+k)*18);if(ph<.6){disco(x+u,y+v,1+Math.round(ph*3),'#ffd24a')}else{p(u-1,v-1,3,3,'#fff2a0')}}
    for(let k=0;k<3;k++)p(2+Math.floor(azar(n+k+20)*16),2+Math.floor(azar(n+k+30)*16),6,3,'#a8321a')}
  if(t==='C'){
    const s=cp===undefined?0:Math.min(1,cp/2);p(1,1,22,2,'#f2c385');
    const G=[[6,3],[7,5],[8,6],[8,8],[10,9],[12,11],[13,13],[13,15],[15,17],[16,20],[9,12],[7,13],[6,16],[14,9],[17,8],[19,5]];
    const m=3+Math.floor(s*(G.length-3));G.slice(0,m).forEach(q=>p(q[0],q[1],2,2,'#6b3b25'));
    if(s>.2){for(let k=0;k<Math.floor(s*8);k++)p(2+k*3,4+(k*5)%16,2,1,'#6b3b25')}
    if(s>.6)for(let k=0;k<4;k++)p(1+azar(n+k+Math.floor(reloj*8))*20,2+azar(k+9)*20,1,2,'#fff2')
  }
  if(DIR[t]){const [dx,dy]=DIR[t],f=Math.floor(reloj*20)%12;
    p(0,0,T,T,'#4a416b');
    for(let k=-12+f;k<24;k+=12)for(let s=-7;s<=7;s++){const q=k+7-Math.abs(s);if(q<0||q>21)continue;
      p(dx?(dx>0?q:21-q):12+s,dy?(dy>0?q:21-q):12+s,3,2,'#ffcf2e')}
    if(dx){p(0,0,24,2,'#8d84b8');p(0,22,24,2,'#2b2547')}else{p(0,0,2,24,'#8d84b8');p(22,0,2,24,'#2b2547')}
    if(Math.sin(reloj*9+n*1.7)>.8){p(4+Math.floor(azar(n+Math.floor(reloj*12))*14),10,6,1,'#7af7ff');p(8,9+Math.floor(azar(n)*3),1,4,'#fff')}}
  if(t==='J'){const s=botes[i+','+j]>0?6:Math.round(Math.sin(reloj*5)+1);
    disco(x+12,y+13,9,'#00000033');p(5,14,14,5,TINTA);for(let k=0;k<3;k++)p(7,14-k*(2+s/3),10,2,'#d8d8ee');
    const v=8-s*1.4;p(3,v-1,18,8,TINTA);p(4,v,16,6,'#ff5d8f');p(5,v+1,14,2,'#ffa6c1')}
  if(t==='T'){disco(x+12,y+12,10,TINTA);disco(x+12,y+12,9,'#ff7b1c');const f=Math.floor(reloj*8)%2;
    [[13,4],[11,6],[9,8],[7,10],[11,10],[13,10],[11,12],[9,14],[7,16]].forEach(q=>p(q[0]+f,q[1],5,2,'#fff27a'))}
  if(t==='K'){disco(x+12,y+13,9,TINTA);disco(x+12,y+13,8,'#8d84b8');const h=bola.abierto?1:5;
    p(6,13-h,12,h+2,TINTA);p(7,14-h,10,h,bola.abierto?'#6ee05a':'#ff4757');p(8,14-h,8,1,'#fff')}
  if(t==='_'){p(2,2,20,20,'#00000022');for(let k=3;k<21;k+=5){p(k,3,2,2,TINTA);p(k,19,2,2,TINTA)}}
  if(t==='X'){[[1,2],[9,2],[17,2],[5,10],[13,10],[1,16],[9,16],[17,16]].forEach(([u,v])=>{p(u,v+4,7,3,TINTA);for(let k=0;k<3;k++)p(u+1+k,v+3-k*2,5-k*2,2,'#e8e8f6');p(u+3,v-2,1,2,'#fff');p(u+4,v+2,1,3,'#8d84b8')})}
  if(t==='H'){const hx=x+12,hy=y+12;disco(hx,hy,10,'#fff4d6');disco(hx,hy,9,'#00000066');disco(hx,hy,8,TINTA);disco(hx,hy+1,6,'#000');}
  }
  if(vac(i,j-1)){p(0,-1,T,1,TINTA);if(!DIR[t]&&!RAMPA[t])p(0,0,T,2,'#ffffff77')}
  if(vac(i-1,j))p(-1,0,1,T+(vac(i,j+1)?14:0),TINTA);
  if(vac(i+1,j))p(T,0,1,T+(vac(i,j+1)?14:0),TINTA);
  if(vac(i,j+1)&&!RAMPA[t])p(0,T-1,T,1,tm.d);
}
/* bloques: se ven con volumen y se puede rodar por encima */
function muro(niv,i,j,puerta){
  const x=OX+i*T,y=OY+j*T-ALT,m=TEMAS[mundo].muro,n=j*niv.C+i,p=(u,v,w,h,c)=>r(x+u,y+v,w,h,c);
  if(celda(niv,i,j+1,bola)==='.')cara(x,OY+j*T+T,'#',TEMAS[mundo],n);
  p(0,0,24,32,TINTA);
  if(puerta){p(1,1,22,23,'#ffcf2e');for(let k=0;k<22;k++)for(let v=0;v<23;v++)if(((k+v)>>2)%3===0)p(1+k,1+v,1,1,'#33264f');
    p(1,25,22,6,'#9a7416');disco(x+12,y+12,6,TINTA);disco(x+12,y+12,5,'#ff4757');p(11,11,2,5,TINTA);return}
  p(1,1,22,22,m[0]);p(1,1,22,3,m[1]);p(1,1,3,22,m[1]);p(1,24,22,7,m[2]);p(12,24,1,7,TINTA);
  if(azar(n)>.8&&celda(niv,i,j,bola)!=='G'){const gu=(reloj+i)%4<.15,mir=Math.sign(bola.x-i-.5);
    p(5,8,5,gu?1:6,'#fff');p(14,8,5,gu?1:6,'#fff');if(!gu){p(7+mir,10,2,3,TINTA);p(16+mir,10,2,3,TINTA)}p(8,17,8,2,TINTA);p(10,19,2,2,'#fff')}
  else{p(7,8,9,1,m[2]);p(15,9,1,3,m[2]);p(5,17,6,1,m[2]);p(18,19,2,2,m[1])}
  if(mundo===0&&n%3===0){p(1,1,9,3,'#5cb83a');p(3,4,2,3,'#5cb83a')}
  if(mundo===2){p(1,1,22,4,'#fff');p(5,5,2,3,'#fff');p(15,5,2,5,'#fff')}
  if(mundo===4){p(1,1,22,3,'#4fae44');p(4,4,2,4,'#4fae44');p(16,4,3,3,'#4fae44')}
  if(mundo===5&&n%2){p(6,6,2,5,'#ff7a1a');p(7,10,6,1,'#ff7a1a')}
  if(mundo===6){p(2,2,2,2,'#2b1b3a');p(20,2,2,2,'#2b1b3a');p(2,20,2,2,'#2b1b3a');p(20,20,2,2,'#2b1b3a')}
}
function rebotador(i,j){
  const s=botes[i+','+j]>0?3:0,x=OX+i*T+12,y=OY+j*T+12;
  r(x-9,y+7,18,4,'#00000033');
  disco(x,y-2,11+s,TINTA);disco(x,y-2,10+s,'#fff');disco(x,y-2,8+s,'#ff5d8f');disco(x-2,y-5,4,'#ff9dba');
  r(x-4,y-4,3,s?1:4,TINTA);r(x+2,y-4,3,s?1:4,TINTA);r(x-3,y+2,6,s?5:2,TINTA);
}
/* bandera: el viento decide hacia dónde ondea y cuánto */
function bandera(h,w,sacude){
  const x=OX+h.x*T,y=OY+h.y*T,m=Math.min(1.6,Math.hypot(w[0],w[1])),sx=w[0]<-.05?-1:1;
  r(x-2,y-30,4,32,TINTA);r(x-1,y-29,2,30,'#fff4d6');disco(x,y-30,3,'#ffcf2e');
  const L=10+Math.round(m*5),amp=.5+m*1.6+(sacude?2:0),lift=-w[1]*3;
  for(let k=0;k<L;k++){
    const f=k/L,v=Math.round(Math.sin(reloj*(5+m*4)-k*.55)*amp*f+lift*f+(m<.1?f*f*7:0)),hh=12-Math.floor(k*(m<.1?.3:.45));
    const px=x+(sx>0?2+k:-3-k);
    r(px,y-28+v,1,hh,'#ff4757');r(px,y-28+v,1,2,'#ff8a93');r(px,y-29+v,1,1,TINTA);r(px,y-28+v+hh,1,1,TINTA)}
  r(sx>0?x+2+L:x-3-L,y-28+Math.round(lift),1,Math.max(2,12-Math.floor(L*.45)),TINTA);
}
function portal(p,c1,c2){
  const x=OX+p.x*T,y=OY+p.y*T;
  disco(x,y,11,TINTA);disco(x,y,10,c1);disco(x,y,7,c2);
  for(let k=0;k<12;k++){const a=reloj*4+k*.55,d=1+k*.65;r(x+Math.cos(a)*d-1,y+Math.sin(a)*d-1,2,2,k%3?c1:'#fff')}
}
/* diamante con relieve y caras talladas */
function gema(px,py,alto){
  const pal=MUNDOS[mundo].gem;let [c0,c1,c2]=pal;
  if(mundo===7){const h=(reloj*60+px*9)%360;c1=`hsl(${h},90%,68%)`;c2=`hsl(${(h+40)%360},80%,45%)`;c0=`hsl(${h},100%,92%)`}
  const x=Math.round(OX+px*T),by=Math.round(OY+py*T),fl=Math.sin(reloj*3+px)*2.2,y=Math.round(by+fl-3-(alto?ALT:0));
  r(x-6,by+8-(alto?ALT:0),12,2,'#00000040');
  const an=Math.max(.3,Math.abs(Math.cos(reloj*1.6+px*.7)));
  const hw=v=>(v<-3?3.2+(v+8)*.55:7-(v+3)*.62)*an;
  for(let v=-8;v<=8;v++){const w=Math.max(0,Math.round(hw(v)));if(v===-8){r(x-w-1,y+v-1,w*2+2,1,TINTA)}
    r(x-w-1,y+v,w*2+2,1,TINTA);
    if(w<=0)continue;
    const mid=Math.round(w*.35);
    if(v<-5){r(x-w,y+v,w*2,1,c0)}
    else if(v<-3){r(x-w,y+v,w,1,c0);r(x,y+v,w,1,c1)}
    else{r(x-w,y+v,w-mid,1,c1);r(x-mid,y+v,mid*2,1,c0);r(x+mid,y+v,w-mid,1,c2)}
  }
  r(x,y-8,1,1,TINTA);r(x-Math.round(2*an),y-6,2,2,'#fff');if(Math.sin(reloj*4+px)>.6){r(x+3,y-3,3,1,'#fff');r(x+4,y-4,1,3,'#fff')}
}

