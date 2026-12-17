/* ===== mapa del mundo: un recorrido por los 8 paisajes y el macronivel ===== */
const NODOS=[[44,196],[118,208],[190,194],[262,204],[284,142],[212,128],[140,142],[66,126],[48,62],[150,76],[256,68]];
const NOMBRES=[...MUNDOS.slice(0,8).map(m=>m.n),'Macronivel',MUNDOS[8].n,'Macro final'];
let nodoHover=-1;
const etq=[];const ct=document.getElementById('ct'),cc=ct.getContext('2d');
function tx(s,x,y,c='#fff4d6',sz=8){etq.push({s,x,y,c,sz})}
function ajustaEtq(){const d=Math.min(2,window.devicePixelRatio||1),w=parseInt(cv.style.width)||W*2;ct.style.width=cv.style.width;ct.style.height=cv.style.height;ct.width=Math.round(w*d);ct.height=Math.round(w*d*H/W)}
function pintaEtiquetas(){const k=ct.width/W;cc.clearRect(0,0,ct.width,ct.height);cc.textAlign='center';cc.textBaseline='middle';cc.lineJoin='round';
  for(const e of etq){cc.font=`${Math.round(e.sz*k)}px Silkscreen,monospace`;cc.lineWidth=Math.max(2,Math.round(k*1.4));cc.strokeStyle=TINTA;cc.strokeText(e.s,e.x*k,e.y*k);cc.fillStyle=e.c;cc.fillText(e.s,e.x*k,e.y*k)}}
const nNodos=()=>NODOS.length;
function abiertoNodo(k){return abiertoRuta(k)}
function rutaPts(k){const a=NODOS[k],b=NODOS[k+1],mx=(a[0]+b[0])/2+(b[1]-a[1])*.18*(k%2?1:-1),my=(a[1]+b[1])/2-(b[0]-a[0])*.18*(k%2?1:-1),pts=[];
  for(let t=0;t<=1;t+=.04){const u=1-t;pts.push([u*u*a[0]+2*u*t*mx+t*t*b[0],u*u*a[1]+2*u*t*my+t*t*b[1]])}return pts}
