// Merge Drop: las bolas del mismo nivel se fusionan al tocarse.
//
// Reglas nuevas:
//   - De vez en cuando cae una bola BRILLANTE (animación de aura y destellos). Una bola brillante siempre cuenta como "reciente".
//   - Una bola es "reciente" durante unos segundos desde que cae o nace de una fusión (se ve un anillo que se vacía).
//   - Fusión doble: dos bolas iguales dan una del nivel siguiente (+1).
//   - Fusión triple: si, al tocarse dos, hay una tercera igual pegada y las tres son recientes (rápido), las tres se funden
//     en una de DOS niveles más (+2). Si pasa el tiempo, solo se fusionan de dos en dos.
//   - Combos: encadenar fusiones seguidas multiplica los puntos. Hay partículas, avisos flotantes y puntuación con récord.
//
// Integración (sin cambios): usa los globales W(), H(), clear(), clamp(), ctx, getEffectSettings(), ambientClock;
// la página llama a drawMergeGame(dt), resizeMergeGame(), spawnMergeBall(x) y resetMergeGame (botón "clearMergeGame"),
// y necesita un elemento con id "mergeGameStatus".
let mergeGameBalls=[];
let mergeGameOver=false;
let mergeGameScore=0;
let mergeGameCombo=0;
let mergeGameComboTimer=0;
let mergeGameParticles=[];
let mergeGamePopups=[];
let mergeGameClock=0;
let mergeGameShake=0;
const mergeGameMaximumLevel=20;
const mergeGameFastWindow=5;        // segundos durante los que una bola es "reciente"
const mergeGameSpecialChance=.14;   // probabilidad de que una bola nueva sea brillante
const mergeGameComboWindow=1.6;     // segundos para encadenar fusiones
const mergeGameRecordKey="background-lab.merge-drop.best-level.v1";
const mergeGameScoreKey="background-lab.merge-drop.best-score.v1";
let mergeGameBestLevel=loadMergeGameRecord();
let mergeGameBestScore=loadMergeGameBestScore();

const mergeGameColors=[
  "#45d6f5",
  "#5a8dff",
  "#8b72ff",
  "#c36bff",
  "#f16fc2",
  "#ff7c91",
  "#ff9c64",
  "#ffd166",
  "#d4ed69",
  "#a7f06c",
  "#e7edf5",
  "#ffb347",
  "#b46cff",
  "#62e7d4",
  "#fff2a6"
];

const mergeGamePlanetColors=[
  "#9b8b7a",
  "#e7bd77",
  "#4a9edf",
  "#d85742",
  "#d99a59",
  "#d9b56c",
  "#83d8d4",
  "#547de0"
];

const mergeGameBilliardColors=[
  "#f3d02f",
  "#2462c7",
  "#d94142",
  "#a84ac4",
  "#ef8b35",
  "#38a96b",
  "#923f42",
  "#17171d",
  "#f3d02f",
  "#2462c7",
  "#d94142",
  "#e9ad34",
  "#3753a6",
  "#52a68e",
  "#f4f1e8"
];

function loadMergeGameRecord(){
  try{
    const saved=Number(localStorage.getItem(mergeGameRecordKey));
    return Number.isInteger(saved)&&saved>=0&&saved<=mergeGameMaximumLevel?saved:0;
  }catch(error){
    console.error("No se pudo leer el récord de Merge Drop.",error);
    return 0;
  }
}

function saveMergeGameRecord(level){
  if(level<=mergeGameBestLevel)
    return;
  mergeGameBestLevel=level;
  try{
    localStorage.setItem(mergeGameRecordKey,String(level));
  }catch(error){
    console.error("No se pudo guardar el récord de Merge Drop.",error);
    document.getElementById("mergeGameStatus").textContent="No se pudo guardar el récord en este navegador.";
  }
}

function loadMergeGameBestScore(){
  try{
    const saved=Number(localStorage.getItem(mergeGameScoreKey));
    return Number.isInteger(saved)&&saved>=0?saved:0;
  }catch(error){
    return 0;
  }
}

function saveMergeGameBestScore(){
  if(mergeGameScore<=mergeGameBestScore)
    return;
  mergeGameBestScore=mergeGameScore;
  try{
    localStorage.setItem(mergeGameScoreKey,String(mergeGameBestScore));
  }catch(error){
    console.error("No se pudo guardar la puntuación de Merge Drop.",error);
  }
}

