// Block Breaker v2: rompe los bloques, recoge potenciadores y supera diez niveles con tres vidas.
//
// Integración (sin cambios respecto a la versión anterior):
//   - Usa los globales de la página: W(), H(), clear(), clamp(), ctx, mouse, current, customizationPanel.
//   - La página debe llamar a drawBlockBreaker(dt) cada fotograma (dt en fotogramas a 60 fps),
//     a resizeBlockBreaker() al cambiar el tamaño y a launchBlockBreaker() al hacer clic/tocar.
//   - Necesita un botón con id "resetBlockBreaker".
//   - Récord guardado en localStorage con la misma clave que antes.
//
// Controles: ratón/táctil o ←→ / A D mueven la pala · clic o Espacio lanza · P o Esc pausa · R reinicia · M sonido.
//
// Novedades: colisión bola-bloque exacta con subpasos (sin atravesar bloques), 10 niveles con formas distintas,
// bloques de metal indestructibles, 3 vidas, multibola, pala ancha, bola lenta, bola de fuego y vida extra,
// combos que multiplican los puntos, partículas, estela de la bola, sonido y pausa.

const blockBreakerMaxLevel=10;
const blockBreakerStartLives=3;
const blockBreakerMaxLives=5;
const blockBreakerRecordKey="background-lab.block-breaker.best-score.v1";
const blockBreakerPowerTypes={
  multi:{label:"×3",color:"#c6a0ff",name:"MULTIBOLA"},
  wide:{label:"↔",color:"#72b9ff",name:"PALA ANCHA",time:14},
  slow:{label:"◔",color:"#73dcbd",name:"BOLA LENTA",time:12},
  fire:{label:"✹",color:"#ff9b5e",name:"BOLA DE FUEGO",time:9},
  life:{label:"♥",color:"#ff7885",name:"VIDA EXTRA"}
};
const blockBreakerBrickColors=["#72b9ff","#73dcbd","#ffdc7a","#ffae67","#ff7885"];

// Cada nivel define sus filas y una función (fila, columna, filas, columnas) → golpes necesarios (0 = vacío, 9 = metal).
const blockBreakerLevels=[
  {rows:3,shape:()=>1},
  {rows:4,shape:(r,c)=>(r+c)%2===0?(r===0?2:1):0},
  {rows:5,shape:(r,c,R,C)=>c>=r&&c<C-r?1+Math.floor(r/2):0},
  {rows:6,shape:(r,c,R)=>Math.ceil((R-r)/2)},
  {rows:7,shape:(r,c,R,C)=>{
    const dist=Math.abs(r-(R-1)/2)+Math.abs(c-(C-1)/2)*.75;
    return dist<=3.2?(dist<1.6?3:dist<2.4?2:1):0;
  }},
  {rows:5,shape:(r,c,R,C)=>c===0||c===C-1?9:(r<2?2:1)},
  {rows:6,shape:(r,c)=>c%2===0?1+(r%3):0},
  {rows:7,shape:(r,c,R,C)=>{
    if(r===R-1)
      return c===Math.floor(C/2)||c===Math.floor((C-1)/2)?0:9;
    if(r===0||c===0||c===C-1)
      return 2;
    return (r+c)%2?1:0;
  }},
  {rows:8,shape:(r,c)=>Math.abs(r-(3.5+2.6*Math.sin(c*.8)))<1.6?1+(r%3):0},
  {rows:8,shape:(r,c,R)=>r===5&&c%3===1?9:1+Math.min(4,Math.floor((R-1-r)*.55))}
];

let blockBreakerBalls=[];
let blockBreakerPaddleX=0;
let blockBreakerPaddleVelocity=0;
let blockBreakerPaddleDirection=0;
let blockBreakerPaddleFlash=0;
let blockBreakerBricks=[];
let blockBreakerCols=8;
let blockBreakerBrokenInLevel=0;
let blockBreakerScore=0;
let blockBreakerLives=blockBreakerStartLives;
let blockBreakerLevel=1;
let blockBreakerCombo=0;
let blockBreakerLaunched=false;
let blockBreakerOver=false;
let blockBreakerWon=false;
let blockBreakerPaused=false;
let blockBreakerBanner=0;
let blockBreakerCapsules=[];
let blockBreakerParticles=[];
let blockBreakerConfetti=[];
let blockBreakerEffects={wide:0,slow:0,fire:0};
let blockBreakerAudio=null;
let blockBreakerMuted=false;
let blockBreakerBestScore=loadBlockBreakerBestScore();

