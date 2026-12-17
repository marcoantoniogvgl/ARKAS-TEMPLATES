/* ===== estado, progreso, sonido y eventos ===== */
const $=id=>document.getElementById(id);
const capa=$('capa'),NMAPAS=9,POR=10,TOTAL=NMAPAS*POR,MACRO_IDX=TOTAL,MACRO2_IDX=TOTAL+1,META1=200,META2=250;
const NIVELES_ALL=[...NIVELES,...MACROS];
const RUTA=[0,1,2,3,4,5,6,7].map(k=>({t:'m',k})).concat([{t:'M',j:0},{t:'m',k:8},{t:'M',j:1}]);
const esMacro=i=>i>=TOTAL;
let idx=0,NIV=NIVELES_ALL[0],bola=nuevaBola(NIV),golpes=0,modo='mapa',anim=0,copia=null,tAt=0;
let arrastre=null,ang=0,fuerza=.45,teclado=false,parts=[],textos=[],escombros=[],temblor=0,botes={},trans=0,sacude=0;
let mudo=false,sinMusica=false,prog={m:{},g:{},s:0,sel:0,v:{}};
const vis={q:[1,0,0,0],ojos:1,espera:9};
try{const d=JSON.parse(localStorage.getItem('bolin3')||'null');if(d)prog=Object.assign(prog,d)}catch(e){}
const guardar=()=>{try{localStorage.setItem('bolin3',JSON.stringify(prog))}catch(e){}};
/* ---- progreso ---- */
const PARX=i=>(typeof PAR!=='undefined'&&PAR[i])||3;
const estrellasDe=(i,n)=>n<=PARX(i)?3:n<=PARX(i)+2?2:1;
const starsIdx=i=>prog.m[i]?estrellasDe(i,prog.m[i]):0;
const MAXEST=TOTAL*3;
const starsMapa=k=>{let s=0;for(let i=k*POR;i<k*POR+POR;i++)s+=starsIdx(i);return s};
const starsTot=()=>{let s=0;for(let k=0;k<NMAPAS;k++)s+=starsMapa(k);return s};
const gemasMapa=k=>{let s=0;for(let i=k*POR;i<k*POR+POR;i++)if(prog.g[i])s++;return s};
const gemasTot=()=>{let s=0;for(let k=0;k<NMAPAS;k++)s+=gemasMapa(k);return s};
const hechosMapa=k=>{let s=0;for(let i=k*POR;i<k*POR+POR;i++)if(prog.m[i])s++;return s};
const necesarias=k=>k===8?0:20*k;            // estrellas totales para abrir el mapa k (2 de media por nivel)
const mapaAbierto=k=>k===0||(k===8?!!prog.m[MACRO_IDX]:starsTot()>=necesarias(k));
const macroAbierto=j=>j===1?starsTot()>=META2:starsTot()>=META1;
const nivelAbierto=i=>i===MACRO_IDX?macroAbierto(0):i===MACRO2_IDX?macroAbierto(1):(i%POR===0?mapaAbierto(i/POR):!!prog.m[i-1]&&mapaAbierto(Math.floor(i/POR)));
const bolaAbierta=s=>s===0||gemasMapa(s-1)===POR;
const mapaDe=i=>Math.min(NMAPAS-1,Math.floor(i/POR));
const nodoDe=i=>i===MACRO_IDX?8:i===MACRO2_IDX?10:(mapaDe(i)===8?9:mapaDe(i));
const abiertoRuta=n=>{const r=RUTA[n];return r.t==='m'?mapaAbierto(r.k):macroAbierto(r.j)};
/* ---- sonido ---- */
let ac=null;
function audio(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}return ac}
function tonoA(f,dur,tipo='square',fin=f,cuando=0,vol=.06,mus){
  vol*=mus?prog.o.vm*1.25:prog.o.vs*1.25;
  if(!audio())return;
  const t=ac.currentTime+cuando,o=ac.createOscillator(),a=ac.createGain();
  o.type=tipo;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,fin),t+dur);
  a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(a).connect(ac.destination);o.start(t);o.stop(t+dur);
}
const sfx=(...a)=>{if(!mudo)tonoA(...a)};
const MELS=[[0,4,7,12,7,4,9,7,5,9,12,17,12,9,7,4,0,4,7,12,14,12,9,7,5,4,2,7,0,-1,0,-1],
 [0,-1,7,-1,12,-1,7,4,5,-1,9,-1,12,9,5,-1,3,-1,7,10,12,-1,10,7,5,7,3,-1,2,-1,0,-1],
 [0,3,7,3,0,3,8,7,5,8,12,8,5,8,12,15,14,12,8,7,3,7,8,12,7,3,2,3,0,-1,-1,-1],
 [12,-1,9,-1,7,-1,9,12,14,-1,12,-1,9,-1,7,-1,5,7,9,12,9,7,5,2,4,5,7,-1,0,-1,-1,-1]];
const MELM=[0,1,3,2,0,2,2,3,1],ONDA=['square','triangle','triangle','square','square','sawtooth','square','sine','triangle'];
let nota=0,tNota=0;
function musica(dt){
  if(sinMusica||!ac||ac.state!=='running')return;
  tNota-=dt;if(tNota>0)return;const m=(modo==='mapa'||modo==='titulo')?0:mundo;tNota=[.19,.21,.25,.21,.23,.17,.16,.27,.2][m];
  const base=[262,330,233,294,247,196,220,262,294][m],s=MELS[modo==='mapa'||modo==='titulo'?0:MELM[m]][nota%32];
  if(s!==-1)tonoA(base*2**(s/12),.14,ONDA[m],undefined,0,.016,1);
  if(nota%4===0)tonoA(base/2*2**([0,5,0,7][(nota>>3)%4]/12),.3,'triangle',undefined,0,.055,1);
  if(nota%2===1)tonoA(7000,.02,'square',undefined,0,.004,1);
  nota++;
}
/* ---- partículas ---- */
function chispas(x,y,color,n,s0=45,g=90){for(let i=0;i<n;i++){const a=Math.random()*7,s=12+Math.random()*s0;
  parts.push({x:OX+x*T,y:OY+y*T-(bola.z||0)*ALT,vx:Math.cos(a)*s,vy:Math.sin(a)*s-20,v:.4+Math.random()*.5,c:color,g})}}