function mergeGameReducedMotion(){
  try{
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }catch(error){
    return false;
  }
}

function mergeGameRadius(level){
  const sizeStep=level-1;
  return 20+sizeStep*1.6+sizeStep*sizeStep*.09;
}

function mergeGamePaletteColor(palette,level){
  return palette[(level-1)%palette.length];
}

function mergeGameLossLine(){
  return Math.min(84,Math.max(48,H()*.12));
}

function resizeMergeGame(){
  for(const ball of mergeGameBalls){
    ball.x=clamp(ball.x,ball.radius,Math.max(ball.radius,W()-ball.radius));
    ball.y=clamp(ball.y,ball.radius,Math.max(ball.radius,H()-ball.radius));
  }
}

function resetMergeGame(){
  mergeGameBalls=[];
  mergeGameParticles=[];
  mergeGamePopups=[];
  mergeGameOver=false;
  mergeGameScore=0;
  mergeGameCombo=0;
  mergeGameComboTimer=0;
  mergeGameShake=0;
  document.getElementById("mergeGameStatus").textContent="";
}

function mergeGameNewBall(x,y,level,extra){
  return Object.assign({
    x,y,vx:0,vy:0,rotation:0,
    enteredPlay:false,
    level,radius:mergeGameRadius(level),
    age:0,pop:0,special:false,phase:Math.random()*Math.PI*2
  },extra||{});
}

function spawnMergeBall(x){
  if(mergeGameOver)
    return;
  const level=1;
  const radius=mergeGameRadius(level);
  const line=mergeGameLossLine();
  mergeGameBalls.push(mergeGameNewBall(
    clamp(x,radius,Math.max(radius,W()-radius)),
    Math.min(H()-radius,line+radius+52),
    level,
    {special:Math.random()<mergeGameSpecialChance,pop:.6}
  ));
  saveMergeGameRecord(level);
}

// Una bola es "reciente" mientras no pasa la ventana de tiempo (las brillantes lo son siempre).
function mergeGameIsFast(ball){
  return ball.special||ball.age<mergeGameFastWindow;
}

function mergeGameBurst(x,y,color,count,speed){
  if(mergeGameReducedMotion())
    count=Math.ceil(count*.3);
  for(let i=0;i<count;i++){
    const angle=Math.random()*Math.PI*2;
    const power=speed*(.3+Math.random()*.7);
    mergeGameParticles.push({
      x,y,vx:Math.cos(angle)*power,vy:Math.sin(angle)*power-30,
      life:.5+Math.random()*.4,max:.9,size:1.5+Math.random()*3,color
    });
  }
  if(mergeGameParticles.length>320)
    mergeGameParticles.splice(0,mergeGameParticles.length-320);
}

function mergeGameAddPopup(x,y,text,color,size){
  mergeGamePopups.push({x,y,text,color,size:size||16,life:1.1,max:1.1});
}