/* ---------- Récord y sonido ---------- */

function loadBlockBreakerBestScore(){
  try{
    const score=Number(localStorage.getItem(blockBreakerRecordKey));
    return Number.isInteger(score)&&score>=0?score:0;
  }catch(error){
    console.error("No se pudo leer el récord de Block Breaker.",error);
    return 0;
  }
}

function saveBlockBreakerBestScore(){
  if(blockBreakerScore<=blockBreakerBestScore)
    return;
  blockBreakerBestScore=blockBreakerScore;
  try{
    localStorage.setItem(blockBreakerRecordKey,String(blockBreakerBestScore));
  }catch(error){
    console.error("No se pudo guardar el récord de Block Breaker.",error);
  }
}

function blockBreakerBeep(frequency,duration,type,volume,slideTo){
  if(blockBreakerMuted)
    return;
  try{
    if(!blockBreakerAudio){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)
        return;
      blockBreakerAudio=new Context();
    }
    if(blockBreakerAudio.state==="suspended")
      blockBreakerAudio.resume();
    const now=blockBreakerAudio.currentTime;
    const oscillator=blockBreakerAudio.createOscillator();
    const gain=blockBreakerAudio.createGain();
    oscillator.type=type||"sine";
    oscillator.frequency.setValueAtTime(frequency,now);
    if(slideTo)
      oscillator.frequency.exponentialRampToValueAtTime(slideTo,now+duration);
    gain.gain.setValueAtTime(volume||.05,now);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    oscillator.connect(gain);
    gain.connect(blockBreakerAudio.destination);
    oscillator.start(now);
    oscillator.stop(now+duration+.02);
  }catch(error){
    blockBreakerAudio=null;
  }
}

/* ---------- Geometría y niveles ---------- */

function blockBreakerPaddleWidth(){
  const base=Math.min(128,W()*.32);
  return base*(blockBreakerEffects.wide>0?1.5:1);
}

function blockBreakerPaddleY(){
  return H()-50;
}

function blockBreakerGeometry(){
  const gap=6;
  const side=20;
  const cols=blockBreakerCols;
  return {
    gap,side,
    width:Math.max(14,(W()-side*2-gap*(cols-1))/cols),
    height:20,rowHeight:26,top:64
  };
}

function placeBlockBreakerBricks(){
  const g=blockBreakerGeometry();
  for(const brick of blockBreakerBricks){
    brick.x=g.side+brick.col*(g.width+g.gap);
    brick.y=g.top+brick.row*g.rowHeight;
    brick.width=g.width;
    brick.height=g.height;
  }
}

function buildBlockBreakerBricks(){
  const level=blockBreakerLevels[Math.min(blockBreakerLevel,blockBreakerMaxLevel)-1];
  let cols=Math.max(6,Math.min(12,Math.floor(W()/76)));
  if(cols%2)
    cols--;
  blockBreakerCols=cols;
  blockBreakerBricks=[];
  blockBreakerBrokenInLevel=0;
  for(let row=0;row<level.rows;row++){
    for(let col=0;col<cols;col++){
      const hits=level.shape(row,col,level.rows,cols);
      if(!hits)
        continue;
      blockBreakerBricks.push({
        col,row,hits,
        maxHits:hits===9?9:hits,
        metal:hits===9,
        alive:true,flash:0,
        x:0,y:0,width:0,height:0
      });
    }
  }
  placeBlockBreakerBricks();
}

function blockBreakerRemaining(){
  return blockBreakerBricks.reduce((count,brick)=>count+(brick.alive&&!brick.metal?1:0),0);
}

/* ---------- Estado de la partida ---------- */

function blockBreakerSpeed(){
  const base=500+(blockBreakerLevel-1)*24+Math.min(90,blockBreakerBrokenInLevel*1.6);
  return Math.min(900,base)*(blockBreakerEffects.slow>0?.74:1);
}

function blockBreakerNewBall(x,y,angle){
  const speed=blockBreakerSpeed();
  return {
    x,y,radius:8,
    vx:Math.sin(angle)*speed,
    vy:-Math.cos(angle)*speed,
    trail:[]
  };
}