function texto(x,y,txt,c='#fff'){textos.push({x:OX+x*T,y:OY+y*T-10,t:0,txt,c})}
function pistaNivel(){
  const txt=NIV.m.join(''),P=[];
  if(/[1234]/.test(txt))P.push('Las rampas suben a los bloques: lleva velocidad.');
  if(txt.includes('G'))P.push('Los bloques con diamante se alcanzan por rampa o con un muelle.');
  if(txt.includes('A'))P.push('La arena movediza te absorbe si pasas 3 s dentro.');
  if(txt.includes('C'))P.push('El suelo agrietado se rompe 2 s después de pisarlo.');
  if(txt.includes('F'))P.push('La lava quema.');
  if(txt.includes('J'))P.push('El muelle salta más cuanto más rápido llegues.');
  if(txt.includes('K'))P.push('El botón rojo abre las puertas.');
  if(txt.includes('P'))P.push('Los portales te teletransportan.');
  const w=NIV.v||[0,0];if(Math.hypot(w[0],w[1])>.05)P.push('El viento empuja la bola.');
  $('pista').textContent=(esMacro(idx)?'Macronivel. ':MUNDOS[mundo].n+'. ')+(P[0]?P.slice(0,2).join(' '):'Arrastra hacia atrás y suelta. También: flechas y espacio.');
}
function marcador(){
  $('hNivel').innerHTML=esMacro(idx)?'<b>★</b> '+NIV.n:`<b>${idx+1}</b> ${NIV.n}`;
  $('hGolpes').textContent=golpes;$('hPar').textContent=PARX(idx);
  $('hGemas').textContent=bola.gemas.size+' / '+buscar(NIV,'*').length;
  const w=NIV.v||[0,0],m=Math.hypot(w[0],w[1]);
  $('hViento').style.display=m>.05?'':'none';
  $('vFlecha').style.transform=`rotate(${Math.atan2(w[1],w[0])}rad)`;$('vFuerza').textContent=Math.round(m*3);
}
function cargar(i){
  $('hCh2').innerHTML='Golpes <b id="hGolpes">0</b> / par <b id="hPar">0</b>';
  idx=i;NIV=NIVELES_ALL[i];mundo=i===MACRO_IDX?7:i===MACRO2_IDX?8:mapaDe(i);deshacerOk=false;fallos=0;pistaT=null;pistaSug=null;bola=nuevaBola(NIV);golpes=0;parts=[];textos=[];escombros=[];botes={};arrastre=null;teclado=false;fuerza=.45;
  const h=buscar(NIV,'H')[0];ang=Math.atan2(h.y-bola.y,h.x-bola.x);vis.q=[1,0,0,0];vis.ojos=1;vis.espera=9;
  copia=clonar(bola);camX=camY=0;if(NIV.C>13||NIV.F>9)seguir(true);
  nieblaFondo();pistaNivel();marcador();
}
function seguir(duro){
  const mw=NIV.C*T+OX*2,mh=NIV.F*T+OY*2;
  if(mw<=W&&mh<=H){camX=camY=0;return}
  const bx=OX+bola.x*T-W/2,by=OY+bola.y*T-H/2,tx=Math.max(0,Math.min(mw-W,bx)),ty=Math.max(0,Math.min(mh-H,by));
  if(duro){camX=tx;camY=ty}else{camX+=(tx-camX)*.08;camY+=(ty-camY)*.08}
}
let intro=null;
function jugar(i){const entra=i<=MACRO2_IDX&&(i%POR===0||i>=TOTAL)&&(modo==='mapa'||(modo==='fin'&&i!==idx));
  cargar(i);modo='jugando';capa.hidden=true;trans=1;intro=entra?{t:-.35}:null;if(entra)sfx(330,.4,'triangle',660,.2,.06);sfx(440,.12,'square',880);ajustar();$('bReiniciar').disabled=false;['bBorrar'].forEach(x=>$(x).hidden=true);['bReiniciar','bDeshacer','bPista','bPelotas','bAjustes'].forEach(x=>$(x).hidden=false)}
function disparar(){
  if(modo!=='jugando'||bola.estado!=='quieta')return;
  copia=clonar(bola);golpear(bola,ang,fuerza);golpes++;marcador();deshacerOk=true;pistaT=null;pistaSug=null;prog.st.golpes++;vib(10+Math.round(fuerza*25));temblor=.06;
  sfx(180+fuerza*300,.1,'square',90);chispas(bola.x,bola.y,'#fff',8);for(let q=0;q<8;q++){const a=q*.785+ang+3.14,s=20+fuerza*40;parts.push({x:OX+bola.x*T,y:OY+bola.y*T,vx:Math.cos(a)*s,vy:Math.sin(a)*s*.6,v:.25,c:'#ffffffaa',g:0})}
}
function evento(e){
  if(e.k==='muro'){vib(6);sfx(220,.06,'triangle',140,0,.12);chispas(bola.x,bola.y,'#fff',3,20)}
  if(e.k==='boing'){sfx(300,.14,'square',900);botes[e.i+','+e.j]=.25;temblor=.15}
  if(e.k==='salto'){sfx(200,.35,'square',900+e.s*60);botes[e.i+','+e.j]=.4;chispas(e.i+.5,e.j+.5,'#ff9dba',10)}
  if(e.k==='aterriza'){sfx(140,.08,'triangle',70,0,.14);chispas(bola.x,bola.y,TEMAS[mundo].l,10,30);temblor=.1}
  if(e.k==='baja'){sfx(120,.07,'triangle',60,0,.1);chispas(bola.x,bola.y,TEMAS[mundo].l,5,25)}
  if(e.k==='turbo'){sfx(400,.2,'sawtooth',1400,0,.05);chispas(bola.x,bola.y,'#ff9f1c',16)}
  if(e.k==='llave'){[392,523,784].forEach((f,i)=>sfx(f,.1,'square',f,i*.07));temblor=.3}
  if(e.k==='gema'){vib([15,30,15]);sfx(988,.08);sfx(1319,.18,'square',1319,.08);chispas(e.x,e.y,MUNDOS[mundo].gem[1],18);chispas(e.x,e.y,'#fff',6);marcador()}
  if(e.k==='rompe'){sfx(120,.25,'sawtooth',40);
    for(let k=0;k<8;k++)escombros.push({x:OX+(e.i+.2+Math.random()*.6)*T,y:OY+(e.j+.2+Math.random()*.6)*T,vx:(Math.random()-.5)*50,vy:-30-Math.random()*40,t:0,c:['#dca25e','#9a6a3a','#6b3b25'][k%3],s:3+(k%3)*2});
    chispas(e.i+.5,e.j+.5,'#c98a4b',16,60)}
  if(e.k==='portal'){sfx(300,.2,'sine',1200,0,.12);chispas(bola.x,bola.y,'#c77dff',18)}
  if(e.k==='hunde'){anim=0;vib(60);fallos++;avisaAyuda();sfx(260,.7,'sawtooth',50,0,.08);texto(bola.x,bola.y-.4,'¡Glub!','#ffe19a')}
  if(e.k==='cae'){anim=0;vib(60);prog.st.caidas++;fallos++;avisaAyuda();{const bx=Math.floor(bola.x),by=Math.floor(bola.y);bola.detras=false;for(let q=1;q<=4;q++)if(celda(NIV,bx,by+q,bola)!=='.'){bola.detras=true;break}}sfx(900,.9,'triangle',70,0,.08)}
  if(e.k==='pincho'){anim=0;vib([50,30,50]);prog.st.caidas++;fallos++;avisaAyuda();temblor=.35;sfx(500,.3,'sawtooth',60,0,.1);
    const lava=e.f==='F';chispas(bola.x,bola.y,lava?'#ff7a1a':SKINS[prog.sel].p[0],26,70);if(lava){chispas(bola.x,bola.y,'#ffd24a',12,50,-60)}
    texto(bola.x,bola.y-.4,lava?'¡Ay! ¡Quema!':'¡Ay!','#ff9a9a')}
  if(e.k==='hoyo'){anim=0;vib([20,40,20,40,60]);bola.ex=bola.x;bola.ey=bola.y;bola.hvx=e.vx;bola.hvy=e.vy;sfx(300,.25,'triangle',120,0,.1)}
}