function mar(){
  const cols=['#5ad4e8','#48c4e2','#3bb5dc','#30a5d2','#2896c6','#2087b8','#1b79aa'];
  for(let y=0;y<H;y+=6)r(0,y,W,6,cols[Math.min(cols.length-1,Math.floor(y/H*cols.length))]);
  for(let y=6;y<H;y+=12){const q=cols[Math.min(cols.length-1,Math.floor((y+6)/H*cols.length))];for(let x=(y/12|0)%2*8;x<W;x+=16)r(x,y,8,1,q)}   // tramado de profundidad
  g.fillStyle='rgba(255,255,255,.055)';for(let i=0;i<5;i++){const s=Math.sin(reloj*.4+i)*10;g.beginPath();g.moveTo(10+i*78+s,0);g.lineTo(34+i*78+s,0);g.lineTo(-30+i*78+s*2,H);g.lineTo(-62+i*78+s*2,H);g.fill()}
  for(let y=4;y<H;y+=11)for(let x=0;x<W;x+=26){const o=Math.round(Math.sin(reloj*1.6+x*.07+y*.2)*3),dx=((y/11|0)%2)*12;r(x+o+dx,y,7,1,'#ffffff88');r(x+o+dx+2,y+1,3,1,'#ffffff44')}
  for(let i=0;i<4;i++){const cx=(i*101+reloj*(5+i*2))%(W+80)-60,cy=16+(i*61)%190;g.fillStyle='rgba(10,50,100,.14)';g.beginPath();g.ellipse(cx+34,cy+52,26,7,0,0,6.3);g.fill();nubeB(cx,cy,.8,'#fff','#fbfdff','#cdeaf5')}
  for(let i=0;i<3;i++){const gx=(reloj*(14+i*4)+i*120)%(W+40)-20,gy=34+i*38+Math.sin(reloj*2+i)*3,al=Math.floor(reloj*5+i)%2;r(gx-3,gy-al,3,1,TINTA);r(gx,gy,1,1,TINTA);r(gx+1,gy-al,3,1,TINTA)}
  {const ph=(reloj*.22)%1;if(ph<.18){const fx=80+Math.floor(reloj*.22)*97%180,u=ph/.18,fy=170-Math.sin(u*3.14)*18;r(fx+u*14,fy,5,3,'#ffd24a');r(fx+u*14+4,fy+1,2,1,'#ffd24a');r(fx+u*14-4+Math.round(u*3),fy+2,3,1,'#ffffffaa')}}
  const bx=(reloj*7)%(W+60)-30,by=238+Math.sin(reloj*2)*1.5;r(bx,by,16,3,TINTA);r(bx+1,by,14,2,'#8a5a32');r(bx+7,by-14,1,14,TINTA);for(let k=0;k<11;k++)r(bx+8,by-13+k,Math.max(1,8-Math.floor(k*.6)),1,'#fff');r(bx-1,by+3,18,1,'#ffffff66');
}
function platos(x,y,c1,c2,c3){ // plataforma de isla con acantilado, sombra y espuma
  g.fillStyle='rgba(6,36,86,.3)';g.beginPath();g.ellipse(x+4,y+16,30,8,0,0,6.3);g.fill();
  for(let a=0;a<30;a++){const an=a/30*6.283+reloj*.35,px=x+Math.cos(an)*(30+Math.sin(reloj*2+a)*1.4),py=y+8+Math.sin(an)*11;if(Math.sin(a*3+reloj*2)>-.3)r(px,py,2+(a%2),1,'#ffffffdd')}
  r(x-22,y+2,45,10,TINTA);r(x-21,y+1,43,10,c3);r(x-21,y+1,43,2,c2);
  for(let k=0;k<7;k++)r(x-19+k*6,y+5+(k%2)*2,3,2,TINTA);r(x-21,y+9,43,2,'#00000030');r(x-21,y+5,6,5,'#ffffff12');
  for(let v=-9;v<=9;v++){const w=Math.round(23*Math.sqrt(1-(v/10.5)**2));r(x-w-1,y+v-1,w*2+2,3,TINTA)}
  for(let v=-9;v<=9;v++){const w=Math.round(23*Math.sqrt(1-(v/10.5)**2));r(x-w,y+v,w*2,1,v<-5?c1:c2)}
  for(let v=-9;v<=-4;v++){const w=Math.round(23*Math.sqrt(1-(v/10.5)**2));r(x-w+1,y+v,Math.min(6,w),1,'#ffffff30')}   // brillo
  for(let k=0;k<9;k++){const sx=x+Math.round((azar(k*3+x)-.5)*36),sy=y-6+Math.round(azar(k*7+y)*10);r(sx,sy,1,1,'#00000028')}
}
function tri(x,y,w,h,c1,c2,cap,capH){ // montaña/pirámide: vértice en (x,y)
  for(let i=0;i<=h;i++){const ww=Math.round(w*i/h);r(x-ww-1,y+i,ww*2+3,1,TINTA)}
  for(let i=0;i<=h;i++){const ww=Math.round(w*i/h);r(x-ww,y+i,ww+1,1,cap&&i<capH?cap:c1);r(x+1,y+i,ww,1,cap&&i<capH?'#dfeaf8':c2)}}