function blockBreakerStickBall(){
  blockBreakerLaunched=false;
  blockBreakerBalls=[blockBreakerNewBall(blockBreakerPaddleX,blockBreakerPaddleY()-8-2,0)];
}

function resetBlockBreaker(){
  blockBreakerScore=0;
  blockBreakerLives=blockBreakerStartLives;
  blockBreakerLevel=1;
  blockBreakerCombo=0;
  blockBreakerOver=false;
  blockBreakerWon=false;
  blockBreakerPaused=false;
  blockBreakerConfetti=[];
  blockBreakerCapsules=[];
  blockBreakerParticles=[];
  blockBreakerEffects={wide:0,slow:0,fire:0};
  blockBreakerPaddleX=W()*.5;
  blockBreakerPaddleVelocity=0;
  blockBreakerPaddleDirection=0;
  blockBreakerBanner=1.8;
  buildBlockBreakerBricks();
  blockBreakerStickBall();
}

function resizeBlockBreaker(){
  const half=blockBreakerPaddleWidth()*.5;
  blockBreakerPaddleX=clamp(blockBreakerPaddleX||W()*.5,half,Math.max(half,W()-half));
  if(!blockBreakerBricks.length)
    buildBlockBreakerBricks();
  else
    placeBlockBreakerBricks();
  if(!blockBreakerBalls.length)
    blockBreakerStickBall();
  for(const ball of blockBreakerBalls){
    ball.x=clamp(ball.x||W()*.5,ball.radius,W()-ball.radius);
    ball.y=clamp(ball.y||H()-70,ball.radius,H()-ball.radius);
  }
  if(!blockBreakerLaunched){
    blockBreakerBalls[0].x=blockBreakerPaddleX;
    blockBreakerBalls[0].y=blockBreakerPaddleY()-10;
  }
}

function launchBlockBreaker(){
  if(blockBreakerOver||blockBreakerPaused)
    return;
  if(!blockBreakerLaunched){
    blockBreakerLaunched=true;
    const ball=blockBreakerBalls[0];
    const angle=clamp(blockBreakerPaddleVelocity/900,-.3,.3)+(Math.random()-.5)*.3;
    const speed=blockBreakerSpeed();
    ball.vx=Math.sin(angle)*speed;
    ball.vy=-Math.cos(angle)*speed;
    blockBreakerBeep(440,.08,"triangle",.05,660);
  }
  if(blockBreakerAudio&&blockBreakerAudio.state==="suspended")
    blockBreakerAudio.resume();
}

function toggleBlockBreakerPause(){
  if(blockBreakerOver)
    return;
  blockBreakerPaused=!blockBreakerPaused;
}

function blockBreakerLoseLife(){
  blockBreakerLives--;
  blockBreakerCombo=0;
  blockBreakerEffects={wide:0,slow:0,fire:0};
  blockBreakerCapsules=[];
  blockBreakerBeep(220,.35,"sawtooth",.06,70);
  if(blockBreakerLives<=0){
    blockBreakerOver=true;
    saveBlockBreakerBestScore();
    return;
  }
  blockBreakerStickBall();
}

function blockBreakerNextLevel(){
  blockBreakerBeep(523,.12,"sine",.06);
  blockBreakerBeep(784,.2,"sine",.06,0);
  if(blockBreakerLevel>=blockBreakerMaxLevel){
    blockBreakerWon=true;
    blockBreakerOver=true;
    saveBlockBreakerBestScore();
    blockBreakerBalls=[];
    blockBreakerConfetti=Array.from({length:160},()=>({
      x:W()*.5+(Math.random()-.5)*W()*.65,
      y:H()*.42+(Math.random()-.5)*H()*.2,
      vx:(Math.random()-.5)*420,
      vy:-180-Math.random()*440,
      size:4+Math.random()*6,
      rotation:Math.random()*Math.PI*2,
      spin:(Math.random()-.5)*9,
      color:["#ff7885","#ffdc7a","#73dcbd","#72b9ff","#c6a0ff"][Math.floor(Math.random()*5)]
    }));
    return;
  }
  blockBreakerLevel++;
  blockBreakerScore+=100*blockBreakerLives;
  saveBlockBreakerBestScore();
  blockBreakerCapsules=[];
  blockBreakerBanner=1.8;
  buildBlockBreakerBricks();
  blockBreakerStickBall();
}

/* ---------- Efectos ---------- */