/* ===== dibujo de la partida, entrada, paneles y bucle ===== */
function aireTot(){return bola.aireTot||.5}
let bolaPos=[0,0];
function dibujaBolaJuego(){
  const x0=OX+bola.x*T,y0=OY+bola.y*T-2-bola.z*ALT;let x=x0,y=y0,esc=1,alto=0,alpha=1,sombra=true;
  const op={ojos:vis.ojos,mx:0,my:0};
  if(modo==='jugando'&&bola.estado==='quieta'&&vis.ojos>0){op.mx=Math.round(Math.cos(ang));op.my=Math.round(Math.sin(ang))}
  if(vis.ojos===1&&reloj%3.4<.12)op.ojos=0;
  if(bola.aire>0){const h=Math.sin(Math.PI*(1-bola.aire/aireTot()));alto=h*(10+aireTot()*30);esc=1+h*.3;y-=alto}
  if(bola.estado==='cayendo'){const a=anim,det=!!bola.detras;x+=bola.vx*a*10;y+=a*a*90+Math.max(-14,Math.min(14,bola.vy*a*8));esc=1-a*(det?.8:.6);op.ojos=1;op.susto=1;alpha=det?Math.max(0,1-a/.5):1-Math.max(0,(a-.6)/.4);sombra=false;
    if(a>.1)for(let k=0;k<4;k++)r(x-5+k*3,y-14-k*3-(reloj*80%10),1,6,'#ffffff90')}
  if(bola.estado==='pinchada'){if(anim>.28)return;op.susto=1;op.ojos=1;x+=Math.round(Math.sin(reloj*90)*1.5);esc=1+anim*.5}
  if(bola.estado==='hundida'){op.hund=.5+.5*Math.min(1,anim);op.ojos=1;op.susto=1;sombra=false;y+=anim*2}
  else if(bola.arena>0&&bola.estado!=='cayendo'){op.hund=Math.min(.6,bola.arena/3*.6);if(bola.arena>1.5)op.susto=1}
  if(bola.estado==='hoyo'){
    const h=buscar(NIV,'H')[0],hx=OX+h.x*T,hy=OY+h.y*T-2,ex=OX+bola.ex*T,ey=OY+bola.ey*T-2,p=Math.min(1,anim/.42),e=1-(1-p)*(1-p);
    x=ex+(hx-ex)*e;y=ey+(hy-ey)*e;
    const s=Math.max(0,(anim-.3)/.7),caida=s*s;y+=caida*20;esc=1-caida*.28;op.clipY=hy+5;sombra=false;op.ojos=.5;
    if(s>=1)return}
  if(bola.estado==='rodando')op.ojos=0;
  if(bola.estado==='quieta'&&bola.crack.get(Math.floor(bola.y)*NIV.C+Math.floor(bola.x))>.8)op.susto=1;
  const rad=6.2*esc;if(rad<1.2)return;
  bolaPos=[x,y];
  g.globalAlpha=alpha;
  if(sombra)r(x-5,OY+bola.y*T-2-bola.z*ALT+6,11,3,'#00000045');
  pintaBola(g,x,y,rad,prog.sel,vis.q,op);
  g.globalAlpha=1;
  if(op.hund!==undefined){ // montoncito de arena alrededor
    const by=Math.round(y+rad*(1-2*op.hund));for(let k=-7;k<=7;k++)r(x+k,by-Math.max(0,3-Math.abs(k)>>1),1,2+(k%2),'#d2ac56');r(x-8,by+1,17,1,'#8a6a30')}
}
const PART_V=[['#ff9ec0','#ffffff','#ffe14d'],['#fff4d6','#f7e3a1','#3fb25a'],['#ffffff','#dff6ff','#bfe8ff'],['#ffe19a','#f0c46a','#fff2c0'],['#5cd06a','#d6ff6e','#2f9a52'],['#ffb05a','#ff7a1a','#ffffff'],['#e0e8ee','#ffffff','#ffd76a'],['#b388ff','#ffffff','#5fd0c0'],['#ffffff','#fff6b8','#ffe14d']];
function vientoFx(){
  const w=NIV.v||[0,0],m=Math.hypot(w[0],w[1]);if(m<.05)return;
  const ux=w[0]/m,uy=w[1]/m,px=-uy,py=ux,vw=W+80,vh=H+80,pal=PART_V[mundo];
  // rachas: cintas onduladas que aparecen, avanzan y se desvanecen
  const nr=3+Math.round(m*5);
  for(let i=0;i<nr;i++){
    const per=2.6+azar(i+1)*2.4,t=((reloj+azar(i+9)*per)%per)/per,al=Math.sin(Math.PI*t);
    const sx=azar(i+20)*W-ux*60,sy=azar(i+40)*H-uy*60,rec=(110+m*70)*t-20,largo=18+m*22;
    g.globalAlpha=al*.7;
    for(let k=0;k<largo;k+=2){
      const d=rec-k,off=Math.sin(d*.09+i*3)*(4+m*3)*(1-k/largo*.4);
      r(sx+ux*d+px*off,sy+uy*d+py*off,2,1,k<4?'#ffffff':'#e8f6ff');
    }
    g.globalAlpha=1;
  }
  // partículas del paisaje arrastradas por el viento
  const np=8+Math.round(m*16);
  for(let i=0;i<np;i++){
    const sp=26+m*40+azar(i+5)*20,t=reloj*sp+azar(i)*vw*2,
      lx=((azar(i+60)*vw+ux*t)%vw+vw)%vw-40,ly=((azar(i+80)*vh+uy*t+Math.sin(reloj*2.2+i)*10)%vh+vh)%vh-40;
    const px2=lx+px*Math.sin(reloj*3+i)*4,c=pal[i%3];
    if(mundo===2)r(px2,ly,2,2,c);
    else if(mundo===5){r(px2,ly,2,2,c);if(i%3===0)r(px2-ux*2,ly-uy*2,1,1,'#ff7a1a')}
    else if(mundo===3||mundo===1)r(px2,ly,2,1,c);
    else{const sw=Math.floor(reloj*8+i)%2;r(px2,ly,3,sw?1:2,c);r(px2+1,ly,1,1,'#00000022')}
  }
}
function guia(){
  if(modo!=='jugando'||bola.estado!=='quieta'||!(arrastre||teclado)||fuerza<.08)return;
  const x=OX+bola.x*T,y=OY+bola.y*T-2-bola.z*ALT,largo=14+fuerza*64;
  const color=fuerza<.45?'#fff':fuerza<.75?'#ffcf2e':'#ff4757';
  for(let d=13+(reloj*18)%8;d<=largo;d+=8){const px=x+Math.cos(ang)*d,py=y+Math.sin(ang)*d;disco(px,py,3,TINTA);disco(px,py,2,color)}
  const bx=x-18,by=y>camY+34?y-22:y+13;
  r(bx,by,36,7,TINTA);r(bx+2,by+2,Math.round(32*fuerza),3,color);
}
function caeBola(fc,i0,i1,j1){ // bola cayendo al vacío: delante de lo que queda al norte, detrás de los suelos que quedan al sur
  dibujaBolaJuego();
  const bx=bolaPos[0],by=bolaPos[1];
  g.save();g.beginPath();g.rect(bx-11,by-36,22,50);g.clip();
  for(let k=fc+1;k<=j1;k++)for(let i=i0;i<=i1;i++){const px=OX+i*T;if(px<bx+12&&px+T>bx-12)suelo(NIV,i,k)}
  g.restore();
}
function dibujar(){
  g.setTransform(1,0,0,1,0,0);etq.length=0;
  if(modo==='titulo'){dibujaTitulo(COVER_MODE);pintaEtiquetas();return}
  if(modo==='mapa'){dibujarMapa();pintaEtiquetas();return}
  if(modo==='gloria'&&gl){dibujaGloria(gl.dt||.016);pintaEtiquetas();return}
  if(modo==='premio'&&pr){dibujaPremio();pintaEtiquetas();return}
  fondo();seguir();
  const sh=temblor>0?[Math.round(Math.random()*4-2),Math.round(Math.random()*4-2)]:[0,0];
  g.setTransform(1,0,0,1,-Math.round(camX)+sh[0],-Math.round(camY)+sh[1]);
  const C=NIV.C,F=NIV.F,i0=Math.max(0,Math.floor((camX-OX)/T)-1),i1=Math.min(C-1,Math.floor((camX+W-OX)/T)+1),j0=Math.max(0,Math.floor((camY-OY)/T)-1),j1=Math.min(F-1,Math.floor((camY+H-OY)/T)+2);
  const caer=bola.estado==='cayendo'&&!(bola.aire>0),filaC=Math.max(j0,Math.min(j1,Math.floor(bola.y)));
  const it=intro?intro.t:99,ofs=(i,j)=>{if(!intro)return 0;const d=(it-(i*.035+j*.05))/.45;return d>=1?0:d<=0?-1:Math.pow(1-d,2)};
  const wrap=(i,j,fn)=>{const o=ofs(i,j);if(o===0)return fn();if(o<0)return;g.save();g.globalAlpha=1-o;g.translate(0,Math.round(o*80));fn();g.restore()};
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)wrap(i,j,()=>suelo(NIV,i,j));
  buscar(NIV,'P').forEach(p=>wrap(Math.floor(p.x),Math.floor(p.y),()=>{portal(p,'#c77dff','#4b1787');if(prog.o.dalt)tx('1',OX+p.x*T-camX,OY+p.y*T-camY+4,'#fff',11)}));
  buscar(NIV,'Q').forEach(p=>wrap(Math.floor(p.x),Math.floor(p.y),()=>{portal(p,'#3ee6a8','#0d5c52');if(prog.o.dalt)tx('2',OX+p.x*T-camX,OY+p.y*T-camY+4,'#fff',11)}));
  const h=buscar(NIV,'H')[0],w=NIV.v||[0,0],flota=bola.aire>0;
  const fila=Math.max(0,Math.min(F-1,Math.floor(bola.y+(bola.z>.02?bola.z*.99:0))));
  const gems=buscar(NIV,'*');
  for(let j=j0;j<=j1;j++){
    for(let i=i0;i<=i1;i++)wrap(i,j,()=>rampaFila(NIV,i,j));
    for(let i=i0;i<=i1;i++){const t=celda(NIV,i,j,bola);wrap(i,j,()=>{
      if(t==='W'||t==='G')muro(NIV,i,j);else if(t==='D')muro(NIV,i,j,true);else if(t==='B')rebotador(i,j)})}
    gems.forEach(q=>{if(Math.floor(q.y)===j&&!bola.gemas.has(q.k))wrap(Math.floor(q.x),j,()=>gema(q.x,q.y,!!q.alto))});
    if(Math.floor(h.y)===j)wrap(Math.floor(h.x),j,()=>bandera(h,w,bola.estado==='hoyo'&&anim>.3||sacude>0));
    if(j===fila&&!flota&&!caer&&it>1.05)dibujaBolaJuego();
    if(caer&&j===filaC)caeBola(filaC,i0,i1,j1);
  }
  if(flota&&it>1.05)dibujaBolaJuego();
  for(const e of escombros){r(e.x,e.y,e.s,e.s,e.c)}
  for(const p of parts)r(p.x,p.y,2,2,p.c);
  guia();dibujaPista();vientoFx();
  for(const t of textos)etq.push({s:t.txt,x:t.x-camX,y:t.y-t.t*18-camY,c:t.c,sz:8});
  g.setTransform(1,0,0,1,0,0);
  if(trans>0){for(let j=0;j<11;j++)for(let i=0;i<14;i++){const s=Math.max(0,Math.min(24,Math.round((trans*2-(i+j)/23)*24)));if(s)r(i*24+12-s/2,j*24+12-s/2,s,s,TINTA)}}
  if(intro&&intro.t>0){const p=Math.min(1,intro.t/.45),q=intro.t>1.45?Math.max(0,1-(intro.t-1.45)/.35):1,yy=Math.round(30-(1-p)*40);
    if(q>0){g.globalAlpha=q;r(W/2-80,yy-14,160,34,TINTA);r(W/2-78,yy-12,156,30,'#2a1d58');r(W/2-78,yy-12,156,2,'#ffcf2e');r(W/2-78,yy+16,156,2,'#ffcf2e');g.globalAlpha=1;
      tx(MUNDOS[mundo].n.toUpperCase(),W/2,yy+3,'#ffcf2e',13);tx(`PAISAJE ${mundo+1} DE ${NMAPAS}`,W/2,yy+14,'#fff4d6',7)}}
  pintaEtiquetas();
}
/* ---- animación de la pelota ---- */
function animaBola(dt){
  const v=Math.hypot(bola.vx,bola.vy);
  if(bola.estado==='rodando'&&v>.05){
    const th=Math.min(.6,v*dt/.2),ax=-bola.vy/v,ay=bola.vx/v,s=Math.sin(th/2);
    vis.q=qNorm(qMul([Math.cos(th/2),ax*s,ay*s,0],vis.q));vis.ojos=0;vis.espera=0;
    if(v>5&&bola.aire<=0&&Math.random()<dt*40)parts.push({x:OX+bola.x*T,y:OY+bola.y*T+2-bola.z*ALT,vx:0,vy:0,v:.25,c:SKINS[prog.sel].p[0],g:0});
  }else if(bola.estado==='hoyo'&&bola.hvx!==undefined){
    const hv=Math.hypot(bola.hvx,bola.hvy)*Math.max(0,1-anim/.45);
    if(hv>.05){const th=Math.min(.6,hv*dt/.2),ax=-bola.hvy/Math.hypot(bola.hvx,bola.hvy),ay=bola.hvx/Math.hypot(bola.hvx,bola.hvy),sn=Math.sin(th/2);vis.q=qNorm(qMul([Math.cos(th/2),ax*sn,ay*sn,0],vis.q))}vis.ojos=.5
  }else if(bola.estado==='cayendo'){
    const th=dt*10;vis.q=qNorm(qMul([Math.cos(th/2),0,0,Math.sin(th/2)],vis.q));vis.ojos=0}
  else if(bola.estado==='quieta'){
    if(vis.q[0]<0)vis.q=vis.q.map(a=>-a);
    const k=Math.min(1,dt*7);vis.q=qNorm([vis.q[0]+(1-vis.q[0])*k,vis.q[1]*(1-k),vis.q[2]*(1-k),vis.q[3]*(1-k)]);
    if(vis.q[0]>.998){vis.q=[1,0,0,0];vis.espera+=dt;const e=vis.espera;vis.ojos=e<.15?0:e<.28?.5:e<.4?0:e<.5?.5:1}
    else{vis.ojos=0;vis.espera=0}
  }
}
function reaparecer(){
  deshacerOk=false;golpes++;const c=clonar(copia);Object.assign(bola,c,{vx:0,vy:0,vz:0,z:0,aire:0,sobre:-1,arena:0,estado:'quieta',t:0});
  copia=clonar(bola);vis.q=[1,0,0,0];vis.espera=0;marcador();
  texto(bola.x,bola.y-.2,'+1 golpe','#ffcf2e');chispas(bola.x,bola.y,'#fff',12);sfx(520,.12,'square',780);
}
function completar(){
  prog.st.niveles++;if(golpes===1)prog.st.hoyos1++;
  modo='fin';const par=PARX(idx),e=estrellasDe(idx,golpes),k=mapaDe(idx);
  const antesBola=idx<TOTAL?gemasMapa(k)===POR:false,antes=prog.m[idx],hechoAntes=idx<TOTAL&&hechosMapa(k)===POR;
  prog.m[idx]=Math.min(prog.m[idx]||99,golpes);
  if(bola.gemas.size>=buscar(NIV,'*').length&&buscar(NIV,'*').length)prog.g[idx]=1;
  const nuevaBolaK=idx<TOTAL&&!antesBola&&gemasMapa(k)===POR;
  const hecho=idx<TOTAL&&hechosMapa(k)===POR;
  guardar();marcador();
  if(idx<TOTAL&&hecho&&(!hechoAntes||nuevaBolaK)){irMapa(nodoDe(idx));
    if(nuevaBolaK){empiezaPremio(k,e);return}
    panelFinMapa(k,e);sfx(659,.15);[784,988,1175].forEach((f,i)=>sfx(f,.2,'square',f,.12+i*.1));return}
  const titulo=golpes===1?'¡Hoyo en uno!':golpes<par?'¡Genial!':golpes===par?'¡En el par!':'¡Dentro!';
  const sig=idx<MACRO_IDX&&idx%POR!==POR-1?idx+1:-1,tg=buscar(NIV,'*').length,gg=bola.gemas.size;
  let extra='';
  if(nuevaBolaK)extra+=`<div class="premio"><img src="${miniBola(k+1)}" alt=""><p>¡Pelota ${SKINS[k+1].n} desbloqueada!<br>Elígela en «Pelotas».</p></div>`;
  if(hecho&&k<7)extra+=`<p>${mapaAbierto(k+1)?'¡Nuevo paisaje abierto!':'Para abrir '+MUNDOS[k+1].n+' necesitas ★ '+starsTot()+' / '+necesarias(k+1)}</p>`;
  if(hecho&&k===7)extra+=`<p>${macroAbierto(0)?'¡Macronivel desbloqueado!':'Macronivel: ★ '+starsTot()+' / '+META1}</p>`;
  if(hecho&&k===8)extra+=`<p>${macroAbierto(1)?'¡Macronivel final desbloqueado!':'Macronivel final: ★ '+starsTot()+' / '+META2}</p>`;
  if(idx===MACRO_IDX)extra+='<p>¡Macronivel superado! Se ha abierto el paisaje Cielo.</p>'+botonSig(8);
  if(idx===MACRO2_IDX)extra+='<p>¡Has completado el juego!</p>';
  const html=`<h2>${titulo}</h2><div class="estrellas">${'★'.repeat(e)}${'☆'.repeat(3-e)}</div>
  <p>${golpes} golpe${golpes>1?'s':''} · par ${par} · récord ${prog.m[idx]}<br><br>${tg?(gg>=tg?'◆ Diamante conseguido':'◇ Te dejaste el diamante'):''}</p>${extra}
  <div class="fila"><button data-ir="${idx}">Repetir</button><button class="rosa" data-mapa="${nodoDe(idx)}">Mapa</button>
  ${sig>=0&&nivelAbierto(sig)?`<button class="verde" data-ir="${sig}">Siguiente</button>`:''}</div>`;
  if(idx===MACRO2_IDX){finPendiente=html;empiezaGloria();return}
  mostrar(html);sfx(659,.15);
}
/* ---- siguiente paisaje, con botón ambientado ---- */
const PAL=[['#b6f56a','#5fbf4f','#2e6b2a'],['#fff0b8','#f0c46a','#a0693a'],['#f4fbff','#9fd0f5','#4a79b8'],['#ffd98a','#e7a04a','#9a4a24'],['#7be07a','#2f9a52','#145a30'],['#ffb04a','#e0561a','#5a1a14'],['#d6dde8','#8b97a8','#3d4258'],['#c9a8ff','#7a4fd9','#2a1b6b'],['#ffe27a','#f0b84a','#a8741a'],['#e8f6ff','#8fd0ff','#3b7fc4'],['#ffc4e2','#f08ab8','#7a2a5c']];
function botonSig(n){
  const s=n+1;if(s>=RUTA.length||!abiertoRuta(s))return '';
  const r=RUTA[s],ir=r.t==='m'?r.k*POR:(r.j?MACRO2_IDX:MACRO_IDX),p=PAL[s];
  return `<button class="ir" data-ir="${ir}" style="--a:${p[0]};--b:${p[1]};--c:${p[2]}">Ir a ${NOMBRES[s]}</button>`;
}
/* ---- pelota conseguida ---- */
let pr=null,prE=3;
function empiezaPremio(k,e){modo='premio';prE=e;capa.hidden=true;pr={t:0,k,sp:[...Array(40)].map((_,i)=>({a:i/40*6.283,v:30+(i%5)*14,v0:0}))};
  [659,784,988,1319,1568].forEach((f,i)=>sfx(f,.25,'square',f,i*.12,.08))}