// Funde dos bolas iguales (o tres si hay una tercera pegada y todas son recientes).
function mergeGameFuse(first,second){
  const group=[first,second];
  let third=null;
  if(mergeGameIsFast(first)&&mergeGameIsFast(second)){
    for(const other of mergeGameBalls){
      if(other===first||other===second||other.level!==first.level||!mergeGameIsFast(other))
        continue;
      const touching=[first,second].some(
        ball=>Math.hypot(other.x-ball.x,other.y-ball.y)<=ball.radius+other.radius+3
      );
      if(touching){
        third=other;
        break;
      }
    }
  }
  if(third)
    group.push(third);
  const jump=third?2:1;
  const nextLevel=Math.min(mergeGameMaximumLevel,first.level+jump);
  let mass=0;
  let x=0;
  let y=0;
  let vx=0;
  let vy=0;
  let rotation=0;
  for(const ball of group){
    const weight=ball.radius*ball.radius;
    mass+=weight;
    x+=ball.x*weight;
    y+=ball.y*weight;
    vx+=ball.vx*weight;
    vy+=ball.vy*weight;
    rotation+=ball.rotation;
  }
  const merged=mergeGameNewBall(x/mass,y/mass,nextLevel,{
    vx:vx/mass,vy:vy/mass,rotation:rotation/group.length,
    enteredPlay:group.some(ball=>ball.enteredPlay),
    special:group.some(ball=>ball.special)&&Math.random()<.5,
    pop:1
  });
  for(const ball of group)
    mergeGameBalls.splice(mergeGameBalls.indexOf(ball),1);
  mergeGameBalls.push(merged);
  saveMergeGameRecord(nextLevel);

  mergeGameCombo=mergeGameComboTimer>0?mergeGameCombo+1:1;
  mergeGameComboTimer=mergeGameComboWindow;
  const multiplier=Math.min(5,mergeGameCombo);
  const points=nextLevel*nextLevel*10*(third?3:1)*multiplier;
  mergeGameScore+=points;
  saveMergeGameBestScore();

  const color=mergeGamePaletteColor(mergeGameColors,nextLevel);
  mergeGameBurst(merged.x,merged.y,color,third?34:18,third?340:240);
  mergeGameShake=Math.max(mergeGameShake,Math.min(1,.15+nextLevel*.035+(third?.3:0)));
  mergeGameAddPopup(
    merged.x,merged.y-merged.radius-6,
    third?`¡TRIPLE! +${points}`:`+${points}`,third?"#ffd166":"#ffffff",third?22:15
  );
  if(multiplier>1)
    mergeGameAddPopup(merged.x,merged.y-merged.radius-30,`COMBO ×${multiplier}`,"#ff9bd0",13);
  return true;
}

function mergeGamePair(first,second){
  const dx=second.x-first.x;
  const dy=second.y-first.y;
  const distance=Math.hypot(dx,dy);
  const minimumDistance=first.radius+second.radius;
  if(distance>=minimumDistance)
    return false;

  const nx=distance>0?dx/distance:1;
  const ny=distance>0?dy/distance:0;
  if(first.level===second.level&&first.level<mergeGameMaximumLevel)
    return mergeGameFuse(first,second);

  const overlap=minimumDistance-distance;
  first.x-=nx*overlap*.5;
  first.y-=ny*overlap*.5;
  second.x+=nx*overlap*.5;
  second.y+=ny*overlap*.5;
  const relativeVelocity=(second.vx-first.vx)*nx+(second.vy-first.vy)*ny;
  if(relativeVelocity<0){
    const impulse=-(1.08*relativeVelocity)*.5;
    first.vx-=impulse*nx;
    first.vy-=impulse*ny;
    second.vx+=impulse*nx;
    second.vy+=impulse*ny;
  }
  return false;
}

function mergeGameLosing(){
  const line=mergeGameLossLine();
  return mergeGameBalls.some(ball=>ball.enteredPlay&&ball.y-ball.radius<=line);
}

function updateMergeGameEffects(seconds){
  mergeGameClock+=seconds;
  mergeGameShake=Math.max(0,mergeGameShake-seconds*3);
  mergeGameComboTimer=Math.max(0,mergeGameComboTimer-seconds);
  if(mergeGameComboTimer===0)
    mergeGameCombo=0;
  for(let i=mergeGameParticles.length-1;i>=0;i--){
    const p=mergeGameParticles[i];
    p.life-=seconds;
    p.vy+=900*seconds;
    p.x+=p.vx*seconds;
    p.y+=p.vy*seconds;
    if(p.life<=0)
      mergeGameParticles.splice(i,1);
  }
  for(let i=mergeGamePopups.length-1;i>=0;i--){
    const popup=mergeGamePopups[i];
    popup.life-=seconds;
    popup.y-=38*seconds;
    if(popup.life<=0)
      mergeGamePopups.splice(i,1);
  }
}