function copa(x,y,rad,c1,c2,c3){disco(x,y,rad+1,TINTA);disco(x,y,rad,c1);disco(x+Math.round(rad*.25),y+Math.round(rad*.3),Math.round(rad*.7),c2);disco(x-Math.round(rad*.3),y-Math.round(rad*.35),Math.max(2,Math.round(rad*.35)),c3)}
function arbolM(x,y,s,c1,c2,c3,tr){r(x-1,y-Math.round(7*s),3,Math.round(9*s),TINTA);r(x,y-Math.round(7*s),2,Math.round(9*s)-1,tr||'#7a4a2a');copa(x,y-Math.round(11*s),Math.round(7*s),c1,c2,c3)}
function aspas(cx0,cy0,len,a,c){for(let k=0;k<4;k++){const an=a+k*Math.PI/2;for(let d=2;d<=len;d+=1)r(cx0+Math.cos(an)*d,cy0+Math.sin(an)*d,2,2,d>len-3?c:'#f4eadc')}}
function engranaje(x,y,rad,a,c1,c2){for(let k=0;k<8;k++){const an=a+k*Math.PI/4;disco(x+Math.cos(an)*(rad+1),y+Math.sin(an)*(rad+1),2,TINTA);disco(x+Math.cos(an)*(rad+1),y+Math.sin(an)*(rad+1),1,c1)}disco(x,y,rad,TINTA);disco(x,y,rad-1,c1);disco(x,y,rad-3,c2);disco(x,y,1,TINTA)}
function bandM(x,y,t,c){r(x,y-12,2,14,TINTA);r(x+.5,y-11,1,12,'#fff');const o=Math.round(Math.sin(t*5)*1.5);r(x+2,y-12,8,5,TINTA);r(x+2,y-11+o,7,4,c);r(x+2,y-11+o,7,1,'#ffffff90')}
function torre(x,y,w,h,c1,c2,tj,te){r(x-w/2-1,y-h-1,w+2,h+2,TINTA);r(x-w/2,y-h,w,h,c1);r(x+w/2-3,y-h,3,h,c2);for(let i=0;i<w;i+=4)r(x-w/2+i,y-h-3,3,3,TINTA),r(x-w/2+i+.5,y-h-2,2,2,c1);r(x-1,y-h+4,3,4,TINTA);r(x,y-h+5,1,3,te||'#ffd76a')}
function escena(n,x,y,t){
  const rn=RUTA[n],k=rn.t==='m'?rn.k:(rn.j?'M2':'M1');
  if(k===0){platos(x,y,'#8bdc4c','#79cc42','#8a4b32');
    tri(x-13,y-20,5,14,'#e9e2d0','#cfc6b0');r(x-17,y-7,9,2,TINTA);r(x-16,y-6,7,1,'#8a6a40');r(x-15,y-12,3,4,TINTA);r(x-14,y-11,1,2,'#6aa0d8');aspas(x-13,y-21,10,t*2.2,'#b9a98a');disco(x-13,y-21,2,TINTA);
    arbolM(x+13,y-3,1.1,'#2f9a52','#267a4c','#7fe08a');arbolM(x+4,y-7,.8,'#3fae5a','#2f9a52','#8fe89a');
    disco(x-3,y+4,3,TINTA);disco(x-3,y+4,2,'#0e0a20');bandM(x-2,y+3,t,'#ff4757');
    [[-18,3,'#ff9ec0'],[-8,6,'#fff'],[8,5,'#ffe14d'],[17,6,'#ff9ec0']].forEach(([u,v,c])=>{r(x+u,y+v,2,2,c);r(x+u,y+v+2,1,1,'#2f7a3c')})}
  if(k===1){platos(x,y,'#f7e3a1','#efd68e','#b0804c');
    for(let q=0;q<22;q++){const bx=x-14+Math.round(Math.sin(q*.12)*3+q*.1);r(bx-1,y-q-1,4,2,TINTA);}for(let q=0;q<22;q++){const bx=x-14+Math.round(Math.sin(q*.12)*3+q*.1);r(bx,y-q,2,2,q%4<2?'#9a6a3a':'#7a4a2a')}
    const hx=x-12+Math.round(Math.sin(2.64)*3+2.2),hy=y-22;for(let a=0;a<7;a++){const an=-2.6+a*.9+Math.sin(t*2+a)*.08;for(let q=1;q<=9;q++){const px=hx+Math.cos(an)*q,py=hy+Math.sin(an)*q*.6+q*q*.045;r(px-1,py-1,4,3,TINTA)}}
    for(let a=0;a<7;a++){const an=-2.6+a*.9+Math.sin(t*2+a)*.08;for(let q=1;q<=9;q++){const px=hx+Math.cos(an)*q,py=hy+Math.sin(an)*q*.6+q*q*.045;r(px,py,2,2,q>5?'#2f9a52':'#46c264')}}disco(hx,hy+1,2,'#7a4a2a');
    r(x+8,y-12,1,14,TINTA);r(x+9,y-12,1,14,'#fff4d6');for(let i=0;i<9;i++){const w=Math.round(9*Math.sqrt(1-((i-4)/5)**2));}disco(x+8,y-12,8,TINTA);disco(x+8,y-12,7,'#ff5a7a');for(let a=-1;a<=1;a+=2)r(x+8+a*3-1,y-18,2,7,'#fff4d6');r(x+7,y-19,2,2,'#ffe14d');
    r(x-3,y+4,10,5,TINTA);r(x-2,y+5,8,3,'#5ad4e8');r(x-2,y+5,8,1,'#fff');r(x+14,y+5,3,2,'#ffb0c8');r(x+15,y+4,1,1,'#fff')}
  if(k===2){platos(x,y,'#eaf6ff','#d6ebfb','#6fa8d8');
    tri(x-9,y-34,16,26,'#8fb4e0','#6f94c8','#fff',9);tri(x+10,y-24,11,16,'#9fc4ee','#7ea4d8','#fff',6);
    r(x-17,y-4,10,6,TINTA);r(x-16,y-5,8,1,TINTA);r(x-15,y-4,6,5,'#f4fbff');r(x-12,y-1,3,3,TINTA);
    arbolM(x+17,y+2,.8,'#2f7a6a','#245f55','#8fe0d0','#6a4a3a');r(x+13,y-7,8,2,'#fff');
    const s=Math.floor(t*3)%4;[[-3,-14],[4,-8],[16,-18]].forEach(([u,v],i)=>{if((s+i)%3===0){r(x+u,y+v,1,3,'#fff');r(x+u-1,y+v+1,3,1,'#fff')}})}
  if(k===3){platos(x,y,'#f0c46a','#e7b65a','#a04e30');
    tri(x-4,y-26,24,22,'#e0955a','#c9703c');for(let i=3;i<22;i+=4)r(x-4-Math.round(24*i/22)+1,y-26+i,Math.round(24*i/22)*2,1,'#a8582c');r(x-4,y-26,3,2,'#ffe9a0');
    r(x-1,y-12,5,8,TINTA);r(x,y-11,3,7,'#3a1a1c');
    r(x+13,y-14,4,14,TINTA);r(x+14,y-13,2,12,'#2e8f4a');r(x+10,y-9,4,3,TINTA);r(x+11,y-8,2,1,'#2e8f4a');r(x+10,y-12,3,4,TINTA);r(x+11,y-11,1,3,'#2e8f4a');r(x+17,y-11,4,3,TINTA);r(x+18,y-10,2,1,'#2e8f4a');r(x+19,y-13,3,3,TINTA);r(x+20,y-12,1,3,'#2e8f4a');r(x+14,y-15,2,2,'#ff7ab0');
    r(x-20,y+3,8,1,'#d9a74c');r(x-18,y+6,10,1,'#d9a74c');r(x+4,y+6,9,1,'#d9a74c')}
  if(k===4){platos(x,y,'#5fbf4f','#4fae44','#5a3f2a');
    arbolM(x-13,y-3,1.3,'#238552','#1c6e46','#4cc47a');arbolM(x+11,y-6,1.15,'#2f9a52','#238552','#6fe08a');
    for(let i=0;i<10;i++)r(x-13+Math.round(Math.sin(i*.9)*3)+7,y-16+i,1,1,'#7ad06a');
    r(x-3,y-6,2,6,'#b57cff');r(x-4,y-8,4,3,TINTA);r(x-3,y-7,2,1,'#ff6fb0');r(x+2,y+2,5,3,TINTA);r(x+3,y+3,3,1,'#ff6fb0');
    for(let q=0;q<10;q+=2)r(x+20,y-16+q+((t*10|0)%2),1,2,'#8fe8ff');r(x+19,y-17,3,1,'#fff')}
  if(k===5){platos(x,y,'#5a4650','#4d3b45','#4d2220');
    g.fillStyle='rgba(255,120,30,.2)';g.beginPath();g.ellipse(x,y-8,28,12,0,0,6.3);g.fill();
    tri(x,y-28,22,24,'#4a3238','#33212a');r(x-5,y-28,11,3,TINTA);r(x-4,y-27,9,2,'#ffb02e');r(x-2,y-27,5,1,'#fff0a0');
    for(let q=0;q<16;q++){const w=Math.sin(q*.6+t*3)*1.5;r(x+Math.round(w),y-25+q,3,1,q%2?'#ff7a1a':'#ffd24a')}
    for(let i=0;i<4;i++){const f=(t*.7+i*.25)%1;disco(x+Math.sin(i*2+t)*4,y-32-f*14,2+Math.round(f*5),`rgba(90,70,80,${1-f})`)}
    r(x+12,y,10,3,'#ff7a1a');r(x+13,y,8,1,'#ffd24a');r(x-20,y-2,5,3,'#ff7a1a')}
  if(k===6){platos(x,y,'#a9b4c2','#98a4b4','#3d4258');
    r(x-21,y-15,22,14,TINTA);r(x-20,y-14,20,12,'#d8704f');r(x-20,y-14,20,1,'#f0906a');for(let i=0;i<3;i++){r(x-19+i*7,y-19,6,5,TINTA);r(x-18+i*7,y-18,4,4,'#a85a42')}
    r(x-17,y-11,4,3,'#ffd76a');r(x-11,y-11,4,3,'#ffd76a');r(x-5,y-11,4,3,'#ffd76a');r(x-14,y-6,5,5,TINTA);r(x-13,y-5,3,4,'#3a2a2e');
    r(x-17,y-30,5,12,TINTA);r(x-16,y-29,3,11,'#8d3f37');r(x-6,y-26,5,8,TINTA);r(x-5,y-25,3,7,'#8d3f37');
    for(let i=0;i<3;i++){const f=(t*.7+i*.33)%1;disco(x-14+f*8,y-33-f*14,2+Math.round(f*4),`rgba(215,225,235,${.8*(1-f)})`)}
    engranaje(x+11,y-10,6,t*1.2,'#ff9f1c','#ffcf6a');engranaje(x+20,y-1,4,-t*1.8,'#cfd6e2','#eef2f8')}
  if(k===7){const fl=Math.round(Math.sin(t*2)*2);platos(x,y+fl,'#9a7be0','#8a6bd1','#35245c');
    disco(x-10,y-1+fl,3,'#6a4cb4');disco(x+13,y+4+fl,2,'#6a4cb4');
    disco(x+6,y-17+fl,9,TINTA);disco(x+6,y-17+fl,8,'#ff9d6c');disco(x+8,y-15+fl,6,'#e4784a');disco(x+3,y-20+fl,2,'#ffd0a8');r(x-9,y-17+fl,30,3,TINTA);r(x-8,y-16+fl,28,1,'#ffe6a8');
    const rx=x-12,ry=y-8+fl;r(rx-3,ry-14,7,16,TINTA);r(rx-2,ry-13,5,13,'#f4f0ff');r(rx,ry-13,3,13,'#d0c8ee');r(rx-1,ry-18,3,5,TINTA);r(rx,ry-17,1,4,'#ff4757');r(rx-5,ry-4,3,6,TINTA);r(rx+3,ry-4,3,6,TINTA);r(rx-4,ry-3,2,4,'#ff4757');r(rx+3,ry-3,2,4,'#ff4757');disco(rx+1,ry-8,2,'#6fd0ff');
    r(rx-1,ry+2,3,2+(t*12%3|0),'#ffb02e');
    [[-22,-26],[22,-30],[-4,-34],[24,-8],[-26,-10]].forEach(([u,v],i)=>{if(Math.sin(t*3+i*2)>-.2){r(x+u,y+v,1,1,'#fff');if(i%2){r(x+u-1,y+v,3,1,'#ffffff90');r(x+u,y+v-1,1,3,'#ffffff90')}}})}
  if(k==='M1'){platos(x,y,'#ffd86a','#f0b84a','#a8741a');
    torre(x-14,y-1,8,22,'#e6e2fa','#bdb8e0');torre(x+14,y-1,8,22,'#e6e2fa','#bdb8e0');torre(x,y,18,18,'#f2eefc','#cfc9ec');
    r(x-3,y-9,7,9,TINTA);r(x-2,y-8,5,8,'#8a4b32');r(x-2,y-8,5,1,'#b5784f');
    tri(x-14,y-31,5,7,'#c0392b','#8e1f18');tri(x+14,y-31,5,7,'#c0392b','#8e1f18');bandM(x-1,y-20,t,'#ffcf2e')}
  if(k==='M2'){platos(x,y,'#ffb0d8','#f08ab8','#7a2a5c');
    torre(x-15,y-1,8,26,'#ffe6f4','#f0b0d4');torre(x+15,y-1,8,26,'#ffe6f4','#f0b0d4');torre(x,y,20,20,'#fff0f8','#f4bcd8');torre(x-7,y-12,6,14,'#fff0f8','#f4bcd8');torre(x+7,y-12,6,14,'#fff0f8','#f4bcd8');
    r(x-3,y-9,7,9,TINTA);r(x-2,y-8,5,8,'#5c2f5c');
    tri(x-15,y-35,5,8,'#b04adf','#7d2fae');tri(x+15,y-35,5,8,'#b04adf','#7d2fae');bandM(x-1,y-23,t,'#ffe14d');
    for(let i=0;i<5;i++){const a=t*2+i*1.26;r(x+Math.cos(a)*26-1,y-18+Math.sin(a)*8,3,3,i%2?'#ffe14d':'#fff')}}
  if(k===8){platos(x,y,'#f4fbff','#dff0fb','#8fb4d8');
    for(let i=0;i<7;i++){const c=['#ff5d6c','#ffa24a','#ffe14d','#6fe08a','#5ac8ff','#7a7aff','#c07aff'][i];for(let a=0;a<=20;a++){const an=Math.PI*(1-a/20),px=x-1+Math.cos(an)*(23-i),py=y-6-Math.sin(an)*(21-i);r(px,py,2,2,c)}}
    nubeB(x-26,y-6,.5,'#fff','#f4fbff','#c4def5');nubeB(x+8,y-4,.5,'#fff','#f4fbff','#c4def5');
    r(x-1,y-36,2,16,TINTA);r(x,y-35,1,14,'#fff');disco(x,y-38,4,TINTA);disco(x,y-38,3,'#ffe14d');r(x-9,y-30,18,2,'#ffe14d');
    if(Math.sin(t*4)>0){r(x+12,y-24,5,1,'#fff');r(x+14,y-26,1,5,'#fff')}if(Math.sin(t*3)>0){r(x-18,y-14,5,1,'#fff');r(x-16,y-16,1,5,'#fff')}}
}
const silC={};
function silueta(n,x,y){ // silueta negra del mapa bloqueado (sin recuadro)
  if(!silC[n]){const oc=document.createElement('canvas');oc.width=110;oc.height=110;const o=oc.getContext('2d'),g0=g,c0=cx;o.imageSmoothingEnabled=false;
    o.translate(55,70);g=o;cx=o;escena(n,0,0,0);g=g0;cx=c0;o.setTransform(1,0,0,1,0,0);o.globalCompositeOperation='source-in';o.fillStyle='#0d0824';o.fillRect(0,0,110,110);silC[n]=oc}
  g.globalAlpha=.92;g.drawImage(silC[n],Math.round(x-55),Math.round(y-70));g.globalAlpha=1;
}
function candado(x,y){const b=Math.round(Math.sin(reloj*2)*1);y+=b;
  r(x-7,y-1,14,12,TINTA);r(x-6,y,12,10,'#ffcf2e');r(x-6,y,12,2,'#fff0a0');r(x+3,y+2,3,8,'#d9a21a');r(x-6,y+8,12,2,'#d9a21a');
  r(x-6,y-9,12,9,TINTA);r(x-4,y-8,8,7,'#d6d9ea');r(x-2,y-6,4,6,'#1a1234');
  r(x-1,y+3,2,3,TINTA);r(x-.5,y+6,1,2,TINTA)}