function blockBreakerBurst(x,y,color,count,speed){
  for(let i=0;i<count;i++){
    const angle=Math.random()*Math.PI*2;
    const power=speed*(.35+Math.random()*.65);
    blockBreakerParticles.push({
      x,y,vx:Math.cos(angle)*power,vy:Math.sin(angle)*power-40,
      life:.45+Math.random()*.35,max:.8,size:2+Math.random()*3,color
    });
  }
  if(blockBreakerParticles.length>260)
    blockBreakerParticles.splice(0,blockBreakerParticles.length-260);
}

function blockBreakerApplyPower(type,x,y){
  const info=blockBreakerPowerTypes[type];
  blockBreakerScore+=50;
  blockBreakerBeep(660,.12,"triangle",.06,990);
  blockBreakerBurst(x,y,info.color,14,220);
  if(type==="multi"){
    const source=blockBreakerBalls[0];
    if(source)
      for(const spread of [-.5,.5]){
        const angle=Math.atan2(source.vx,-source.vy)+spread;
        const speed=Math.hypot(source.vx,source.vy);
        blockBreakerBalls.push({
          x:source.x,y:source.y,radius:8,trail:[],
          vx:Math.sin(angle)*speed,vy:-Math.abs(Math.cos(angle))*speed
        });
      }
  }else if(type==="life"){
    blockBreakerLives=Math.min(blockBreakerMaxLives,blockBreakerLives+1);
  }else{
    blockBreakerEffects[type]=info.time;
  }
  saveBlockBreakerBestScore();
}

function blockBreakerDropCapsule(brick){
  if(Math.random()>.15)
    return;
  const roll=Math.random();
  const type=roll<.3?"multi":roll<.52?"wide":roll<.72?"slow":roll<.9?"fire":"life";
  blockBreakerCapsules.push({
    type,x:brick.x+brick.width*.5,y:brick.y+brick.height*.5,spin:Math.random()*6
  });
}

/* ---------- Física ---------- */

function blockBreakerHitBrick(brick,ball){
  const fire=blockBreakerEffects.fire>0&&!brick.metal;
  blockBreakerCombo++;
  const multiplier=1+Math.min(4,Math.floor(blockBreakerCombo/6));
  if(brick.metal){
    brick.flash=1;
    blockBreakerBeep(900,.05,"square",.03,600);
    blockBreakerBurst(ball.x,ball.y,"#c7d0e6",4,160);
    return;
  }
  brick.hits=fire?0:brick.hits-1;
  brick.flash=1;
  if(brick.hits>0){
    blockBreakerBeep(300+brick.hits*40,.06,"triangle",.04);
    return;
  }
  brick.alive=false;
  blockBreakerBrokenInLevel++;
  blockBreakerScore+=10*brick.maxHits*multiplier;
  blockBreakerBeep(420+Math.min(14,blockBreakerCombo)*36,.09,"triangle",.05);
  blockBreakerBurst(
    brick.x+brick.width*.5,brick.y+brick.height*.5,
    blockBreakerBrickColors[(brick.maxHits-1)%blockBreakerBrickColors.length],10,230
  );
  blockBreakerDropCapsule(brick);
  saveBlockBreakerBestScore();
}

// Choque círculo-rectángulo: devuelve el bloque más profundo tocado por la bola, o null.
function blockBreakerFindBrick(ball){
  let found=null;
  let deepest=0;
  for(const brick of blockBreakerBricks){
    if(
      !brick.alive||
      ball.x+ball.radius<brick.x||ball.x-ball.radius>brick.x+brick.width||
      ball.y+ball.radius<brick.y||ball.y-ball.radius>brick.y+brick.height
    )
      continue;
    const nearX=clamp(ball.x,brick.x,brick.x+brick.width);
    const nearY=clamp(ball.y,brick.y,brick.y+brick.height);
    const dx=ball.x-nearX;
    const dy=ball.y-nearY;
    const depth=ball.radius-Math.hypot(dx,dy);
    if(depth>deepest||(depth>0&&found===null)){
      deepest=depth;
      found={brick,nearX,nearY,dx,dy};
    }
  }
  return found;
}