function cierraPremio(){const k=pr.k;pr=null;modo='mapa';panelFinMapa(k,prE);}
function dibujaPremio(){
  const P=pr,t=P.t,gm=MUNDOS[P.k].gem,cx=W/2,cy=118;
  for(let y=0;y<H;y+=4){const f=y/H;r(0,y,W,4,`rgb(${Math.round(16+22*f)},${Math.round(8+12*f)},${Math.round(52+48*f)})`)}
  g.save();g.translate(cx,cy);g.rotate(t*.5);
  for(let i=0;i<14;i++){g.rotate(6.283/14);g.fillStyle=i%2?gm[1]+'30':gm[0]+'1c';g.beginPath();g.moveTo(0,0);g.lineTo(240,-20);g.lineTo(240,20);g.closePath();g.fill()}
  g.restore();
  for(let i=0;i<40;i++)if(Math.sin(t*3+i*5)>-.3)r(azar(i)*W,azar(i+50)*H,1+(i%3===0),1,'#fff');
  // explosión de chispas
  for(const s of P.sp){const d=Math.min(t,1.6),px=cx+Math.cos(s.a)*s.v*d*2.2,py=cy+Math.sin(s.a)*s.v*d*1.5+d*d*18;if(d<1.6){g.globalAlpha=1-d/1.6;r(px,py,2,2,gm[0]);r(px+1,py,1,1,'#fff');g.globalAlpha=1}}
  // pelota
  const sub=Math.min(1,t/.7),esc=1-Math.pow(1-sub,3),bob=Math.round(Math.abs(Math.sin(t*3.2))*12*Math.min(1,Math.max(0,t-.6))),an=t*2.4;
  r(cx-22,cy+38,44,4,'#00000055');
  pintaBola(g,cx,cy-bob,Math.round(10+22*esc),P.k+1,[Math.cos(an/2),0,Math.sin(an/2),0],{ojos:t>1.2?1:0});
  for(let i=0;i<6;i++){const a=t*1.6+i*1.05,rx=cx+Math.cos(a)*48,ry=cy-4+Math.sin(a)*22;r(rx-2,ry,5,1,gm[0]);r(rx,ry-2,1,5,gm[0])}
  if(t>.5){tx('¡PELOTA CONSEGUIDA!',W/2,34,Math.sin(t*7)>0?'#ffcf2e':'#fff4d6',13)}
  if(t>1)tx(SKINS[P.k+1].n.toUpperCase(),W/2,190,gm[1],14);
  if(t>1.3)tx(`Has completado los 10 diamantes de ${MUNDOS[P.k].n}`,W/2,208,'#fff4d6',7);
  if(t>1.8&&Math.sin(t*5)>-.3)tx('Toca para continuar',W/2,H-10,'#fff',8);
}
function panelBorrar(){mostrar(`<h2>¿Reiniciar el proceso?</h2><p>Se borrarán todas tus estrellas, diamantes, récords y pelotas conseguidas.<br><b>No se puede deshacer.</b></p>
  <div class="fila"><button class="rojo" data-borrar>Sí, borrar todo</button><button class="verde" data-cerrar>Cancelar</button></div>`)}