function icoEstrella(x,y,on){const c=on?'#ffcf2e':'#2a2048',f=on?'#fff0a0':'#5a4f80';
  const px=[[3,0],[2,1],[3,1],[4,1],[0,2],[1,2],[2,2],[3,2],[4,2],[5,2],[6,2],[1,3],[2,3],[3,3],[4,3],[5,3],[2,4],[3,4],[4,4],[1,5],[2,5],[4,5],[5,5],[0,6],[1,6],[5,6],[6,6]];
  px.forEach(([a,b])=>r(x-3+a-1,y-3+b-1,3,3,TINTA));
  if(on)px.forEach(([a,b])=>r(x-3+a,y-3+b,1,1,c)),r(x-1,y-2,2,2,f);
  else{px.forEach(([a,b])=>r(x-3+a,y-3+b,1,1,'#7a70a8'));[[3,2],[2,3],[3,3],[4,3],[3,4],[2,2],[4,2],[2,4],[4,4]].forEach(([a,b])=>r(x-3+a,y-3+b,1,1,'#1b1236'))}}
function icoGema(x,y,on,gm){const l=on?gm[0]:'#5a4f80',b=on?gm[1]:'#1b1236',d=on?gm[2]:'#7a70a8';
  r(x-5,y-5,11,11,TINTA);r(x-4,y-6,9,13,TINTA);
  r(x-3,y-5,7,2,on?l:d);r(x-4,y-3,9,2,on?b:d);r(x-3,y-1,7,2,on?b:d);r(x-2,y+1,5,2,on?d:d);r(x-1,y+3,3,1,on?d:d);
  if(on){r(x-2,y-4,2,1,'#fff');r(x-3,y-2,1,1,'#fff')}else{r(x-3,y-4,7,1,d);r(x-3,y-3,1,2,d);r(x+3,y-3,1,2,d);r(x-2,y-1,1,2,d);r(x+2,y-1,1,2,d)}}