function blockBreakerBounceBrick(ball,hit,oldX,oldY){
  const {brick}=hit;
  const fireThrough=blockBreakerEffects.fire>0&&!brick.metal;
  blockBreakerHitBrick(brick,ball);
  if(fireThrough)
    return;
  let nx=hit.dx;
  let ny=hit.dy;
  let length=Math.hypot(nx,ny);
  if(length<1e-6){
    // Centro dentro del bloque: se empuja por el lado desde el que venía.
    if(oldY<=brick.y){nx=0;ny=-1;}
    else if(oldY>=brick.y+brick.height){nx=0;ny=1;}
    else if(oldX<brick.x+brick.width*.5){nx=-1;ny=0;}
    else{nx=1;ny=0;}
    length=1;
  }
  nx/=length;
  ny/=length;
  const push=ball.radius-(length<1e-6?0:Math.hypot(hit.dx,hit.dy));
  ball.x+=nx*(Math.max(0,push)+.05);
  ball.y+=ny*(Math.max(0,push)+.05);
  const dot=ball.vx*nx+ball.vy*ny;
  if(dot<0){
    ball.vx-=2*dot*nx;
    ball.vy-=2*dot*ny;
  }
}

function blockBreakerNormalize(ball){
  const speed=blockBreakerSpeed();
  let vx=ball.vx;
  let vy=ball.vy;
  const length=Math.hypot(vx,vy)||1;
  vx=vx/length*speed;
  vy=vy/length*speed;
  const minVertical=speed*.24;
  if(Math.abs(vy)<minVertical){
    vy=(vy<0||vy===0?-1:1)*minVertical;
    vx=Math.sign(vx||1)*Math.sqrt(Math.max(0,speed*speed-vy*vy));
  }
  ball.vx=vx;
  ball.vy=vy;
}

function blockBreakerStepBall(ball,step){
  const oldX=ball.x;
  const oldY=ball.y;
  ball.x+=ball.vx*step;
  ball.y+=ball.vy*step;
  if(ball.x-ball.radius<0){
    ball.x=ball.radius;
    ball.vx=Math.abs(ball.vx);
  }else if(ball.x+ball.radius>W()){
    ball.x=W()-ball.radius;
    ball.vx=-Math.abs(ball.vx);
  }
  if(ball.y-ball.radius<0){
    ball.y=ball.radius;
    ball.vy=Math.abs(ball.vy);
  }
  const paddleY=blockBreakerPaddleY();
  const half=blockBreakerPaddleWidth()*.5;
  if(
    ball.vy>0&&
    ball.y+ball.radius>=paddleY&&
    oldY+ball.radius<=paddleY+10&&
    Math.abs(ball.x-blockBreakerPaddleX)<=half+ball.radius
  ){
    const offset=clamp((ball.x-blockBreakerPaddleX)/half,-1,1);
    const influence=clamp(blockBreakerPaddleVelocity/600,-.38,.38);
    const angle=clamp(offset*1.08+influence,-1.25,1.25);
    const speed=blockBreakerSpeed();
    ball.vx=Math.sin(angle)*speed;
    ball.vy=-Math.cos(angle)*speed;
    ball.y=paddleY-ball.radius;
    blockBreakerCombo=0;
    blockBreakerPaddleFlash=1;
    blockBreakerBeep(300,.06,"sine",.05,200);
  }
  const hit=blockBreakerFindBrick(ball);
  if(hit)
    blockBreakerBounceBrick(ball,hit,oldX,oldY);
}