/* ---- ventana de paisaje completado ---- */
function panelFinMapa(k,e){
  const gm=gemasMapa(k),ok=gm===POR,falta=POR-gm,pct=Math.round(falta/POR*100),m=MUNDOS[k],sk=SKINS[k+1];
  let sig='';
  if(k<7)sig=mapaAbierto(k+1)?`¡Nuevo paisaje abierto: ${MUNDOS[k+1].n}!`:`Para abrir ${MUNDOS[k+1].n} necesitas ★ ${starsTot()} / ${necesarias(k+1)}`;
  else if(k===7)sig=macroAbierto(0)?'¡Macronivel desbloqueado!':`Macronivel: ★ ${starsTot()} / ${META1}`;
  else sig=macroAbierto(1)?'¡Macronivel final desbloqueado!':`Macronivel final: ★ ${starsTot()} / ${META2}`;
  mostrar(`<h2>¡${m.n} completado!</h2><div class="estrellas">${'★'.repeat(e)}${'☆'.repeat(3-e)}</div>
  <p>Último nivel: ${golpes} golpe${golpes>1?'s':''} · par ${PARX(idx)}<br>Paisaje: ★ ${starsMapa(k)} / ${POR*3} · ◆ ${gm} / ${POR}</p>
  <div class="premio nueva ${ok?'ok':''}"><img src="${miniBola(k+1)}" alt="" style="${ok?'':'filter:grayscale(1) brightness(.55)'}">
  <p>${ok?`¡Has conseguido la pelota <b>${sk.n}</b>!<br>Ya puedes elegirla.`:`Te falta el <b>${pct}%</b> para conseguir la pelota <b>${sk.n}</b>.<br>Faltan ${falta} diamante${falta>1?'s':''} de ${POR}.`}</p></div>
  <div class="barra" title="Diamantes"><i style="width:${gm/POR*100}%;background:${m.gem[1]}"></i><span>${gm * 10}%</span></div>
  <p>${sig}</p>
  <div class="fila">${ok?'<button class="azul" data-pelotas data-nueva="1">Ver pelotas</button>':''}<button class="verde" data-cerrar>Seguir</button></div>
  <div class="fila">${botonSig(nodoDe(k*POR))}</div>`);
}
/* ---- animación final ---- */
let finPendiente='',gl=null;
function empiezaGloria(){
  modo='gloria';capa.hidden=true;$('bBorrar').hidden=true;
  gl={t:0,fw:[],ch:[],conf:[...Array(150)].map((_,i)=>({x:Math.random()*W,y:-Math.random()*H,vy:25+Math.random()*40,ph:Math.random()*6,c:['#ff5d8f','#ffcf2e','#6ee05a','#4cc9f0','#b388ff','#fff'][i%6],s:2+(i%3)})),sig:0,lan:0};
  [523,659,784,1047,784,1047,1319].forEach((f,i)=>sfx(f,.22,'square',f,i*.14,.07));
}
function cierraGloria(){modo='fin';gl=null;mostrar(finPendiente)}
function dibujaGloria(dt){
  const G=gl,t=G.t;
  for(let y=0;y<H;y+=4){const f=y/H;r(0,y,W,4,`rgb(${Math.round(12+40*f)},${Math.round(6+14*f)},${Math.round(38+70*f)})`)}
  for(let i=0;i<60;i++)if(Math.sin(t*3+i*5)>-.4)r(azar(i)*W,azar(i+99)*H*.8,1+(i%3===0),1,'#fff');
  // cohetes y fuegos artificiales
  G.lan-=dt;if(G.lan<=0){G.lan=.35+Math.random()*.4;G.ch.push({x:50+Math.random()*236,y:H,ty:30+Math.random()*90,c:['#ff5d8f','#ffcf2e','#6ee05a','#4cc9f0','#b388ff'][Math.floor(Math.random()*5)]})}
  for(const c of G.ch){c.y-=190*dt;r(c.x,c.y,2,6,'#fff');r(c.x,c.y+6,2,4,'#ffcf2e');
    if(c.y<=c.ty){c.hecho=1;const n=34;for(let k=0;k<n;k++){const a=k/n*6.283,s=(k%2?60:95)*(.7+Math.random()*.3);G.fw.push({x:c.x,y:c.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,v:1.1+Math.random()*.5,c:k%3?c.c:'#fff'})}sfx(120+Math.random()*80,.4,'sawtooth',40,0,.05)}}
  G.ch=G.ch.filter(c=>!c.hecho);
  for(const p of G.fw){p.v-=dt;p.vy+=70*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;if(p.v>0){g.globalAlpha=Math.min(1,p.v*1.5);r(p.x,p.y,2,2,p.c);r(p.x-p.vx*.03,p.y-p.vy*.03,1,1,p.c);g.globalAlpha=1}}
  G.fw=G.fw.filter(p=>p.v>0);
  // trofeo
  const sub=Math.min(1,t/1.6),e=1-Math.pow(1-sub,3),cx=W/2,cy=Math.round(H+30-e*(H-150));
  r(cx-26,cy+40,52,6,TINTA);r(cx-24,cy+41,48,4,'#a8741a');r(cx-14,cy+28,28,12,TINTA);r(cx-12,cy+29,24,10,'#e0a82a');
  r(cx-4,cy+14,8,16,TINTA);r(cx-3,cy+15,6,14,'#ffd24a');
  r(cx-22,cy-26,44,42,TINTA);r(cx-20,cy-25,40,38,'#ffd24a');r(cx-20,cy-25,10,38,'#fff0a0');r(cx+12,cy-25,8,38,'#e0a82a');
  r(cx-14,cy+13,28,4,TINTA);r(cx-12,cy+13,24,2,'#e0a82a');
  r(cx-30,cy-20,10,4,TINTA);r(cx-30,cy-20,4,18,TINTA);r(cx-28,cy-18,2,14,'#ffd24a');r(cx+20,cy-20,10,4,TINTA);r(cx+26,cy-20,4,18,TINTA);r(cx+26,cy-18,2,14,'#ffd24a');
  for(let i=0;i<5;i++)r(cx-8+i*4-1,cy-14+Math.abs(2-i)*3,4,4,'#fff6c0');
  const br=((t*.8)%1)*70-15;if(sub>=1)for(let k=0;k<4;k++)r(cx-22+br+k,cy-25,2,38,'rgba(255,255,255,.55)');
  // pelota saltando
  const bx=cx+60,by=Math.round(200-Math.abs(Math.sin(t*4))*26*Math.min(1,Math.max(0,t-1.2)));
  r(bx-6,203,12,2,'#00000055');pintaBola(g,bx,by,9,prog.sel,[1,0,0,0],{ojos:1});
  const bx2=cx-60,by2=Math.round(200-Math.abs(Math.cos(t*4))*26*Math.min(1,Math.max(0,t-1.2)));
  r(bx2-6,203,12,2,'#00000055');pintaBola(g,bx2,by2,9,prog.sel,[1,0,0,0],{ojos:1});
  // confeti
  for(const c of G.conf){c.y+=c.vy*dt;c.x+=Math.sin(t*2+c.ph)*18*dt;if(c.y>H){c.y=-4;c.x=Math.random()*W}r(c.x,c.y,c.s,Math.abs(Math.sin(t*5+c.ph))*c.s+1,c.c)}
  // textos
  if(t>.8){const pul=Math.sin(t*6)>0?'#ffcf2e':'#fff4d6';tx('¡FELICIDADES!',W/2,38,pul,16)}
  if(t>1.6)tx('Has completado Mini Golf',W/2,56,'#fff4d6',8);
  if(t>2.2)tx(`★ ${starsTot()} / ${MAXEST}     ◆ ${gemasTot()} / ${TOTAL}`,W/2,72,'#ffcf2e',8);
  if(t>3.5&&Math.sin(t*5)>-.3)tx('Toca para continuar',W/2,H-10,'#fff',8);
}
/* ---- paneles ---- */
function mostrar(html){capa.innerHTML=`<div class="caja" role="dialog">${html}</div>`;capa.hidden=false}
function panelMapa(k){
  const rn=RUTA[k];
  if(rn.t==='M'){ // macronivel
    const j=rn.j,ix=j?MACRO2_IDX:MACRO_IDX,meta=j?META2:META1,ab=macroAbierto(j);
    mostrar(`<h2>${NIVELES_ALL[ix].n}</h2><p>${ab?(j?'El recorrido definitivo, de pradera a cielo.':'Un recorrido enorme por los paisajes.'):'Consigue ★ '+starsTot()+' / '+meta+' para jugarlo.'}</p>
    <p>${prog.m[ix]?'Récord: '+prog.m[ix]+' golpes · '+'★'.repeat(starsIdx(ix)):''}</p>
    <div class="fila"><button class="verde" data-ir="${ix}" ${ab?'':'disabled'}>¡Jugar!</button><button class="rosa" data-cerrar>Volver</button></div>`);return}
  k=rn.k;
  const gm=MUNDOS[k].gem,gi=[...Array(POR)].map((_,i)=>`<i style="background:${prog.g[k*POR+i]?gm[1]:'transparent'};border-color:${prog.g[k*POR+i]?gm[2]:'#1b1030'}"></i>`).join('');
  const lv=[...Array(POR)].map((_,i)=>{const n=k*POR+i,s=starsIdx(n);
    return `<button class="${prog.m[n]?'verde':''}" data-ir="${n}" ${nivelAbierto(n)?'':'disabled'}><span>${i+1}</span><small>${s?'★'.repeat(s)+(prog.g[n]?'◆':''):'·'}</small></button>`}).join('');
  const ok=gemasMapa(k)===POR;
  mostrar(`<h2>${MUNDOS[k].n}</h2><div class="gemas" title="Diamantes">${gi}</div>
  <div class="premio"><img src="${miniBola(k+1)}" alt="" style="${ok?'':'filter:grayscale(1) brightness(.6)'}"><p>${ok?'Pelota '+MUNDOS[k].n+' conseguida':'Consigue los 10 diamantes para ganar la pelota '+MUNDOS[k].n}</p></div>
  <div class="niveles">${lv}</div>
  <p>★ ${starsMapa(k)} / ${POR*3} · ${k<7?'siguiente paisaje: ★ '+starsTot()+' / '+necesarias(k+1):k===7?'macronivel: ★ '+starsTot()+' / '+META1:'macronivel final: ★ '+starsTot()+' / '+META2}</p>
  <div class="fila">${botonSig(nodoDe(k*POR))}</div>
  <button class="rosa" data-cerrar>Volver al mapa</button>`);
}
function panelPelotas(nueva){
  const b=SKINS.map((s,i)=>`<button class="${i===prog.sel?'sel':''}" data-skin="${i}" ${bolaAbierta(i)?'':'disabled'}><img src="${miniBola(i)}" alt=""><span>${s.n}</span></button>`).join('');
  mostrar(`<h2>Pelotas</h2><p>${nueva?'¡Tu pelota nueva está marcada! Pulsa para equiparla.':'Consigue los 10 diamantes de un paisaje para ganar su pelota.'}</p><div class="pelotas">${b}</div><button class="rosa" data-cerrar>Cerrar</button>`);
}
capa.addEventListener('input',e=>{const r=e.target.dataset&&e.target.dataset.rng;if(!r)return;prog.o[r]=+e.target.value/100;guardar();if(r==='vs')sfx(660,.08)});
capa.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;audio();
  if(d.ir!==undefined)jugar(+d.ir);
  else if(d.pelotas!==undefined)panelPelotas(!!d.nueva);
  else if(d.borrar!==undefined){prog={m:{},g:{},s:0,sel:0,v:{}};try{localStorage.removeItem('bolin3')}catch(e){}guardar();nodoSel=0;irMapa(0);$('pista').textContent='Progreso reiniciado. ¡A empezar de nuevo!';sfx(300,.3,'square',120)}
  else if(d.nodo!==undefined){irMapa(+d.nodo);panelMapa(+d.nodo)}
  else if(d.tog!==undefined){const o=prog.o,k=d.tog;o[k]=o[k]?0:1;mudo=!!o.mu;sinMusica=!!o.sm;guardar();panelAjustes()}
  else if(d.panel!==undefined){({stats:panelStats,ajustes:panelAjustes,guardar:()=>panelGuardar()})[d.panel]()}
  else if(d.copiar!==undefined)copiaCodigo();
  else if(d.cargar!==undefined)cargaCodigo();
  else if(d.cerrar!==undefined){capa.hidden=true}
  else if(d.mapa!==undefined){irMapa(+d.mapa)}
  else if(d.skin!==undefined){prog.sel=+d.skin;guardar();panelPelotas()}
});
function irMapa(sel){modo='mapa';intro=null;capa.hidden=true;$('bMenu').textContent='Mapa';$('bBorrar').hidden=false;['bReiniciar','bDeshacer','bPista'].forEach(x=>$(x).hidden=true);['bPelotas','bAjustes','bMenu'].forEach(x=>$(x).hidden=false);if(sel>=0)nodoSel=sel;$('pista').textContent='Toca un paisaje para entrar. Arriba/abajo: cambiar.';$('hViento').style.display='none';
  $('hNivel').innerHTML='<b>Mapa</b>';$('hCh2').innerHTML='Estrellas <b>'+starsTot()+'</b> / '+MAXEST;$('hGemas').textContent=gemasTot()+' / '+TOTAL;
  {const r=RUTA[nodoSel];mundo=r.t==='m'?r.k:7+r.j}nieblaFondo()}