function updateMergeGame(dt){
  const seconds=Math.min(dt,4)/60;
  updateMergeGameEffects(seconds);
  if(mergeGameOver)
    return;
  const gravity=1600;
  // Dos subpasos: colisiones más estables con bolas rápidas o apiladas.
  const substeps=2;
  const step=seconds/substeps;
  for(let sub=0;sub<substeps;sub++){
    for(const ball of mergeGameBalls){
      ball.age+=step;
      ball.pop=Math.max(0,ball.pop-step*4);
      ball.vy=Math.min(ball.vy+gravity*step,1200);
      ball.x+=ball.vx*step;
      ball.y+=ball.vy*step;
      ball.rotation+=(ball.vx+ball.vy*.3)/ball.radius*step;

      if(ball.x-ball.radius<0){
        ball.x=ball.radius;
        ball.vx=Math.abs(ball.vx)*.55;
      }else if(ball.x+ball.radius>W()){
        ball.x=W()-ball.radius;
        ball.vx=-Math.abs(ball.vx)*.55;
      }
      if(ball.y+ball.radius>H()){
        ball.y=H()-ball.radius;
        ball.vy=-Math.abs(ball.vy)*.12;
        ball.vx*=.985;
        if(Math.abs(ball.vy)<24)
          ball.vy=0;
      }
      if(ball.y-ball.radius>mergeGameLossLine())
        ball.enteredPlay=true;
    }

    let merged=true;
    let mergeCount=0;
    while(merged&&mergeCount<20){
      merged=false;
      for(let i=0;i<mergeGameBalls.length&&!merged;i++){
        for(let j=i+1;j<mergeGameBalls.length;j++){
          if(mergeGamePair(mergeGameBalls[i],mergeGameBalls[j])){
            merged=true;
            mergeCount++;
            break;
          }
        }
      }
    }

    for(let pass=0;pass<2;pass++){
      for(let i=0;i<mergeGameBalls.length;i++){
        for(let j=i+1;j<mergeGameBalls.length;j++)
          mergeGamePair(mergeGameBalls[i],mergeGameBalls[j]);
      }
    }
  }

  if(mergeGameLosing()){
    mergeGameOver=true;
    saveMergeGameBestScore();
    document.getElementById("mergeGameStatus").textContent="Fin de la partida. Pulsa Vaciar para volver a jugar.";
  }
}

function drawMergeGlowBall(ball){
  const gradient=ctx.createRadialGradient(
    ball.x-ball.radius*.35,
    ball.y-ball.radius*.4,
    ball.radius*.08,
    ball.x,
    ball.y,
    ball.radius
  );
  gradient.addColorStop(0,"#ffffff");
  gradient.addColorStop(.16,mergeGamePaletteColor(mergeGameColors,ball.level));
  gradient.addColorStop(1,"#171a32");
  ctx.beginPath();
  ctx.arc(ball.x,ball.y,ball.radius,0,Math.PI*2);
  ctx.fillStyle=gradient;
  ctx.shadowColor=mergeGamePaletteColor(mergeGameColors,ball.level);
  ctx.shadowBlur=14;
  ctx.fill();
  ctx.shadowBlur=0;
  ctx.strokeStyle="rgba(255,255,255,.55)";
  ctx.lineWidth=1.5;
  ctx.stroke();
  drawMergeNumber(ball);
}

function drawMergeBilliardBall(ball){
  const color=mergeGamePaletteColor(mergeGameBilliardColors,ball.level);
  ctx.save();
  ctx.translate(ball.x,ball.y);
  ctx.rotate(ball.rotation);
  ctx.beginPath();
  ctx.arc(0,0,ball.radius,0,Math.PI*2);
  ctx.clip();
  ctx.fillStyle=color;
  ctx.fillRect(-ball.radius,-ball.radius,ball.radius*2,ball.radius*2);
  if(ball.level>=9){
    ctx.fillStyle="#f8f8f3";
    ctx.fillRect(-ball.radius,-ball.radius*.36,ball.radius*2,ball.radius*.72);
  }
  const patchRadius=Math.max(6,ball.radius*.4);
  ctx.beginPath();
  ctx.arc(0,0,patchRadius,0,Math.PI*2);
  ctx.fillStyle="#fff";
  ctx.fill();
  ctx.strokeStyle="rgba(10,13,24,.3)";
  ctx.lineWidth=1;
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(ball.x,ball.y,ball.radius,0,Math.PI*2);
  ctx.strokeStyle="rgba(255,255,255,.5)";
  ctx.lineWidth=1.5;
  ctx.stroke();
  drawMergeNumber(ball);
}