function updateBlockBreaker(dt){
  const seconds=Math.min(dt,4)/60;
  for(const confetti of blockBreakerConfetti){
    confetti.x+=confetti.vx*seconds;
    confetti.y+=confetti.vy*seconds;
    confetti.vy+=520*seconds;
    confetti.rotation+=confetti.spin*seconds;
    if(confetti.y>H()+confetti.size){
      confetti.y=-confetti.size;
      confetti.x=Math.random()*W();
      confetti.vy=80+Math.random()*180;
    }
  }
  if(blockBreakerPaused)
    return;

  blockBreakerBanner=Math.max(0,blockBreakerBanner-seconds);
  blockBreakerPaddleFlash=Math.max(0,blockBreakerPaddleFlash-seconds*5);
  for(const key of Object.keys(blockBreakerEffects))
    blockBreakerEffects[key]=Math.max(0,blockBreakerEffects[key]-seconds);
  for(const brick of blockBreakerBricks)
    if(brick.flash>0)
      brick.flash=Math.max(0,brick.flash-seconds*5);
  for(let i=blockBreakerParticles.length-1;i>=0;i--){
    const p=blockBreakerParticles[i];
    p.life-=seconds;
    p.vy+=520*seconds;
    p.x+=p.vx*seconds;
    p.y+=p.vy*seconds;
    if(p.life<=0)
      blockBreakerParticles.splice(i,1);
  }
  if(blockBreakerOver)
    return;

  const half=blockBreakerPaddleWidth()*.5;
  const target=mouse.active
    ? mouse.x
    : blockBreakerPaddleX+blockBreakerPaddleDirection*620*seconds;
  const previous=blockBreakerPaddleX;
  blockBreakerPaddleX+=(clamp(target,half,W()-half)-blockBreakerPaddleX)*Math.min(1,seconds*14);
  blockBreakerPaddleX=clamp(blockBreakerPaddleX,half,Math.max(half,W()-half));
  const paddleVelocity=seconds>0?(blockBreakerPaddleX-previous)/seconds:0;
  blockBreakerPaddleVelocity+=(paddleVelocity-blockBreakerPaddleVelocity)*(1-Math.exp(-seconds*14));

  // Cápsulas de potenciadores.
  const paddleY=blockBreakerPaddleY();
  for(let i=blockBreakerCapsules.length-1;i>=0;i--){
    const capsule=blockBreakerCapsules[i];
    capsule.y+=170*seconds;
    capsule.spin+=seconds*5;
    if(
      capsule.y>=paddleY-8&&capsule.y<=paddleY+16&&
      Math.abs(capsule.x-blockBreakerPaddleX)<=half+14
    ){
      blockBreakerApplyPower(capsule.type,capsule.x,capsule.y);
      blockBreakerCapsules.splice(i,1);
    }else if(capsule.y>H()+24){
      blockBreakerCapsules.splice(i,1);
    }
  }

  if(!blockBreakerLaunched){
    const ball=blockBreakerBalls[0];
    ball.x=blockBreakerPaddleX;
    ball.y=paddleY-ball.radius-2;
    ball.trail.length=0;
    return;
  }

  // Subpasos: la bola nunca avanza más de la mitad de su radio por paso, así no atraviesa bloques.
  const fastest=blockBreakerBalls.reduce((max,ball)=>Math.max(max,Math.hypot(ball.vx,ball.vy)),1);
  const steps=Math.max(1,Math.ceil(fastest*seconds/4));
  const step=seconds/steps;
  for(let s=0;s<steps;s++){
    for(const ball of blockBreakerBalls){
      blockBreakerStepBall(ball,step);
      blockBreakerNormalize(ball);
    }
    if(!blockBreakerRemaining()){
      blockBreakerNextLevel();
      return;
    }
  }
  for(const ball of blockBreakerBalls){
    ball.trail.push({x:ball.x,y:ball.y});
    if(ball.trail.length>9)
      ball.trail.shift();
  }
  blockBreakerBalls=blockBreakerBalls.filter(ball=>ball.y-ball.radius<=H());
  if(!blockBreakerBalls.length)
    blockBreakerLoseLife();
}

/* ---------- Dibujo ---------- */

function blockBreakerFont(weight,size){
  return `${weight} ${size}px Inter,system-ui,sans-serif`;
}

function drawBlockBreakerBrick(brick){
  const color=brick.metal?"#8e99b3":blockBreakerBrickColors[(brick.hits-1)%blockBreakerBrickColors.length];
  ctx.save();
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.roundRect(brick.x,brick.y,brick.width,brick.height,5);
  ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.22)";
  ctx.beginPath();
  ctx.roundRect(brick.x+2,brick.y+2,brick.width-4,brick.height*.4,3);
  ctx.fill();
  ctx.fillStyle="rgba(0,0,0,.18)";
  ctx.fillRect(brick.x+3,brick.y+brick.height-4,brick.width-6,2);
  if(brick.metal){
    ctx.fillStyle="rgba(30,38,60,.55)";
    for(const dx of [7,brick.width-7]){
      ctx.beginPath();
      ctx.arc(brick.x+dx,brick.y+brick.height*.5,2,0,Math.PI*2);
      ctx.fill();
    }
  }else if(brick.maxHits>1&&brick.hits<brick.maxHits){
    ctx.strokeStyle="rgba(10,14,30,.45)";
    ctx.lineWidth=1.5;
    ctx.beginPath();
    ctx.moveTo(brick.x+brick.width*.3,brick.y+1);
    ctx.lineTo(brick.x+brick.width*.45,brick.y+brick.height*.5);
    ctx.lineTo(brick.x+brick.width*.36,brick.y+brick.height-1);
    ctx.stroke();
  }
  if(brick.flash>0){
    ctx.fillStyle=`rgba(255,255,255,${brick.flash*.6})`;
    ctx.beginPath();
    ctx.roundRect(brick.x,brick.y,brick.width,brick.height,5);
    ctx.fill();
  }
  ctx.restore();
}