/* ---- entrada ---- */
const aPant=e=>{const rc=cv.getBoundingClientRect();return{x:(e.clientX-rc.left)/rc.width*W,y:(e.clientY-rc.top)/rc.height*H}};
cv.addEventListener('pointerdown',e=>{audio();
  if(modo==='titulo'){empezar();return}
  if(modo==='gloria'){if(gl&&gl.t>3)cierraGloria();return}
  if(modo==='premio'){if(pr&&pr.t>1.8)cierraPremio();return}
  if(modo==='mapa'){const p=aPant(e);clicMapa(p.x,p.y);return}
  if(intro){if(intro.t>.5)intro=null;return}
  if(modo!=='jugando'||bola.estado!=='quieta')return;arrastre=aPant(e);fuerza=0;teclado=false;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(modo==='mapa'){const p=aPant(e);moverMapa(p.x,p.y);return}
  if(!arrastre)return;const p=aPant(e),dx=arrastre.x-p.x,dy=arrastre.y-p.y,d=Math.hypot(dx,dy);fuerza=Math.min(1,d/84*prog.o.sen);if(d>1)ang=Math.atan2(dy,dx)});
cv.addEventListener('pointerup',()=>{if(!arrastre)return;arrastre=null;if(fuerza>.08)disparar()});
cv.addEventListener('pointercancel',()=>arrastre=null);
addEventListener('keydown',e=>{
  audio();const k=e.key;
  if(!capa.hidden){if(k==='Escape')capa.hidden=true;return}
  if(modo==='titulo'){empezar();return}
  if(modo==='gloria'){if(gl&&gl.t>3)cierraGloria();return}
  if(modo==='premio'){if(pr&&pr.t>1.8)cierraPremio();return}
  if(modo==='mapa'){teclaMapa(e);return}
  if(intro){if(intro.t>.5)intro=null;return}
  if(modo!=='jugando')return;
  if(k.startsWith('Arrow')||k===' ')e.preventDefault();
  if(k==='r'||k==='R')return jugar(idx);
  if(k==='u'||k==='U'||k==='z'||k==='Z')return deshacer();
  if(k==='h'||k==='H')return pista();
  if(k==='m'||k==='M')return irMapa(nodoDe(idx));
  if(bola.estado!=='quieta')return;
  if(k==='ArrowLeft'){ang-=e.shiftKey?.01:.06;teclado=true}
  if(k==='ArrowRight'){ang+=e.shiftKey?.01:.06;teclado=true}
  if(k==='ArrowUp'){fuerza=Math.min(1,fuerza+.04);teclado=true}
  if(k==='ArrowDown'){fuerza=Math.max(.1,fuerza-.04);teclado=true}
  if(k===' '&&!e.repeat){if(fuerza<.08)fuerza=.45;disparar()}
});
$('bReiniciar').onclick=e=>{if(modo==='jugando'||modo==='fin')jugar(idx);e.target.blur()};
$('bBorrar').onclick=e=>{if(modo==='mapa')panelBorrar();e.target.blur()};
$('bMenu').onclick=e=>{irMapa(modo==='mapa'?nodoSel:nodoDe(idx));e.target.blur()};
$('bDeshacer').onclick=e=>{deshacer();e.target.blur()};
$('bPista').onclick=e=>{pista();e.target.blur()};
$('bAjustes').onclick=e=>{panelAjustes();e.target.blur()};
$('bPelotas').onclick=e=>{panelPelotas();e.target.blur()};
/* ---- bucle ---- */
let antes=null,acum=0,coverVisible=!COVER_MODE,bucleSolicitado=false;
function solicitarBucle(){
  if(bucleSolicitado||document.hidden||(COVER_MODE&&!coverVisible))return;
  bucleSolicitado=true;
  requestAnimationFrame(ms=>{bucleSolicitado=false;bucle(ms)});
}
window.addEventListener('message',e=>{
  if(!COVER_MODE||e.source!==window.parent||e.data?.type!=='arkas-cover-visibility')return;
  coverVisible=!!e.data.visible;
  if(coverVisible){antes=null;solicitarBucle()}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){antes=null;solicitarBucle()}});