function drawMergePlanetSurface(ball){
  const level=ball.level;
  const radius=ball.radius;
  ctx.save();
  ctx.translate(ball.x,ball.y);
  ctx.rotate(ball.rotation);
  ctx.beginPath();
  ctx.arc(0,0,radius,0,Math.PI*2);
  ctx.clip();
  if(level<=8){
    const color=mergeGamePlanetColors[level-1];
    ctx.fillStyle=color;
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
    if(level===3){
      ctx.fillStyle="#68ba71";
      ctx.beginPath();
      ctx.ellipse(-radius*.25,-radius*.1,radius*.5,radius*.25,-.55,0,Math.PI*2);
      ctx.ellipse(radius*.36,radius*.31,radius*.35,radius*.19,.3,0,Math.PI*2);
      ctx.fill();
      ctx.fillStyle="rgba(255,255,255,.7)";
      ctx.fillRect(-radius,-radius*.72,radius*2,radius*.12);
    }else if(level===5||level===6){
      for(let band=-2;band<=2;band++){
        ctx.fillStyle=`rgba(255,235,190,${.14+Math.abs(band)*.035})`;
        ctx.fillRect(-radius,radius*band*.23,radius*2,radius*.11);
      }
    }else if(level===4){
      ctx.fillStyle="rgba(111,40,36,.6)";
      for(let i=0;i<5;i++){
        ctx.beginPath();
        ctx.ellipse(Math.sin(i*3.1)*radius*.5,-radius*.6+i*radius*.31,radius*.42,radius*.06,-.14,0,Math.PI*2);
        ctx.fill();
      }
    }
    if(level===6||level===7){
      ctx.strokeStyle="rgba(247,222,163,.72)";
      ctx.lineWidth=Math.max(2,radius*.12);
      ctx.beginPath();
      ctx.ellipse(0,0,radius*1.3,radius*.32,-.25,0,Math.PI*2);
      ctx.stroke();
    }
  }else if(level===9){
    ctx.fillStyle="#ff9c30";
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
    const sun=ctx.createRadialGradient(-radius*.2,-radius*.24,2,0,0,radius);
    sun.addColorStop(0,"#fff9bc");
    sun.addColorStop(.48,"#ffd14d");
    sun.addColorStop(1,"#f05c24");
    ctx.fillStyle=sun;
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.strokeStyle="rgba(255,235,127,.48)";
    ctx.lineWidth=1;
    for(let i=0;i<4;i++){
      ctx.beginPath();
      ctx.arc(0,0,radius*(.48+i*.14),0,Math.PI*2);
      ctx.stroke();
    }
  }else if(level===10){
    ctx.fillStyle="#12192b";
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
    for(let i=0;i<5;i++){
      const orbit=radius*(.25+i*.12);
      ctx.strokeStyle="rgba(192,210,255,.38)";
      ctx.lineWidth=1;
      ctx.beginPath();
      ctx.ellipse(0,0,orbit,orbit*.44,(i%2)*.65,0,Math.PI*2);
      ctx.stroke();
      const angle=ball.rotation*(i%2?-.55:.55)+i*1.7;
      ctx.beginPath();
      ctx.arc(Math.cos(angle)*orbit,Math.sin(angle)*orbit*.44,Math.max(2,radius*.085),0,Math.PI*2);
      ctx.fillStyle=mergeGamePlanetColors[i%8];
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0,0,radius*.13,0,Math.PI*2);
    ctx.fillStyle="#ffd166";
    ctx.fill();
  }else if(level===11){
    ctx.fillStyle="#070710";
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.save();
    ctx.rotate(-.32);
    ctx.strokeStyle="#ff9d52";
    ctx.shadowColor="#ff6d3a";
    ctx.shadowBlur=8;
    ctx.lineWidth=Math.max(2,radius*.18);
    ctx.beginPath();
    ctx.ellipse(0,0,radius*.9,radius*.38,0,0,Math.PI*2);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0,0,radius*.35,0,Math.PI*2);
    ctx.fillStyle="#020207";
    ctx.fill();
  }else{
    const cosmicColors={
      12:["#3c175d","#e477ff","#ffc7ff"],
      13:["#102344","#54d8ff","#d1ffff"],
      14:["#29204b","#a38bff","#fff1b8"],
      15:["#681b24","#ffb347","#fff7c2"],
      16:["#183d32","#6ef0b4","#e3fff1"],
      17:["#482133","#ff70a6","#ffe1ef"],
      18:["#322552","#bc8cff","#f2e7ff"],
      19:["#49351c","#ffd166","#fff5d6"],
      20:["#16354a","#58d8ff","#e1fbff"]
    }[level]||[
      "#183d32","#6ef0b4","#e3fff1"
    ];
    const cosmic=ctx.createRadialGradient(-radius*.24,-radius*.3,radius*.04,0,0,radius*1.15);
    cosmic.addColorStop(0,cosmicColors[2]);
    cosmic.addColorStop(.28,cosmicColors[1]);
    cosmic.addColorStop(1,cosmicColors[0]);
    ctx.fillStyle=cosmic;
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.save();
    ctx.rotate(ball.rotation*.45);
    ctx.strokeStyle=`${cosmicColors[2]}99`;
    ctx.lineWidth=Math.max(1.5,radius*.025);
    for(let ray=0;ray<12;ray++){
      const angle=ray*Math.PI/6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle)*radius*.22,Math.sin(angle)*radius*.22);
      ctx.lineTo(Math.cos(angle)*radius*.92,Math.sin(angle)*radius*.92);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0,0,radius*(level===15 ? .26 : .17),0,Math.PI*2);
    ctx.fillStyle=cosmicColors[2];
    ctx.shadowColor=cosmicColors[1];
    ctx.shadowBlur=radius*.24;
    ctx.fill();
    ctx.shadowBlur=0;
  }
  const shade=ctx.createRadialGradient(-radius*.35,-radius*.4,radius*.04,0,0,radius*1.15);
  shade.addColorStop(0,"rgba(255,255,255,.22)");
  shade.addColorStop(.56,"rgba(255,255,255,0)");
  shade.addColorStop(1,"rgba(0,0,0,.58)");
  ctx.fillStyle=shade;
  ctx.fillRect(-radius,-radius,radius*2,radius*2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(ball.x,ball.y,radius,0,Math.PI*2);
  ctx.strokeStyle="rgba(255,255,255,.58)";
  ctx.lineWidth=1.5;
  ctx.stroke();
  drawMergeNumber(ball);
}