function placa(x,y,w,c1,c2){r(x-w/2,y,w,11,TINTA);r(x-w/2+1,y+1,w-2,9,c1);r(x-w/2+1,y+1,w-2,1,c2);r(x-w/2+1,y+9,w-2,1,'#00000040')}
function dibujarMapa(){
  mar();
  const t=reloj,n=nNodos();
  for(let k=0;k<n-1;k++){const abierto=abiertoNodo(k+1),pts=rutaPts(k);
    pts.forEach((p,i)=>{if(i%2===0){r(p[0]-1,p[1]-1,4,4,TINTA);r(p[0],p[1],2,2,abierto?'#ffe9a0':'#5f78a4')}else if(abierto)r(p[0],p[1]+1,1,1,'#c98a3a')});
    if(abierto){const q=pts[Math.floor((t*9+k*7)%pts.length)];r(q[0]-2,q[1]-2,6,6,'#ffffff55');r(q[0],q[1],2,2,'#fff')}}
  for(let k=0;k<n;k++){
    const [x,y]=NODOS[k],ab=abiertoNodo(k),sel=k===nodoSel,hov=k===nodoHover;
    const b=sel?-Math.abs(Math.sin(t*5))*2:Math.round(Math.sin(t*1.3+k)*1);
    if(ab)escena(k,x,y+b,t);else{silueta(k,x,y+b);candado(x,y-14+b)}
    if(sel||hov){for(let a=0;a<6.3;a+=.5){const px=x+Math.cos(a+t)*29,py=y+Math.sin(a+t)*15;r(px,py,2,2,'#ffcf2e')}}
    if(!ab)continue;
    const nm=NOMBRES[k].toUpperCase(),rn=RUTA[k],pw=nm.length*6+12;
    placa(x,y+15,pw,ab?(sel?'#b5772f':'#7b4c25'):'#3d3d58',ab?'#e0a35a':'#5c5c7a');
    tx(nm,x,y+24,ab?'#fff4d6':'#a9aec8',8);
    g.fillStyle='rgba(16,10,40,.72)';g.fillRect(x-35,y+28,70,11);
    if(rn.t==='m'){const kk=rn.k,so=starsMapa(kk),go=gemasMapa(kk),cc=ab?'#ffcf2e':'#8a90b0';
      icoEstrella(x-26,y+34,so===POR*3);tx(`${so}/${POR*3}`,x-11,y+37,cc,7);
      icoGema(x+8,y+34,go===POR,MUNDOS[kk].gem);tx(`${go}/${POR}`,x+24,y+37,cc,7)}
    else{const ix=rn.j?MACRO2_IDX:MACRO_IDX,ok=!!prog.m[ix]&&starsIdx(ix)===3,meta=rn.j?META2:META1;
      icoEstrella(x-14,y+34,ok);tx(prog.m[ix]?`${starsIdx(ix)}/3`:`${starsTot()}/${meta}`,x+6,y+37,ab?'#ffcf2e':'#8a90b0',7)}
  }
  const [mx,my]=NODOS[nodoSel],sal=Math.abs(Math.sin(t*4))*6;
  r(mx-4,my-34,9,2,'#00000044');pintaBola(g,mx,my-40-sal,6.2,prog.sel,[1,0,0,0],{ojos:1});
  // marco y cabecera
  g.fillStyle='rgba(10,6,40,.22)';g.fillRect(0,0,W,5);g.fillRect(0,H-5,W,5);g.fillRect(0,0,5,H);g.fillRect(W-5,0,5,H);
  r(0,0,W,2,TINTA);r(0,H-2,W,2,TINTA);r(0,0,2,H,TINTA);r(W-2,0,2,H,TINTA);
  r(W/2-72,2,144,19,TINTA);r(W/2-70,3,140,17,'#a56a32');r(W/2-70,3,140,2,'#e0a35a');r(W/2-70,18,140,2,'#00000040');
  r(W/2-82,6,12,12,TINTA);r(W/2-81,7,10,10,'#7b4c25');r(W/2+70,6,12,12,TINTA);r(W/2+71,7,10,10,'#7b4c25');
  tx('MAPA DEL MUNDO',W/2,15,'#fff4d6',9);
  r(W/2-40,22,80,11,TINTA);r(W/2-39,23,78,9,'#2a1d58');
  icoEstrella(W/2-30,28,false);tx(`${starsTot()}`,W/2-14,31,'#ffcf2e',8);icoGema(W/2+10,28,true,['#ffffff','#ff5d8f','#b01c4a']);tx(`${gemasTot()}`,W/2+28,31,'#ffcf2e',8);
}
function nodoEn(px,py){let m=-1,d=30;for(let k=0;k<nNodos();k++){const dd=Math.hypot(px-NODOS[k][0],py-NODOS[k][1]+8);if(dd<d){d=dd;m=k}}return m}
function abrirNodo(k){
  nodoSel=k;
  if(abiertoNodo(k)){panelMapa(k);sfx(520,.08,'square',780)}
  else{const rn=RUTA[k],m=rn.t==='m'?(rn.k===8?'Supera el Macronivel para abrir Cielo.':`Necesitas ★ ${necesarias(rn.k)} en total para abrir ${NOMBRES[k]} (tienes ${starsTot()}).`):`Este macronivel pide ★ ${rn.j?META2:META1} en total (tienes ${starsTot()}).`;
    $('pista').textContent=m;sfx(150,.15,'square',100)}
}
function clicMapa(px,py){const k=nodoEn(px,py);if(k>=0)abrirNodo(k)}
function moverMapa(px,py){nodoHover=nodoEn(px,py);cv.style.cursor=nodoHover>=0?'pointer':'default'}
function teclaMapa(e){
  const k=e.key,n=nNodos();
  if(k==='ArrowRight'||k==='ArrowDown'){nodoSel=(nodoSel+1)%n;e.preventDefault()}
  else if(k==='ArrowLeft'||k==='ArrowUp'){nodoSel=(nodoSel+n-1)%n;e.preventDefault()}
  else if(k==='Enter'||k===' '){e.preventDefault();abrirNodo(nodoSel)}
}