function bucle(ms){
  if(document.hidden||(COVER_MODE&&!coverVisible)){antes=null;return}
  const dt=antes===null?0:Math.min(.05,(ms-antes)/1000);antes=ms;reloj+=dt;
  if(modo==='jugando'||modo==='fin'){
    const ev=[];
    if(modo==='jugando'){
      if(bola.estado==='quieta')relojes(bola,NIV,dt,ev);
      else if(bola.estado==='rodando'){acum+=dt;while(acum>=DT&&bola.estado==='rodando'){paso(bola,NIV,ev);acum-=DT}}
    }
    ev.forEach(e=>{if(e.k==='salto')bola.aireTot=Math.min(.85,.12+.06*e.s);evento(e)});
    const dur={cayendo:.95,pinchada:.75,hundida:1.1,hoyo:1.3}[bola.estado];
    if(dur&&modo==='jugando'){anim+=dt;
      if(bola.estado==='hoyo'&&anim>.9&&anim-dt<=.9){sacude=.8;['#ffcf2e','#ff5d8f','#6ee05a','#7ad7ff'].forEach(c=>chispas(bola.x,bola.y-.5,c,14,90))}
      if(anim>=dur){if(bola.estado==='hoyo')completar();else reaparecer()}}
    if(bola.estado==='hundida'||(bola.arena>1&&bola.estado==='quieta')){if(Math.random()<dt*25){const a=Math.random()*6.3;parts.push({x:OX+bola.x*T+Math.cos(a)*10,y:OY+bola.y*T+4+Math.sin(a)*5,vx:-Math.cos(a)*14,vy:-Math.sin(a)*7,v:.4,c:'#d2ac56',g:0})}}
    NIV.m.forEach((row,j)=>{});
    bola.crack.forEach((v,k)=>{if(v>.6&&Math.random()<dt*10){const i=k%NIV.C,j=Math.floor(k/NIV.C);parts.push({x:OX+(i+Math.random())*T,y:OY+(j+Math.random())*T,vx:0,vy:-6,v:.35,c:'#c98a4b',g:20})}});
  }
  if(modo==='jugando'&&idx>=0&&!capa.hidden===false)prog.st.tiempo+=dt;
  if(pistaT)pistaT.t-=dt;
  if(modo==='jugando')$('bDeshacer').disabled=!(deshacerOk&&golpes>0&&bola.estado==='quieta');
  if(gl){gl.dt=dt;gl.t+=dt}
  if(pr){pr.dt=dt;pr.t+=dt}
  if(intro){intro.t+=dt;if(intro.t>1.9)intro=null}
  animaBola(dt);if(!COVER_MODE)musica(dt);
  for(const p of parts){p.v-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
  parts=parts.filter(p=>p.v>0);
  for(const e of escombros){e.t+=dt;e.vy+=160*dt;e.x+=e.vx*dt;e.y+=e.vy*dt}
  escombros=escombros.filter(e=>e.t<1.4);
  for(const t of textos)t.t+=dt;textos=textos.filter(t=>t.t<1.2);
  for(const k in botes)botes[k]-=dt;
  temblor-=dt;sacude-=dt;trans-=dt*1.8;
  dibujar();
  solicitarBucle();
}
function ajustar(){
  ajustaEtq();
  if(COVER_MODE){cv.style.width='100vw';cv.style.height='100vh';ct.style.width='100vw';ct.style.height='100vh';return}
  const ancho=document.documentElement.clientWidth-38;
  const alto=innerHeight-document.querySelector('header').offsetHeight-document.querySelector('footer').offsetHeight-86;
  const e=Math.max(.5,Math.min(ancho/W,Math.max(alto,130)/H));
  cv.style.width=Math.floor(W*e)+'px';cv.style.height=Math.floor(H*e)+'px';
}
addEventListener('resize',ajustar);
let nodoSel=0;