function drawMergeNumber(ball){
  const style=getEffectSettings("merge").ballStyle;
  const billiards=style==="billiards";
  ctx.save();
  ctx.translate(ball.x,ball.y);
  ctx.rotate(ball.rotation);
  if(billiards){
    ctx.fillStyle="#11131a";
    ctx.beginPath();
    ctx.arc(0,0,Math.max(5,ball.radius*.34),0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle="#fff";
    ctx.font=`800 ${Math.max(9,ball.radius*.48)}px Inter,system-ui,sans-serif`;
  }else{
    ctx.fillStyle="#fff";
    ctx.font=`800 ${Math.max(12,ball.radius*.78)}px Inter,system-ui,sans-serif`;
  }
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.shadowColor="rgba(0,0,0,.72)";
  ctx.shadowBlur=billiards?0:3;
  ctx.fillText(String(ball.level),0,1);
  ctx.restore();
}

function drawMergeBallBody(ball){
  const style=getEffectSettings("merge").ballStyle;
  const hasRings=mergeGameHasDecorativeRings(ball.level,style);
  if(hasRings){
    const ringColor=ball.level===11
      ? "#ff9d52"
      : ball.level<=8
        ? mergeGamePaletteColor(mergeGamePlanetColors,ball.level)
        : mergeGamePaletteColor(mergeGameColors,ball.level);
    const orbit=ambientClock*.012+ball.rotation*.35+ball.level*.43;
    ctx.save();
    ctx.translate(ball.x,ball.y);
    ctx.rotate(orbit);
    ctx.beginPath();
    ctx.ellipse(0,0,ball.radius*1.24,ball.radius*.43,0,0,Math.PI*2);
    ctx.strokeStyle=ringColor;
    ctx.globalAlpha=.72;
    ctx.lineWidth=Math.max(1.5,ball.radius*.07);
    ctx.shadowColor=ringColor;
    ctx.shadowBlur=10;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0,0,ball.radius*1.12,ball.radius*.3,0,Math.PI*.08,Math.PI*1.08);
    ctx.strokeStyle="rgba(255,255,255,.72)";
    ctx.globalAlpha=.42;
    ctx.lineWidth=Math.max(1,ball.radius*.035);
    ctx.shadowBlur=4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Math.cos(orbit*1.7)*ball.radius*1.24,Math.sin(orbit*1.7)*ball.radius*.43,Math.max(2,ball.radius*.075),0,Math.PI*2);
    ctx.fillStyle=ringColor;
    ctx.globalAlpha=.95;
    ctx.shadowBlur=8;
    ctx.fill();
    ctx.restore();
  }
  if(style==="billiards")
    drawMergeBilliardBall(ball);
  else if(style==="planets")
    drawMergePlanetSurface(ball);
  else
    drawMergeGlowBall(ball);
}

