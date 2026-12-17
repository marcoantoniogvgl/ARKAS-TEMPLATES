/* ===== extras: ajustes, estadísticas, guardado, deshacer, pista, título ===== */
const OPC0={vs:.8,vm:.7,sen:1,dalt:0,vib:1,mu:0,sm:0},ST0={golpes:0,hoyos1:0,tiempo:0,caidas:0,niveles:0,pistas:0,deshacer:0};
function normProg(){prog.o=Object.assign({},OPC0,prog.o||{});prog.st=Object.assign({},ST0,prog.st||{})}
normProg();mudo=!!prog.o.mu;sinMusica=!!prog.o.sm;
const vib=p=>{if(prog.o.vib&&navigator.vibrate){try{navigator.vibrate(p)}catch(e){}}};
const fmtT=s=>{s=Math.floor(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h} h ${m} min`:`${m} min ${s%60} s`};
/* ---- deshacer ---- */
let deshacerOk=false,fallos=0,pistaT=null,pistaSug=null;
function deshacer(){
  if(modo!=='jugando'||!deshacerOk||golpes<1||bola.estado!=='quieta'||!copia)return;
  Object.assign(bola,clonar(copia),{vx:0,vy:0,vz:0,z:0,aire:0,sobre:-1,estado:'quieta',t:0});golpes--;deshacerOk=false;pistaT=null;pistaSug=null;
  prog.st.deshacer++;guardar();marcador();anim=0;texto(bola.x,bola.y-.2,'Deshecho','#9ad7ff');sfx(400,.1,'triangle',300)}
/* ---- pista: mejor primer golpe aproximado ---- */
function calcPista(){
  const b0=bola,total=buscar(NIV,'*').length,hh=buscar(NIV,'H')[0],pend=buscar(NIV,'*').filter(q=>!b0.gemas.has(q.k));
  let mejor=null;
  for(let a=0;a<360;a+=4)for(let f=.14;f<=1.001;f+=.06){
    const b=clonar(b0);golpear(b,a*Math.PI/180,f);const ev=[],pts=[];let n=0;
    while(b.estado==='rodando'&&n++<3000){paso(b,NIV,ev);if(n%10===0)pts.push([b.x,b.y,b.z])}
    let sc;
    if(b.estado==='hoyo')sc=b.gemas.size>=total?-1000:60-b.gemas.size*30;
    else if(b.estado==='quieta'){
      const rest=buscar(NIV,'*').filter(q=>!b.gemas.has(q.k)),tg=rest.length?rest.reduce((m,q)=>Math.hypot(q.x-b.x,q.y-b.y)<Math.hypot(m.x-b.x,m.y-b.y)?q:m):hh;
      sc=Math.hypot(tg.x-b.x,tg.y-b.y)*3-b.gemas.size*40-(b.abierto&&!b0.abierto?15:0)+(Math.hypot(b.x-b0.x,b.y-b0.y)<.4?30:0)}
    else sc=1e5;
    if(!mejor||sc<mejor.sc)mejor={sc,a:a*Math.PI/180,f,pts}}
  return mejor}
function pista(){
  if(modo!=='jugando'||bola.estado!=='quieta'||intro)return;
  if(pistaSug&&pistaT&&pistaT.t>0){ang=pistaSug.a;fuerza=pistaSug.f;pistaT=null;pistaSug=null;disparar();return}   // segunda pulsación: lanzar la sugerencia
  const m=calcPista();if(!m)return;pistaSug=m;pistaT={pts:m.pts,t:5};ang=m.a;fuerza=m.f;teclado=true;prog.st.pistas++;guardar();
  $('pista').textContent='Pista: la línea punteada es la trayectoria. Pulsa Pista otra vez para lanzar.';sfx(660,.12,'triangle',990);fallos=0;$('bPista').classList.remove('avisa')}
function dibujaPista(){
  if(!pistaT||pistaT.t<=0||modo!=='jugando')return;
  pistaT.pts.forEach((p,i)=>{if(i%2)return;const x=OX+p[0]*T,y=OY+p[1]*T-2-p[2]*ALT,a=.55+.45*Math.sin(reloj*8-i*.5);g.globalAlpha=a;disco(x,y,3,TINTA);disco(x,y,2,'#7ad7ff');g.globalAlpha=1});
  const e=pistaT.pts[pistaT.pts.length-1];if(e){const x=OX+e[0]*T,y=OY+e[1]*T-2-e[2]*ALT;for(let q=0;q<6.3;q+=1.05)r(x+Math.cos(q+reloj*3)*7,y+Math.sin(q+reloj*3)*4,2,2,'#7ad7ff')}}
function avisaAyuda(){if(fallos>=3||golpes>PARX(idx)+3){$('bPista').classList.add('avisa');$('pista').textContent='¿Atascado? Prueba el botón Pista.'}}
/* ---- ajustes ---- */
function panelAjustes(){
  const o=prog.o,sl=(t,k,mn,mx,v)=>`<label class="rng">${t}<input type="range" min="${mn}" max="${mx}" value="${v}" data-rng="${k}"></label>`;
  mostrar(`<h2>Ajustes</h2>${sl('Efectos','vs',0,100,Math.round(o.vs*100))}${sl('Música','vm',0,100,Math.round(o.vm*100))}${sl('Sensibilidad del arrastre','sen',50,160,Math.round(o.sen*100))}
  <div class="fila"><button data-tog="mu">Sonido: ${o.mu?'no':'sí'}</button><button data-tog="sm">Música: ${o.sm?'no':'sí'}</button></div>
  <div class="fila"><button data-tog="vib">Vibración: ${o.vib?'sí':'no'}</button><button data-tog="dalt">Modo daltónico: ${o.dalt?'sí':'no'}</button></div>
  <div class="fila"><button class="azul" data-panel="stats">Estadísticas</button><button class="azul" data-panel="guardar">Guardar / cargar</button></div>
  <button class="rosa" data-cerrar>Cerrar</button>`)}
function panelStats(){
  const s=prog.st,pc=Math.round((Object.keys(prog.m).filter(i=>i<TOTAL).length)/TOTAL*100);
  mostrar(`<h2>Estadísticas</h2><table class="est">
  <tr><td>Tiempo jugado</td><td>${fmtT(s.tiempo)}</td></tr><tr><td>Golpes totales</td><td>${s.golpes}</td></tr>
  <tr><td>Niveles terminados</td><td>${s.niveles}</td></tr><tr><td>Hoyos en uno</td><td>${s.hoyos1}</td></tr>
  <tr><td>Caídas y quemaduras</td><td>${s.caidas}</td></tr><tr><td>Pistas usadas</td><td>${s.pistas}</td></tr><tr><td>Golpes deshechos</td><td>${s.deshacer}</td></tr>
  <tr><td>Niveles superados</td><td>${pc}%</td></tr><tr><td>Estrellas</td><td>${starsTot()} / ${MAXEST}</td></tr><tr><td>Diamantes</td><td>${gemasTot()} / ${TOTAL}</td></tr></table>
  <div class="fila"><button class="azul" data-panel="ajustes">Ajustes</button><button class="rosa" data-cerrar>Cerrar</button></div>`)}
const codigo=()=>btoa(unescape(encodeURIComponent(JSON.stringify({m:prog.m,g:prog.g,sel:prog.sel,o:prog.o,st:prog.st}))));
function panelGuardar(msg){
  mostrar(`<h2>Guardar / cargar</h2><p>Copia este código para llevar tu progreso a otro dispositivo.</p>
  <textarea id="cod" readonly rows="3">${codigo()}</textarea><div class="fila"><button class="verde" data-copiar>Copiar</button></div>
  <p>Para cargar, pega un código:</p><textarea id="cod2" rows="3" placeholder="Pega aquí tu código"></textarea>
  <div class="fila"><button class="azul" data-cargar>Cargar código</button><button class="rosa" data-panel="ajustes">Volver</button></div><p id="msgG">${msg||''}</p>`)}
function copiaCodigo(){const t=$('cod');t.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}
  if(navigator.clipboard)navigator.clipboard.writeText(t.value).then(()=>{$('msgG').textContent='¡Copiado!'},()=>{$('msgG').textContent=ok?'¡Copiado!':'Selecciona el texto y cópialo.'});else $('msgG').textContent=ok?'¡Copiado!':'Selecciona el texto y cópialo.'}
function cargaCodigo(){
  try{const d=JSON.parse(decodeURIComponent(escape(atob($('cod2').value.trim()))));if(!d||typeof d.m!=='object'||typeof d.g!=='object')throw 0;
    prog=Object.assign({m:{},g:{},s:0,sel:0,v:{}},d);normProg();mudo=!!prog.o.mu;sinMusica=!!prog.o.sm;guardar();nodoSel=0;irMapa(0);$('pista').textContent='Progreso cargado.'}
  catch(e){$('msgG').textContent='Código no válido.'}}
/* ---- pantalla de título ---- */
const easeB=p=>{p=Math.max(0,Math.min(1,p));if(p<.55)return (p/.55)**2;const q=(p-.55)/.45;return 1-Math.sin(q*Math.PI)*.16*(1-q)};
function dibujaTitulo(sinTextos=false){
  mar();const t=reloj;
  // sol con rayos
  {const sx=296,sy=34;g.fillStyle='rgba(255,236,150,.18)';g.beginPath();g.arc(sx,sy,26+Math.sin(t*2)*2,0,6.3);g.fill();
   for(let i=0;i<12;i++){const a=i*.5236+t*.3;for(let d=17;d<23;d++)r(sx+Math.cos(a)*d,sy+Math.sin(a)*d,2,2,'#ffe58a')}disco(sx,sy,14,TINTA);disco(sx,sy,13,'#ffd24a');disco(sx-3,sy-3,8,'#ffe98f')}
  g.save();
  if(COVER_MODE){g.translate(W/2,H/2);g.scale(1.24,1.24);g.translate(-W/2,-H/2)}
  // islas
  const xs=[62,168,274],iy=[182,198,182],cols=[['#8bdc4c','#79cc42','#8a4b32'],['#f7e3a1','#efd68e','#b0804c'],['#eaf6ff','#d6ebfb','#6fa8d8']];
  const surg=i=>Math.max(0,1-easeB((t-.3-i*.25)/.7))*60;
  xs.forEach((x,i)=>{if(t>.3+i*.25)platos(x,iy[i]+Math.round(Math.sin(t*1.4+i)*2)+Math.round(surg(i)),...cols[i])});
  if(t>1)bandM(xs[1]+8,iy[1]+Math.round(Math.sin(t*1.4+1)*2)-2,t,'#ff4757');
  // pelota saltando de isla en isla
  if(t>1.2){const tt=t-1.2,u=(tt*.5)%3,seg=Math.floor(u),f=u-seg,n=(seg+1)%3,x=xs[seg]+(xs[n]-xs[seg])*f,
      y0=iy[seg]+(iy[n]-iy[seg])*f-17-Math.sin(f*3.1416)*46;
    const age=f/.5;if(age<1){g.strokeStyle=`rgba(255,255,255,${1-age})`;g.lineWidth=1;g.beginPath();g.ellipse(xs[seg],iy[seg]+8,18+age*22,5+age*7,0,0,6.3);g.stroke()}
    for(let k=1;k<=4;k++){const ff=f-k*.05;if(ff>0&&ff<1)r(xs[seg]+(xs[n]-xs[seg])*ff,iy[seg]+(iy[n]-iy[seg])*ff-17-Math.sin(ff*3.1416)*46+8,2,2,`rgba(255,255,255,${.7-k*.15})`)}
    r(x-6,iy[seg]+(iy[n]-iy[seg])*f+3,12,2,'#00000044');
    pintaBola(g,x,y0,10,prog.sel,[Math.cos(tt*3),0,Math.sin(tt*3),0],{ojos:f>.12&&f<.88?0:1})}
  // título: letras que caen una a una
  if(!sinTextos){const L='MINI-GOLF',letterSize=24,letterGap=22;
    for(let i=0;i<L.length;i++){const e=easeB((t-.1-i*.12)/.55);if(e<=0)continue;const x=W/2+(i-(L.length-1)/2)*letterGap,w=Math.round(Math.sin(t*3+i*.9)*1.5),y=54+w-(1-e)*80;
      tx(L[i],x+2,y+3,'#a85a00',letterSize);tx(L[i],x,y,'#ffcf2e',letterSize)}}
  // cinta SALTA ISLAS
  if(!sinTextos){const p=Math.max(0,Math.min(1,(t-.9)/.5)),e=1-(1-p)*(1-p),w=Math.round(152*e);
   if(w>4){const x=W/2,y=84;r(x-w/2-9,y+4,14,18,TINTA);r(x-w/2-8,y+5,12,16,'#9c2a2a');r(x+w/2-5,y+4,14,18,TINTA);r(x+w/2-4,y+5,12,16,'#9c2a2a');
    r(x-w/2-1,y-1,w+2,22,TINTA);r(x-w/2,y,w,20,'#d63a3a');r(x-w/2,y,w,3,'#ff7a7a');r(x-w/2,y+17,w,3,'#a82424');
    if(p>=1)tx('SALTA ISLAS',x,y+10,'#fff4d6',13)}}
  // destellos alrededor del título
  for(let i=0;i<8;i++){const ph=(t*.9+i*.37)%1,xx=W/2-96+azar(i*5)*192,yy=30+azar(i*9)*66;if(t>1.2&&ph<.4){const q=Math.sin(ph/.4*3.14)>.5?2:1;r(xx-q,yy,q*2+1,1,'#fff');r(xx,yy-q,1,q*2+1,'#fff')}}
  // contador
  if(!sinTextos&&t>1.6){const s=`★ ${starsTot()} / ${MAXEST}    ◆ ${gemasTot()} / ${TOTAL}`,w=150;r(W/2-w/2-1,115,w+2,15,TINTA);r(W/2-w/2,116,w,13,'#2a1d58');r(W/2-w/2,116,w,1,'#5a4a98');tx(s,W/2,123,'#fff4d6',7)}
  // botón
  if(!sinTextos&&t>1.9){const pl=1+Math.round(Math.sin(t*4)*1),w=150+pl*2;r(W/2-w/2-1,H-31-pl,w+2,22+pl*2,TINTA);r(W/2-w/2,H-30-pl,w,20+pl*2,'#ffcf2e');r(W/2-w/2,H-30-pl,w,3,'#fff0a0');r(W/2-w/2,H-13+pl,w,3,'#d9a21a');tx('TOCA PARA JUGAR',W/2,H-20,'#ffffff',9)}
  g.restore();
}
function empezar(){if(modo!=='titulo')return;sfx(520,.15,'square',1040);$('hViento').style.display='none';irMapa(nodoSel)}