function drawBlockBreakerHud(){
  const lowAlpha="rgba(238,242,255,.9)";
  ctx.fillStyle=lowAlpha;
  ctx.font=blockBreakerFont(800,14);
  ctx.textBaseline="middle";
  ctx.textAlign="left";
  ctx.fillText(`PUNTOS  ${blockBreakerScore}`,16,28);
  if(blockBreakerCombo>=6){
    ctx.fillStyle="#ffdc7a";
    ctx.fillText(`×${1+Math.min(4,Math.floor(blockBreakerCombo/6))}`,16+ctx.measureText(`PUNTOS  ${blockBreakerScore}  `).width,28);
    ctx.fillStyle=lowAlpha;
  }
  ctx.textAlign="center";
  ctx.fillText(`NIVEL  ${Math.min(blockBreakerLevel,blockBreakerMaxLevel)}/${blockBreakerMaxLevel}`,W()/2,28);
  ctx.textAlign="right";
  ctx.fillText(`RÉCORD  ${blockBreakerBestScore}     ${"♥".repeat(blockBreakerLives)}`,W()-16,28);

  // Potenciadores activos.
  let y=H()-24;
  ctx.textAlign="left";
  ctx.font=blockBreakerFont(700,11);
  for(const key of ["wide","slow","fire"]){
    const left=blockBreakerEffects[key];
    if(left<=0)
      continue;
    const info=blockBreakerPowerTypes[key];
    ctx.fillStyle="rgba(255,255,255,.15)";
    ctx.fillRect(16,y-3,70,5);
    ctx.fillStyle=info.color;
    ctx.fillRect(16,y-3,70*left/info.time,5);
    ctx.fillStyle=lowAlpha;
    ctx.fillText(info.name,94,y);
    y-=16;
  }
}