// Anillo que se vacía mientras la bola sigue siendo "reciente" (puede entrar en una fusión triple).
function drawMergeFastRing(ball){
  if(ball.special||ball.age>=mergeGameFastWindow)
    return;
  const left=1-ball.age/mergeGameFastWindow;
  ctx.save();
  ctx.strokeStyle="rgba(255,255,255,.4)";
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.arc(ball.x,ball.y,ball.radius+4,-Math.PI/2,-Math.PI/2+Math.PI*2*left);
  ctx.stroke();
  ctx.restore();
}

// Bola brillante: aura que respira, destellos que orbitan y un barrido de luz.
function drawMergeSpecialAura(ball){
  const still=mergeGameReducedMotion();
  const t=still?0:mergeGameClock*2.4+ball.phase;
  const pulse=.5+.5*Math.sin(t*1.6);
  const color=mergeGamePaletteColor(mergeGameColors,ball.level);
  ctx.save();
  const glow=ctx.createRadialGradient(ball.x,ball.y,ball.radius*.9,ball.x,ball.y,ball.radius*(1.55+pulse*.25));
  glow.addColorStop(0,"rgba(255,236,160,.55)");
  glow.addColorStop(.5,color+"55");
  glow.addColorStop(1,"rgba(255,255,255,0)");
  ctx.fillStyle=glow;
  ctx.beginPath();
  ctx.arc(ball.x,ball.y,ball.radius*(1.55+pulse*.25),0,Math.PI*2);
  ctx.fill();
  ctx.strokeStyle=`rgba(255,240,180,${.45+pulse*.4})`;
  ctx.lineWidth=2;
  ctx.setLineDash([6,7]);
  ctx.lineDashOffset=-t*18;
  ctx.beginPath();
  ctx.arc(ball.x,ball.y,ball.radius+6,0,Math.PI*2);
  ctx.stroke();
  ctx.setLineDash([]);
  for(let i=0;i<4;i++){
    const angle=t*(.9+i*.12)+i*Math.PI*.5;
    const px=ball.x+Math.cos(angle)*(ball.radius+10);
    const py=ball.y+Math.sin(angle)*(ball.radius+10);
    const size=2+((Math.sin(t*3+i*2)+1)*1.4);
    ctx.fillStyle="#fff6c8";
    ctx.beginPath();
    ctx.moveTo(px,py-size*1.6);
    ctx.lineTo(px+size*.5,py-size*.5);
    ctx.lineTo(px+size*1.6,py);
    ctx.lineTo(px+size*.5,py+size*.5);
    ctx.lineTo(px,py+size*1.6);
    ctx.lineTo(px-size*.5,py+size*.5);
    ctx.lineTo(px-size*1.6,py);
    ctx.lineTo(px-size*.5,py-size*.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawMergeBall(ball){
  if(ball.special)
    drawMergeSpecialAura(ball);
  ctx.save();
  if(ball.pop>0){
    const scale=1+Math.sin(ball.pop*Math.PI)*.16+ball.pop*.08;
    ctx.translate(ball.x,ball.y);
    ctx.scale(scale,scale);
    ctx.translate(-ball.x,-ball.y);
  }
  drawMergeBallBody(ball);
  ctx.restore();
  drawMergeFastRing(ball);
}

function mergeGameHasDecorativeRings(level,style){
  return style==="planets"&&(level>=5&&level<=8||level>=11);
}

function drawMergeGame(dt){
  updateMergeGame(dt);
  clear();
  ctx.save();
  if(mergeGameShake>0&&!mergeGameReducedMotion())
    ctx.translate((Math.random()-.5)*mergeGameShake*7,(Math.random()-.5)*mergeGameShake*7);
  const line=mergeGameLossLine();
  const danger=!mergeGameOver&&mergeGameBalls.some(
    ball=>ball.enteredPlay&&ball.y-ball.radius<line+44
  );
  const pulse=danger?.5+.5*Math.sin(mergeGameClock*9):0;
  ctx.save();
  ctx.setLineDash([8,8]);
  ctx.lineWidth=2+pulse*2;
  ctx.strokeStyle=mergeGameOver?"rgba(255,100,118,.9)":`rgba(255,${140-pulse*50},${157-pulse*40},${.78+pulse*.2})`;
  ctx.shadowColor=ctx.strokeStyle;
  ctx.shadowBlur=10+pulse*10;
  ctx.beginPath();
  ctx.moveTo(0,line);
  ctx.lineTo(W(),line);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle=mergeGameOver||danger?"#ff9ba7":"rgba(242,221,230,.78)";
  ctx.font="700 11px Inter,system-ui,sans-serif";
  ctx.textAlign="left";
  ctx.textBaseline="middle";
  ctx.fillText(danger?"¡PELIGRO!":"LÍNEA DE DERROTA",16,line-14);

  for(const ball of mergeGameBalls)
    drawMergeBall(ball);

  for(const p of mergeGameParticles){
    ctx.globalAlpha=Math.max(0,p.life/p.max);
    ctx.fillStyle=p.color;
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.size,0,Math.PI*2);
    ctx.fill();
  }
  ctx.globalAlpha=1;

  ctx.textAlign="center";
  for(const popup of mergeGamePopups){
    ctx.globalAlpha=Math.min(1,popup.life/popup.max*1.6);
    ctx.font=`800 ${popup.size}px Inter,system-ui,sans-serif`;
    ctx.lineWidth=3;
    ctx.strokeStyle="rgba(5,8,18,.7)";
    ctx.strokeText(popup.text,popup.x,popup.y);
    ctx.fillStyle=popup.color;
    ctx.fillText(popup.text,popup.x,popup.y);
  }
  ctx.globalAlpha=1;
  ctx.restore();

  ctx.textAlign="left";
  ctx.fillStyle="rgba(238,242,255,.9)";
  ctx.font="800 14px Inter,system-ui,sans-serif";
  ctx.fillText(`PUNTOS  ${mergeGameScore}`,16,22);
  ctx.textAlign="right";
  ctx.fillText(`RÉCORD  ${mergeGameBestScore}  ·  NIVEL MÁX  ${String(mergeGameBestLevel).padStart(2,"0")}`,W()-16,22);
  if(mergeGameCombo>1){
    ctx.textAlign="center";
    ctx.fillStyle=`rgba(255,155,208,${Math.min(1,mergeGameComboTimer*1.5)})`;
    ctx.font="800 16px Inter,system-ui,sans-serif";
    ctx.fillText(`COMBO ×${Math.min(5,mergeGameCombo)}`,W()/2,22);
  }

  if(mergeGameOver){
    ctx.fillStyle="rgba(5,8,18,.62)";
    ctx.fillRect(0,0,W(),H());
    ctx.textAlign="center";
    ctx.fillStyle="#fff";
    ctx.font="800 32px Inter,system-ui,sans-serif";
    ctx.fillText("Fin de la partida",W()/2,H()/2-14);
    ctx.font="500 15px Inter,system-ui,sans-serif";
    ctx.fillStyle="rgba(238,242,255,.8)";
    ctx.fillText(`${mergeGameScore} puntos${mergeGameScore>=mergeGameBestScore&&mergeGameScore>0?" · ¡nuevo récord!":""}`,W()/2,H()/2+16);
    ctx.fillText("Pulsa «Vaciar» para volver a jugar",W()/2,H()/2+40);
  }else{
    ctx.textAlign="left";
    ctx.fillStyle="rgba(238,242,255,.62)";
    ctx.font="600 12px Inter,system-ui,sans-serif";
    ctx.fillText("Pulsa o mantén pulsado para soltar bolas · ✦ brillante = fusión rápida",16,line+18);
    ctx.fillText("Tres iguales recientes se funden en +2 niveles",16,line+34);
  }
}

document.getElementById("clearMergeGame").addEventListener("click",resetMergeGame);