function drawBlockBreaker(dt){
  updateBlockBreaker(dt);
  clear();
  for(const brick of blockBreakerBricks)
    if(brick.alive)
      drawBlockBreakerBrick(brick);

  for(const p of blockBreakerParticles){
    ctx.globalAlpha=Math.max(0,p.life/p.max);
    ctx.fillStyle=p.color;
    ctx.fillRect(p.x-p.size*.5,p.y-p.size*.5,p.size,p.size);
  }
  ctx.globalAlpha=1;

  for(const capsule of blockBreakerCapsules){
    const info=blockBreakerPowerTypes[capsule.type];
    ctx.save();
    ctx.fillStyle=info.color;
    ctx.shadowColor=info.color;
    ctx.shadowBlur=12;
    ctx.beginPath();
    ctx.roundRect(capsule.x-15,capsule.y-9,30,18,9);
    ctx.fill();
    ctx.shadowBlur=0;
    ctx.fillStyle="rgba(10,14,30,.85)";
    ctx.font=blockBreakerFont(800,12);
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillText(info.label,capsule.x,capsule.y+1);
    ctx.restore();
  }

  const paddleWidth=blockBreakerPaddleWidth();
  const paddleY=blockBreakerPaddleY();
  const gradient=ctx.createLinearGradient(
    blockBreakerPaddleX-paddleWidth*.5,paddleY,
    blockBreakerPaddleX+paddleWidth*.5,paddleY+14
  );
  gradient.addColorStop(0,"#68d7ff");
  gradient.addColorStop(1,"#a38bff");
  ctx.save();
  ctx.fillStyle=gradient;
  ctx.shadowColor=blockBreakerPaddleFlash>0?"#fff":"#68d7ff";
  ctx.shadowBlur=18+blockBreakerPaddleFlash*14;
  ctx.beginPath();
  ctx.roundRect(blockBreakerPaddleX-paddleWidth*.5,paddleY,paddleWidth,12,6);
  ctx.fill();
  ctx.restore();

  const fire=blockBreakerEffects.fire>0;
  for(const ball of blockBreakerBalls){
    ball.trail.forEach((point,index)=>{
      const t=(index+1)/ball.trail.length;
      ctx.globalAlpha=t*.35;
      ctx.fillStyle=fire?"#ff9b5e":"#c6d9ff";
      ctx.beginPath();
      ctx.arc(point.x,point.y,ball.radius*t*.85,0,Math.PI*2);
      ctx.fill();
    });
    ctx.globalAlpha=1;
    ctx.beginPath();
    ctx.arc(ball.x,ball.y,ball.radius,0,Math.PI*2);
    ctx.fillStyle=fire?"#ffd2a8":"#f5f8ff";
    ctx.shadowColor=fire?"#ff7a2e":"#c6d9ff";
    ctx.shadowBlur=16;
    ctx.fill();
    ctx.shadowBlur=0;
  }

  drawBlockBreakerHud();

  for(const confetti of blockBreakerConfetti){
    ctx.save();
    ctx.translate(confetti.x,confetti.y);
    ctx.rotate(confetti.rotation);
    ctx.fillStyle=confetti.color;
    ctx.fillRect(-confetti.size*.5,-confetti.size*.3,confetti.size,confetti.size*.6);
    ctx.restore();
  }

  if(blockBreakerBanner>0&&!blockBreakerOver){
    ctx.globalAlpha=Math.min(1,blockBreakerBanner*1.5);
    ctx.fillStyle="#fff";
    ctx.font=blockBreakerFont(800,34);
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillText(`NIVEL ${blockBreakerLevel}`,W()/2,H()*.62);
    ctx.globalAlpha=1;
  }

  if(blockBreakerOver||blockBreakerPaused||(!blockBreakerLaunched&&blockBreakerBanner<=0&&blockBreakerLevel===1&&!blockBreakerScore)){
    ctx.fillStyle=blockBreakerOver&&!blockBreakerWon?"rgba(5,8,18,.68)":"rgba(5,8,18,.28)";
    ctx.fillRect(0,0,W(),H());
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillStyle="#fff";
    const title=blockBreakerWon?"¡HAS GANADO!":blockBreakerOver?"Fin de la partida":blockBreakerPaused?"Pausa":"Block Breaker";
    ctx.font=blockBreakerFont(800,blockBreakerWon?36:30);
    ctx.fillText(title,W()/2,H()/2-14);
    ctx.font=blockBreakerFont(500,15);
    ctx.fillStyle="rgba(238,242,255,.86)";
    const line=blockBreakerOver
      ? `${blockBreakerScore} puntos · pulsa R o «Reiniciar» para jugar de nuevo`
      : blockBreakerPaused
        ? "Pulsa P o Esc para continuar"
        : "Mueve la pala y haz clic o pulsa Espacio para lanzar";
    ctx.fillText(line,W()/2,H()/2+20);
    if(!blockBreakerOver&&!blockBreakerPaused){
      ctx.font=blockBreakerFont(500,12);
      ctx.fillStyle="rgba(238,242,255,.6)";
      ctx.fillText("Recoge cápsulas · rompe bloques seguidos para multiplicar · el metal no se rompe",W()/2,H()/2+44);
    }
  }
}

/* ---------- Entrada ---------- */

document.getElementById("resetBlockBreaker").addEventListener("click",resetBlockBreaker);

document.addEventListener("keydown",event=>{
  if(current!=="breaker"||customizationPanel.open)
    return;
  const key=event.key;
  if(["ArrowLeft","a","A"].includes(key)){
    blockBreakerPaddleDirection=-1;
    mouse.active=false;
    event.preventDefault();
  }else if(["ArrowRight","d","D"].includes(key)){
    blockBreakerPaddleDirection=1;
    mouse.active=false;
    event.preventDefault();
  }else if(key===" "){
    launchBlockBreaker();
    event.preventDefault();
  }else if(key==="p"||key==="P"||key==="Escape"){
    toggleBlockBreakerPause();
    event.preventDefault();
  }else if(key==="r"||key==="R"){
    resetBlockBreaker();
  }else if(key==="m"||key==="M"){
    blockBreakerMuted=!blockBreakerMuted;
  }
});

document.addEventListener("keyup",event=>{
  if(
    current==="breaker"&&
    ["ArrowLeft","ArrowRight","a","A","d","D"].includes(event.key)
  )
    blockBreakerPaddleDirection=0;
});