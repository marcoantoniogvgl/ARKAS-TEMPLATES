// Laberinto circular v4
// - 30 niveles con dos modos: "out" (la bola sale del centro hacia fuera) e "in"
//   (la bola empieza arriba, fuera, y hay que subirla con las tablas para que caiga al centro).
// - Anillos partidos: dos medias paredes del mismo anillo que giran en sentidos opuestos.
// - Peligros: bolas rojas que te eliminan al tocarlas.
// - Objetos: pegamento (lo sueltas cuando quieras), reductor, pluma, hielo y portales.
// - Física por impulsos con colisión de cápsulas, fricción de Coulomb, rebote dependiente de la
//   velocidad y sub-pasos adaptativos. Título, pausa, estrellas, estadísticas, sonido y partículas.

const catchDodgeMaximumLevel=30;
const catchDodgeRecordKey="background-lab.circular-maze.best-level.v1";
const catchDodgeStatsKey="background-lab.circular-maze.stats.v2";
const catchDodgeMuteKey="background-lab.circular-maze.muted.v1";
const catchDodgeBaseGravity=900;
const catchDodgeMaximumSpeed=720;
const catchDodgeRestitution=.3;
const catchDodgeFriction=.55;
const catchDodgeMaximumRotationSpeed=5;
const catchDodgeKeyboardSpeed=1.5;
const catchDodgeAttractSpeed=.55;
const catchDodgeTrailLength=18;
const catchDodgeSkipAfter=150;
const catchDodgeShrinkScale=.55;
const catchDodgeShrinkDuration=9;
const catchDodgeFeatherDuration=9;
const catchDodgeFeatherGravity=.33;
const catchDodgeFreezeDuration=6;
const catchDodgeDeathDuration=.75;
const catchDodgePortalColors=["#ff9f43","#48dbfb","#ff6ec7"];
const catchDodgeVariedFactors=[1,-.7,1.2,-.9,.6,-1.15,.8,-.55,1.05,-.85];

// L(nombre, anillos, ancho de hueco, modo, giro, tablas, extras)
// extras: doubleGap (huecos dobles), split (anillos partidos), hazards (bolas rojas),
//         patrol (las bolas rojas patrullan en vez de orbitar), narrow (huecos estrechos: hace falta "shrink"),
//         items (objetos: glue, shrink, feather, freeze, portal), tip (aviso al empezar).
function L(name,rings,gap,mode,spin,paddles,extra){
  return Object.assign({
    name,rings,gap,mode,spin,paddles,
    doubleGap:0,split:0,hazards:0,patrol:false,narrow:0,items:[],tip:""
  },extra||{});
}

const catchDodgeLevels=[
  L("Primer giro",           4, 4.6, "out","same",     0,{doubleGap:.85}),
  L("Descenso",              4, 5.2, "in", "same",     1,{doubleGap:.7}),
  L("Tablas de madera",      5, 4.0, "out","same",     1,{doubleGap:.5}),
  L("Contramarcha",          5, 4.6, "in", "alternate",1,{doubleGap:.4}),
  L("Doble sentido",         5, 3.6, "out","alternate",2,{doubleGap:.3}),
  L("Cuesta arriba",         5, 4.3, "in", "alternate",1,{doubleGap:.25}),
  L("Engranajes",            6, 3.4, "out","varied",   2,{doubleGap:.15}),
  L("Caída libre",           6, 4.1, "in", "varied",   2,{doubleGap:.15}),
  L("Media luna",            5, 3.6, "out","alternate",1,{split:1,tip:"Las medias paredes de un anillo giran en sentidos opuestos"}),
  L("Pegamento",             5, 4.4, "in", "alternate",1,{items:["glue"],tip:"El pegamento te fija al anillo. Suéltate con Espacio o con el botón"}),
  L("Marea de madera",       7, 3.0, "out","varied",   2,{doubleGap:.1}),
  L("Pozo profundo",         6, 3.8, "in", "varied",   2,{items:["glue"]}),
  L("Centinela",             6, 3.5, "out","alternate",1,{hazards:1,tip:"¡Evita la bola roja! Si la tocas, pierdes el intento"}),
  L("Reductor",              6, 3.4, "out","alternate",1,{narrow:1,items:["shrink"],tip:"Coge el reductor para pasar por el hueco estrecho"}),
  L("Escarcha",              7, 3.2, "out","varied",   1,{hazards:2,items:["freeze"],tip:"El hielo congela las bolas rojas unos segundos"}),
  L("Dos mitades",           6, 3.9, "in", "varied",   1,{split:2}),
  L("Pluma",                 6, 3.9, "in", "varied",   2,{items:["feather"],tip:"La pluma reduce la gravedad: sube la bola con más facilidad"}),
  L("Portales",              7, 3.0, "out","varied",   1,{items:["portal"],tip:"Entra en un portal y saldrás por el otro"}),
  L("Torre doble",           7, 3.7, "in", "varied",   2,{split:2,hazards:1}),
  L("Ojo del huracán",       8, 2.9, "out","varied",   2,{split:2,hazards:1}),
  L("Pegajoso",              7, 3.6, "in", "varied",   2,{items:["glue","glue"],hazards:2}),
  L("Microgalería",          8, 2.9, "out","varied",   2,{narrow:2,items:["shrink","shrink"]}),
  L("Vía láctea",            8, 2.8, "out","varied",   2,{items:["portal","freeze"],hazards:2,patrol:true}),
  L("Reloj de arena",        7, 3.5, "in", "varied",   2,{split:2,narrow:1,items:["shrink"]}),
  L("Patrullas",             9, 2.7, "out","varied",   2,{split:1,hazards:3,patrol:true,items:["freeze"]}),
  L("Cámara acorazada",      8, 3.4, "in", "varied",   2,{split:1,narrow:2,items:["shrink","shrink","glue"]}),
  L("Tormenta",              9, 2.6, "out","varied",   2,{split:3,hazards:2,items:["portal"]}),
  L("Descenso final",        8, 3.4, "in", "varied",   2,{split:2,hazards:2,items:["glue","feather"]}),
  L("Sin margen",           10, 2.5, "out","varied",   3,{split:3,hazards:3,narrow:2,items:["shrink","shrink","freeze"]}),
  L("Gran maestro",          9, 3.3, "in", "varied",   3,{split:3,hazards:3,narrow:1,items:["shrink","glue","feather","freeze"]})
];

// Pantallas: "title" | "levels" | "playing" | "paused" | "transition" | "won"
let catchDodgeScreen="title";
let catchDodgeLevel=1;
let catchDodgeBestLevel=loadCatchDodgeBestLevel();
let catchDodgeTitleChoice=0;
let catchDodgeSelectedLevel=Math.min(catchDodgeBestLevel,catchDodgeMaximumLevel-1);
let catchDodgeStats=loadCatchDodgeStats();
let catchDodgeMuted=loadCatchDodgeMuted();
let catchDodgeAudioContext=null;
let catchDodgeLastKnock=0;
let catchDodgeRunSeed=Math.floor(Math.random()*1e9);
let catchDodgeRingCount=0;
let catchDodgeRings=[];
let catchDodgePaddles=[];
let catchDodgeHazards=[];
let catchDodgeItems=[];
let catchDodgeBaseBallRadius=6;
let catchDodgeBallScale=1;
let catchDodgeShrinkTime=0;
let catchDodgeFeatherTime=0;
let catchDodgeFreezeTime=0;
let catchDodgeHazardTime=0;
let catchDodgePortalLock=0;
let catchDodgeStuck=null;
let catchDodgeDeadTime=0;
let catchDodgeDeathFlash=0;
let catchDodgeStuckItem=null;
let catchDodgeReleaseButton=null;
let catchDodgeMaxFactor=1;
let catchDodgeBallX=0;
let catchDodgeBallY=0;
let catchDodgeBallVelocityX=0;
let catchDodgeBallVelocityY=0;
let catchDodgeBallRadius=6;
let catchDodgeBallSpin=0;
let catchDodgeBallRotation=0;
let catchDodgeMazeRotation=0;
let catchDodgeRotationVelocity=0;
let catchDodgeRotationDirection=0;
let catchDodgeDragDelta=0;
let catchDodgePassedRings=0;
let catchDodgeLevelTransition=0;
let catchDodgeOver=false;
let catchDodgeDraggingPointer=null;
let catchDodgeLastPointerAngle=0;
let catchDodgeRunTime=0;
let catchDodgeLevelTime=0;
let catchDodgeAttempt=1;
let catchDodgeBannerTime=0;
let catchDodgeFlash=0;
let catchDodgeShake=0;
let catchDodgeImpact=0;
let catchDodgeClock=0;
let catchDodgeLastStars=0;
let catchDodgeLastTime=0;
let catchDodgeTrail=[];
let catchDodgeParticles=[];

/* ---------- Almacenamiento ---------- */

function loadCatchDodgeBestLevel(){
  try{
    const saved=Number(localStorage.getItem(catchDodgeRecordKey));
    return Number.isInteger(saved)&&saved>=0&&saved<=catchDodgeMaximumLevel?saved:0;
  }catch(error){
    console.error("No se pudo leer el récord del Laberinto circular.",error);
    return 0;
  }
}

function saveCatchDodgeBestLevel(level){
  if(level<=catchDodgeBestLevel)
    return;
  catchDodgeBestLevel=level;
  try{
    localStorage.setItem(catchDodgeRecordKey,String(level));
  }catch(error){
    console.error("No se pudo guardar el récord del Laberinto circular.",error);
    const status=document.getElementById("catchGameStatus");
    if(status)
      status.textContent="No se pudo guardar el récord en este navegador.";
  }
}

function catchDodgeEmptyStats(){
  return {
    stars:new Array(catchDodgeMaximumLevel).fill(0),
    times:new Array(catchDodgeMaximumLevel).fill(0)
  };
}

function loadCatchDodgeStats(){
  const empty=catchDodgeEmptyStats();
  try{
    const parsed=JSON.parse(localStorage.getItem(catchDodgeStatsKey)||"null");
    if(!parsed||!Array.isArray(parsed.stars)||!Array.isArray(parsed.times))
      return empty;
    for(let index=0;index<catchDodgeMaximumLevel;index++){
      const stars=Number(parsed.stars[index]);
      const time=Number(parsed.times[index]);
      if(Number.isInteger(stars)&&stars>=0&&stars<=3)
        empty.stars[index]=stars;
      if(Number.isFinite(time)&&time>0)
        empty.times[index]=time;
    }
    return empty;
  }catch(error){
    console.error("No se pudieron leer las estadísticas del Laberinto circular.",error);
    return empty;
  }
}

function saveCatchDodgeStats(){
  try{
    localStorage.setItem(catchDodgeStatsKey,JSON.stringify(catchDodgeStats));
  }catch(error){
    console.error("No se pudieron guardar las estadísticas del Laberinto circular.",error);
  }
}

function loadCatchDodgeMuted(){
  try{
    return localStorage.getItem(catchDodgeMuteKey)==="1";
  }catch(error){
    return false;
  }
}

function catchDodgeTotalStars(){
  return catchDodgeStats.stars.reduce((sum,value)=>sum+value,0);
}

/* ---------- Sonido ---------- */

function catchDodgeEnsureAudio(){
  if(catchDodgeMuted)
    return null;
  try{
    if(!catchDodgeAudioContext){
      const AudioContextClass=window.AudioContext||window.webkitAudioContext;
      if(!AudioContextClass)
        return null;
      catchDodgeAudioContext=new AudioContextClass();
    }
    if(catchDodgeAudioContext.state==="suspended")
      catchDodgeAudioContext.resume();
    return catchDodgeAudioContext;
  }catch(error){
    return null;
  }
}

function catchDodgeTone(frequency,duration,type,volume,slideTo,delay=0){
  const audio=catchDodgeAudioContext;
  if(!audio||catchDodgeMuted||audio.state!=="running")
    return;
  try{
    const start=audio.currentTime+delay;
    const oscillator=audio.createOscillator();
    const gain=audio.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(frequency,start);
    if(slideTo)
      oscillator.frequency.exponentialRampToValueAtTime(slideTo,start+duration);
    gain.gain.setValueAtTime(volume,start);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start+duration+.03);
  }catch(error){
    console.error("No se pudo reproducir el sonido del Laberinto circular.",error);
  }
}

function catchDodgeKnock(impulse){
  if(impulse<70||catchDodgeClock-catchDodgeLastKnock<.05)
    return;
  catchDodgeLastKnock=catchDodgeClock;
  const strength=Math.min(1,impulse/520);
  catchDodgeTone(
    120+Math.random()*50+strength*60,
    .05+strength*.08,
    "triangle",
    .02+strength*.07,
    60
  );
}

function catchDodgeToggleMute(){
  catchDodgeMuted=!catchDodgeMuted;
  try{
    localStorage.setItem(catchDodgeMuteKey,catchDodgeMuted?"1":"0");
  }catch(error){
    console.error("No se pudo guardar la preferencia de sonido.",error);
  }
  if(!catchDodgeMuted)
    catchDodgeEnsureAudio();
}

/* ---------- Utilidades ---------- */

function catchDodgeNormalizeAngle(angle){
  const fullTurn=Math.PI*2;
  return ((angle%fullTurn)+fullTurn)%fullTurn;
}

function catchDodgeAngleDifference(first,second){
  return Math.atan2(Math.sin(first-second),Math.cos(first-second));
}

function catchDodgeCreateRandom(seed){
  let state=seed|0;
  return function(){
    state=state+0x6D2B79F5|0;
    let value=Math.imul(state^state>>>15,1|state);
    value=value+Math.imul(value^value>>>7,61|value)^value;
    return ((value^value>>>14)>>>0)/4294967296;
  };
}

function catchDodgeFormatTime(totalSeconds){
  const safe=Math.max(0,totalSeconds);
  const minutes=Math.floor(safe/60);
  const seconds=Math.floor(safe%60);
  return `${minutes}:${String(seconds).padStart(2,"0")}`;
}

function catchDodgeParTime(level){
  return 18+level*6;
}

function catchDodgeStarText(count){
  return "★".repeat(count)+"☆".repeat(3-count);
}

function catchDodgeConfig(){
  return catchDodgeLevels[catchDodgeLevel-1];
}

function catchDodgeIsInward(){
  return catchDodgeConfig().mode==="in";
}

// Anillos que hay que cruzar para ganar.
function catchDodgeGoalRings(){
  return catchDodgeIsInward()?catchDodgeRingCount-1:catchDodgeRingCount;
}

function catchDodgeUi(){
  return Math.min(1,Math.max(.72,Math.min(W(),H())/560));
}

function catchDodgeFont(weight,size){
  return `${weight} ${Math.round(size*catchDodgeUi())}px Inter,system-ui,sans-serif`;
}

/* ---------- Geometría ---------- */

function catchDodgeOuterRadius(){
  return Math.max(70,Math.min(W(),H())*.36);
}

function catchDodgeInnerRadius(){
  return Math.min(42,catchDodgeOuterRadius()*.24);
}

function catchDodgeRingSpacing(){
  return (catchDodgeOuterRadius()-catchDodgeInnerRadius())/
    Math.max(1,catchDodgeRingCount);
}

function catchDodgeRingRadius(index){
  return catchDodgeInnerRadius()+catchDodgeRingSpacing()*(index+1);
}

function catchDodgeWallWidth(){
  return Math.max(1.6,Math.min(13,catchDodgeRingSpacing()*.3));
}

function catchDodgePaddleThickness(){
  return catchDodgeWallWidth()*.8;
}

function catchDodgeComputeBallRadius(){
  return Math.max(1.6,Math.min(7,catchDodgeRingSpacing()*.24));
}

function catchDodgeDistance(){
  return Math.hypot(catchDodgeBallX,catchDodgeBallY);
}

function catchDodgeBallReach(){
  return catchDodgeBallRadius+catchDodgeWallWidth()*.5;
}

function catchDodgeRingRotation(index){
  return catchDodgeMazeRotation*catchDodgeRings[index].factor;
}

function catchDodgeRingAngularVelocity(index){
  return catchDodgeRotationVelocity*catchDodgeRings[index].factor;
}

// Calcula la anchura angular de cada hueco y los arcos sólidos (cada arco gira con su propio factor).
function catchDodgeLayoutRings(){
  const base=catchDodgeBaseBallRadius;
  const wall=catchDodgeWallWidth();
  for(let index=0;index<catchDodgeRingCount;index++){
    const ring=catchDodgeRings[index];
    const radius=catchDodgeRingRadius(index);
    ring.arcs=[];
    if(ring.split){
      // Dos medias paredes que giran en sentidos opuestos: los huecos se abren y se cierran.
      const width=Math.min(1.7,(base*2*ring.splitFactor+wall)/radius);
      const span=Math.PI-width;
      ring.arcs.push({start:width*.5,span,factor:ring.factor});
      ring.arcs.push({start:Math.PI+width*.5,span,factor:-ring.factor});
      continue;
    }
    for(const gap of ring.gaps){
      gap.width=Math.min(2.4,(base*2*gap.factor+wall)/radius);
    }
    const count=ring.gaps.length;
    if(!count){
      ring.arcs.push({start:0,span:Math.PI*2,factor:ring.factor});
      continue;
    }
    for(let gapIndex=0;gapIndex<count;gapIndex++){
      const current=ring.gaps[gapIndex];
      const next=ring.gaps[(gapIndex+1)%count];
      const start=catchDodgeNormalizeAngle(current.center+current.width*.5);
      const end=catchDodgeNormalizeAngle(next.center-next.width*.5);
      const span=count===1?Math.PI*2-current.width:catchDodgeNormalizeAngle(end-start);
      if(span>.02)
        ring.arcs.push({start,span,factor:ring.factor});
    }
  }
}

/* ---------- Generación de niveles ---------- */

function catchDodgeTakeRandom(random,list){
  return list.splice(Math.floor(random()*list.length),1)[0];
}

function catchDodgeBuildLevel(){
  const config=catchDodgeConfig();
  const inward=config.mode==="in";
  const count=catchDodgeRingCount;
  const random=catchDodgeCreateRandom(catchDodgeRunSeed+catchDodgeLevel*7919);
  const flip=random()<.5?-1:1;
  catchDodgeRings=[];
  catchDodgePaddles=[];
  catchDodgeHazards=[];
  catchDodgeItems=[];
  catchDodgeMaxFactor=1;

  // Anillos partidos y anillos con hueco estrecho.
  const splitPool=[];
  const lowSplit=inward?0:1;
  const highSplit=inward?count-3:count-2;
  for(let index=lowSplit;index<=highSplit;index++)
    splitPool.push(index);
  const splitSet=new Set();
  for(let n=0;n<config.split&&splitPool.length;n++)
    splitSet.add(catchDodgeTakeRandom(random,splitPool));

  const narrowPool=[];
  const lowNarrow=inward?0:1;
  const highNarrow=inward?count-2:count-1;
  for(let index=lowNarrow;index<=highNarrow;index++)
    if(!splitSet.has(index))
      narrowPool.push(index);
  const narrowList=[];
  for(let n=0;n<config.narrow&&narrowPool.length;n++)
    narrowList.push(catchDodgeTakeRandom(random,narrowPool));
  narrowList.sort((first,second)=>inward?second-first:first-second);
  const narrowSet=new Set(narrowList);

  for(let index=0;index<count;index++){
    let factor=1;
    if(config.spin==="alternate")
      factor=(index%2?-1:1)*flip;
    else if(config.spin==="varied")
      factor=catchDodgeVariedFactors[index%catchDodgeVariedFactors.length]*flip;
    else
      factor=flip;
    catchDodgeMaxFactor=Math.max(catchDodgeMaxFactor,Math.abs(factor));

    // En modo "in" el anillo exterior es una carcasa cerrada.
    if(inward&&index===count-1){
      catchDodgeRings.push({factor,gaps:[],arcs:[],split:false});
      continue;
    }
    if(splitSet.has(index)){
      catchDodgeRings.push({factor,gaps:[],arcs:[],split:true,splitFactor:config.gap});
      continue;
    }

    let center=random()*Math.PI*2;
    const previous=catchDodgeRings[index-1];
    if(previous&&previous.gaps.length){
      for(let attempt=0;attempt<12;attempt++){
        if(Math.abs(catchDodgeAngleDifference(center,previous.gaps[0].center))>=1.3)
          break;
        center=random()*Math.PI*2;
      }
    }
    const narrow=narrowSet.has(index);
    const gapFactor=narrow?.86:config.gap;
    const gaps=[{center:catchDodgeNormalizeAngle(center),factor:gapFactor,width:0}];
    if(!narrow&&random()<config.doubleGap){
      gaps.push({
        center:catchDodgeNormalizeAngle(center+Math.PI+(random()-.5)*1.1),
        factor:gapFactor,
        width:0
      });
    }
    gaps.sort((first,second)=>first.center-second.center);
    catchDodgeRings.push({factor,gaps,arcs:[],split:false,narrow});
  }

  // Tablas de madera: radiales, fijadas al anillo exterior de cada pasillo.
  for(let corridor=1;corridor<count;corridor++){
    let amount=0;
    if(inward)
      amount=1+Math.floor(random()*Math.max(1,Math.min(2,config.paddles)));
    else if(config.paddles>0&&random()<.65)
      amount=1+Math.floor(random()*Math.min(2,config.paddles));
    const placed=[];
    const ring=catchDodgeRings[corridor];
    for(let paddle=0;paddle<amount;paddle++){
      for(let attempt=0;attempt<24;attempt++){
        const angle=random()*Math.PI*2;
        const farFromPaddles=placed.every(other=>
          Math.abs(catchDodgeAngleDifference(other,angle))>.9
        );
        const farFromGaps=ring.gaps.every(gap=>
          Math.abs(catchDodgeAngleDifference(gap.center,angle))>.75
        );
        if(farFromPaddles&&farFromGaps){
          placed.push(angle);
          catchDodgePaddles.push({corridor,angle});
          break;
        }
      }
    }
  }

  // Bolas rojas: orbitan o patrullan por un pasillo (siguen la rotación de su anillo).
  const hazardPool=[];
  const highHazard=inward?count-2:count-1;
  for(let corridor=1;corridor<=highHazard;corridor++)
    hazardPool.push(corridor);
  const pace=.85+(catchDodgeLevel-1)*.018;
  for(let n=0;n<config.hazards;n++){
    if(!hazardPool.length)
      for(let corridor=1;corridor<=highHazard;corridor++)
        hazardPool.push(corridor);
    const corridor=catchDodgeTakeRandom(random,hazardPool);
    const direction=random()<.5?-1:1;
    catchDodgeHazards.push({
      corridor,
      kind:config.patrol?"patrol":"orbit",
      phase:random()*Math.PI*2,
      speed:config.patrol
        ? (.9+random()*.7)*pace
        : (.32+random()*.38)*pace*direction,
      amp:.55+random()*.6
    });
  }

  // Objetos.
  const queue=narrowList.slice();
  const itemCorridors=[];
  for(let corridor=1;corridor<count;corridor++)
    itemCorridors.push(corridor);
  const placeItem=(type,corridor,extra)=>{
    for(let attempt=0;attempt<30;attempt++){
      const angle=random()*Math.PI*2;
      const nearPaddle=catchDodgePaddles.some(paddle=>
        paddle.corridor===corridor&&
        Math.abs(catchDodgeAngleDifference(paddle.angle,angle))<.55
      );
      const nearItem=catchDodgeItems.some(item=>
        item.corridor===corridor&&
        Math.abs(catchDodgeAngleDifference(item.angle,angle))<.7
      );
      const nearSpawn=inward&&corridor===count-1&&
        Math.abs(catchDodgeAngleDifference(angle,-Math.PI/2))<.8;
      if(nearPaddle||nearItem||nearSpawn)
        continue;
      const item=Object.assign({
        type,corridor,angle,taken:false,armed:true,pair:-1,mate:-1
      },extra||{});
      catchDodgeItems.push(item);
      return catchDodgeItems.length-1;
    }
    return -1;
  };
  for(const type of config.items){
    if(type==="portal"){
      const pool=itemCorridors.slice();
      const first=catchDodgeTakeRandom(random,pool);
      const second=catchDodgeTakeRandom(random,pool.length?pool:itemCorridors.slice());
      const colorIndex=catchDodgeItems.filter(item=>item.type==="portal").length/2;
      const a=placeItem("portal",first,{pair:colorIndex});
      const b=placeItem("portal",second,{pair:colorIndex});
      if(a>=0&&b>=0){
        catchDodgeItems[a].mate=b;
        catchDodgeItems[b].mate=a;
      }
      continue;
    }
    let corridor;
    if(type==="shrink"&&queue.length){
      const ringIndex=queue.shift();
      corridor=clamp(inward?ringIndex+1:ringIndex,1,count-1);
    }else{
      corridor=itemCorridors[Math.floor(random()*itemCorridors.length)];
    }
    placeItem(type,corridor);
  }
}

function catchDodgeSpawnBall(){
  catchDodgeBallVelocityX=0;
  catchDodgeBallVelocityY=0;
  catchDodgeBallSpin=0;
  catchDodgeBallRotation=0;
  if(catchDodgeIsInward()){
    const middle=(
      catchDodgeRingRadius(catchDodgeRingCount-2)+
      catchDodgeRingRadius(catchDodgeRingCount-1)
    )*.5;
    catchDodgeBallX=0;
    catchDodgeBallY=-middle;
  }else{
    catchDodgeBallX=0;
    catchDodgeBallY=0;
  }
  catchDodgeTrail=[];
}

/* ---------- Física ---------- */

// Impulso de contacto: rebote que depende de la velocidad + fricción de Coulomb con giro de la bola.
function catchDodgeContact(normalX,normalY,wallVelocityX,wallVelocityY){
  const radius=catchDodgeBallRadius;
  const relativeNormal=
    (catchDodgeBallVelocityX-wallVelocityX)*normalX+
    (catchDodgeBallVelocityY-wallVelocityY)*normalY;
  if(relativeNormal>=0)
    return 0;
  const speed=-relativeNormal;
  const bounce=speed>150
    ? catchDodgeRestitution
    : speed>55
      ? catchDodgeRestitution*(speed-55)/95
      : 0;
  const normalImpulse=-(1+bounce)*relativeNormal;
  catchDodgeBallVelocityX+=normalX*normalImpulse;
  catchDodgeBallVelocityY+=normalY*normalImpulse;

  const tangentX=-normalY;
  const tangentY=normalX;
  const slip=
    (catchDodgeBallVelocityX-wallVelocityX)*tangentX+
    (catchDodgeBallVelocityY-wallVelocityY)*tangentY-
    catchDodgeBallSpin*radius;
  const limit=catchDodgeFriction*normalImpulse;
  const tangentImpulse=clamp(-slip/3,-limit,limit);
  catchDodgeBallVelocityX+=tangentX*tangentImpulse;
  catchDodgeBallVelocityY+=tangentY*tangentImpulse;
  catchDodgeBallSpin-=2*tangentImpulse/radius;

  if(normalImpulse>catchDodgeImpact)
    catchDodgeImpact=normalImpulse;
  catchDodgeKnock(normalImpulse);
  return normalImpulse;
}

// Resuelve la colisión contra una cápsula cuyo punto más cercano ya se conoce.
function catchDodgeResolveAgainst(
  closestX,
  closestY,
  reach,
  angularVelocity,
  fallbackX,
  fallbackY
){
  const differenceX=catchDodgeBallX-closestX;
  const differenceY=catchDodgeBallY-closestY;
  const distance=Math.hypot(differenceX,differenceY);
  if(distance>=reach)
    return;
  let normalX;
  let normalY;
  if(distance>1e-6){
    normalX=differenceX/distance;
    normalY=differenceY/distance;
  }else{
    normalX=fallbackX;
    normalY=fallbackY;
  }
  const push=reach-distance+.02;
  catchDodgeBallX+=normalX*push;
  catchDodgeBallY+=normalY*push;
  catchDodgeContact(
    normalX,
    normalY,
    -angularVelocity*closestY,
    angularVelocity*closestX
  );
}

function catchDodgeCollideRing(index){
  const ring=catchDodgeRings[index];
  const radius=catchDodgeRingRadius(index);
  const reach=catchDodgeBallReach();
  for(const arc of ring.arcs){
    const distance=catchDodgeDistance();
    if(Math.abs(distance-radius)>reach)
      return;
    const angle=Math.atan2(catchDodgeBallY,catchDodgeBallX);
    const rotation=catchDodgeMazeRotation*arc.factor;
    const offset=catchDodgeNormalizeAngle(
      catchDodgeNormalizeAngle(angle-rotation)-arc.start
    );
    let pointAngle=angle;
    if(offset>arc.span){
      const beyondEnd=offset-arc.span;
      const beforeStart=Math.PI*2-offset;
      pointAngle=(beyondEnd<beforeStart?arc.start+arc.span:arc.start)+rotation;
    }
    const radialSign=distance>=radius?1:-1;
    catchDodgeResolveAgainst(
      Math.cos(pointAngle)*radius,
      Math.sin(pointAngle)*radius,
      reach,
      catchDodgeRotationVelocity*arc.factor,
      Math.cos(angle)*radialSign,
      Math.sin(angle)*radialSign
    );
  }
}

function catchDodgeCollidePaddles(){
  const half=catchDodgeWallWidth()*.5;
  const paddleHalf=catchDodgePaddleThickness()*.5;
  const reach=catchDodgeBallRadius+paddleHalf;
  for(const paddle of catchDodgePaddles){
    const inner=catchDodgeRingRadius(paddle.corridor-1)+half+paddleHalf;
    const outer=catchDodgeRingRadius(paddle.corridor)-half-paddleHalf;
    if(outer<=inner)
      continue;
    const angle=paddle.angle+catchDodgeRingRotation(paddle.corridor);
    const directionX=Math.cos(angle);
    const directionY=Math.sin(angle);
    const along=clamp(
      catchDodgeBallX*directionX+catchDodgeBallY*directionY,
      inner,
      outer
    );
    catchDodgeResolveAgainst(
      directionX*along,
      directionY*along,
      reach,
      catchDodgeRingAngularVelocity(paddle.corridor),
      -directionY,
      directionX
    );
  }
}

function catchDodgeComputePassed(){
  const distance=catchDodgeDistance();
  const reach=catchDodgeBallReach();
  let passed=0;
  if(catchDodgeIsInward()){
    for(
      let index=catchDodgeRingCount-2;
      index>=0&&distance<catchDodgeRingRadius(index)-reach;
      index--
    )
      passed++;
  }else{
    while(
      passed<catchDodgeRingCount&&
      distance>catchDodgeRingRadius(passed)+reach
    )
      passed++;
  }
  return passed;
}

/* ---------- Peligros y objetos ---------- */

function catchDodgeCorridorRadius(corridor){
  return (catchDodgeRingRadius(corridor-1)+catchDodgeRingRadius(corridor))*.5;
}

function catchDodgeObjectRadius(){
  return Math.max(
    2,
    Math.min(
      catchDodgeBaseBallRadius*1.05,
      (catchDodgeRingSpacing()-catchDodgeWallWidth())*.34
    )
  );
}

function catchDodgeHazardPosition(hazard){
  const time=catchDodgeHazardTime;
  const local=hazard.kind==="patrol"
    ? hazard.phase+hazard.amp*Math.sin(hazard.speed*time)
    : hazard.phase+hazard.speed*time;
  const angle=catchDodgeRingRotation(hazard.corridor)+local;
  const radius=catchDodgeCorridorRadius(hazard.corridor);
  return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius,angle};
}

function catchDodgeItemPosition(item){
  const angle=catchDodgeRingRotation(item.corridor)+item.angle;
  const radius=catchDodgeCorridorRadius(item.corridor);
  return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius,angle};
}

// La bola solo vuelve a su tamaño si no está dentro de la franja de un anillo.
function catchDodgeCanGrow(){
  const margin=catchDodgeBaseBallRadius+catchDodgeWallWidth()*.5+1;
  const distance=catchDodgeDistance();
  for(let index=0;index<catchDodgeRingCount;index++)
    if(Math.abs(distance-catchDodgeRingRadius(index))<margin)
      return false;
  return true;
}

function catchDodgeStickBall(){
  const item=catchDodgeStuckItem;
  const corridor=item.corridor;
  const reach=catchDodgeBallReach();
  const low=catchDodgeRingRadius(corridor-1)+reach+.3;
  const high=catchDodgeRingRadius(corridor)-reach-.3;
  const distance=catchDodgeDistance();
  const radius=high>low?clamp(distance,low,high):catchDodgeCorridorRadius(corridor);
  const angle=Math.atan2(catchDodgeBallY,catchDodgeBallX);
  catchDodgeStuck={
    corridor,
    angle:angle-catchDodgeRingRotation(corridor),
    radius
  };
  catchDodgeBallVelocityX=0;
  catchDodgeBallVelocityY=0;
  catchDodgeBallSpin=0;
  catchDodgeTone(180,.16,"sine",.06,90);
  catchDodgeBallBurst(8,70);
}

function catchDodgeReleaseBall(){
  const stuck=catchDodgeStuck;
  if(!stuck)
    return;
  const angle=catchDodgeRingRotation(stuck.corridor)+stuck.angle;
  const omega=catchDodgeRingAngularVelocity(stuck.corridor);
  catchDodgeBallVelocityX=-Math.sin(angle)*stuck.radius*omega;
  catchDodgeBallVelocityY=Math.cos(angle)*stuck.radius*omega;
  catchDodgeStuck=null;
  catchDodgeStuckItem=null;
  catchDodgeTone(320,.1,"triangle",.05,520);
}

function catchDodgeDie(){
  if(catchDodgeDeadTime>0)
    return;
  catchDodgeStuck=null;
  catchDodgeStuckItem=null;
  catchDodgeDeadTime=catchDodgeDeathDuration;
  catchDodgeShake=9;
  catchDodgeDeathFlash=.55;
  catchDodgeBurst(
    W()*.5+catchDodgeBallX,
    H()*.5+catchDodgeBallY,
    46,
    300,
    "#ff5a5a"
  );
  catchDodgeTone(260,.4,"sawtooth",.07,55);
  catchDodgeTone(130,.5,"square",.04,40,.05);
}

// Devuelve true si la bola ha muerto.
function catchDodgeCheckObjects(){
  const objectRadius=catchDodgeObjectRadius();
  const ballRadius=catchDodgeBallRadius;
  for(const hazard of catchDodgeHazards){
    const position=catchDodgeHazardPosition(hazard);
    if(Math.hypot(catchDodgeBallX-position.x,catchDodgeBallY-position.y)<
        objectRadius*.92+ballRadius*.8){
      catchDodgeDie();
      return true;
    }
  }
  for(const item of catchDodgeItems){
    if(item.taken)
      continue;
    const position=catchDodgeItemPosition(item);
    const distance=Math.hypot(catchDodgeBallX-position.x,catchDodgeBallY-position.y);
    if(distance>=objectRadius+ballRadius){
      if(!item.armed&&distance>objectRadius+ballRadius+3)
        item.armed=true;
      continue;
    }
    if(!item.armed)
      continue;
    if(item.type==="shrink"){
      item.taken=true;
      catchDodgeShrinkTime=catchDodgeShrinkDuration;
      catchDodgeBurst(W()*.5+position.x,H()*.5+position.y,18,140,"#b48cff");
      catchDodgeTone(700,.18,"sine",.05,300);
    }else if(item.type==="feather"){
      item.taken=true;
      catchDodgeFeatherTime=catchDodgeFeatherDuration;
      catchDodgeBurst(W()*.5+position.x,H()*.5+position.y,18,140,"#9fe8ff");
      catchDodgeTone(500,.2,"sine",.05,900);
    }else if(item.type==="freeze"){
      item.taken=true;
      catchDodgeFreezeTime=catchDodgeFreezeDuration;
      catchDodgeBurst(W()*.5+position.x,H()*.5+position.y,22,160,"#7fdcff");
      catchDodgeTone(900,.25,"triangle",.05,400);
    }else if(item.type==="glue"){
      if(!catchDodgeStuck){
        item.armed=false;
        catchDodgeStuckItem=item;
        catchDodgeStickBall();
      }
    }else if(item.type==="portal"){
      const mate=catchDodgeItems[item.mate];
      if(!mate||catchDodgePortalLock>0)
        continue;
      item.armed=false;
      mate.armed=false;
      const target=catchDodgeItemPosition(mate);
      catchDodgeBurst(W()*.5+position.x,H()*.5+position.y,16,120,catchDodgePortalColors[item.pair%3]);
      catchDodgeBallX=target.x;
      catchDodgeBallY=target.y;
      catchDodgeBallVelocityX*=.5;
      catchDodgeBallVelocityY*=.5;
      catchDodgeTrail=[];
      catchDodgePortalLock=.6;
      catchDodgeBurst(W()*.5+target.x,H()*.5+target.y,16,120,catchDodgePortalColors[item.pair%3]);
      catchDodgeTone(300,.22,"sine",.05,1100);
    }
  }
  return false;
}

function catchDodgeBurst(x,y,count,speed,color){
  for(let index=0;index<count;index++){
    const angle=Math.random()*Math.PI*2;
    const magnitude=speed*(.35+Math.random()*.65);
    catchDodgeParticles.push({
      x,
      y,
      velocityX:Math.cos(angle)*magnitude,
      velocityY:Math.sin(angle)*magnitude-speed*.25,
      life:.5+Math.random()*.4,
      maxLife:.9,
      size:1+Math.random()*2,
      color
    });
  }
  if(catchDodgeParticles.length>180)
    catchDodgeParticles.splice(0,catchDodgeParticles.length-180);
}

function catchDodgeBallBurst(count,speed){
  const settings=getEffectSettings("catch");
  catchDodgeBurst(
    W()*.5+catchDodgeBallX,
    H()*.5+catchDodgeBallY,
    count,
    speed,
    settings.color
  );
}

/* ---------- Ciclo de vida ---------- */

function startCatchDodgeLevel(){
  const config=catchDodgeConfig();
  catchDodgeRingCount=config.rings;
  catchDodgeBaseBallRadius=catchDodgeComputeBallRadius();
  catchDodgeBallRadius=catchDodgeBaseBallRadius;
  catchDodgeBuildLevel();
  catchDodgeLayoutRings();
  catchDodgeRestartState();
  catchDodgeAttempt=1;
  catchDodgeBannerTime=config.tip?7:4;
}

// Reinicia bola y laberinto sin regenerar el nivel.
function catchDodgeRestartState(){
  catchDodgeSpawnBall();
  catchDodgeMazeRotation=0;
  catchDodgeRotationVelocity=0;
  catchDodgeRotationDirection=0;
  catchDodgeDragDelta=0;
  catchDodgeDraggingPointer=null;
  catchDodgePassedRings=0;
  catchDodgeLevelTime=0;
  catchDodgeImpact=0;
  catchDodgeParticles=[];
  catchDodgeBallScale=1;
  catchDodgeBallRadius=catchDodgeBaseBallRadius;
  catchDodgeShrinkTime=0;
  catchDodgeFeatherTime=0;
  catchDodgeFreezeTime=0;
  catchDodgeHazardTime=0;
  catchDodgePortalLock=0;
  catchDodgeStuck=null;
  catchDodgeStuckItem=null;
  catchDodgeDeadTime=0;
  for(const item of catchDodgeItems){
    item.taken=false;
    item.armed=true;
  }
}

function restartCatchDodgeLevel(){
  if(catchDodgeScreen!=="playing"&&catchDodgeScreen!=="paused")
    return;
  catchDodgeAttempt++;
  catchDodgeRestartState();
  catchDodgeScreen="playing";
}

function catchDodgeShowTitle(){
  catchDodgeScreen="title";
  catchDodgeTitleChoice=0;
  catchDodgeSelectedLevel=Math.min(catchDodgeBestLevel,catchDodgeMaximumLevel-1);
  catchDodgeOver=false;
  catchDodgeLevelTransition=0;
  catchDodgeLevel=1;
  catchDodgeRunSeed=Math.floor(Math.random()*1e9);
  startCatchDodgeLevel();
}

function catchDodgeBeginRun(startLevel){
  catchDodgeEnsureAudio();
  catchDodgeRunSeed=Math.floor(Math.random()*1e9);
  catchDodgeLevel=Math.max(1,Math.min(catchDodgeMaximumLevel,startLevel));
  catchDodgeOver=false;
  catchDodgeLevelTransition=0;
  catchDodgeRunTime=0;
  catchDodgeScreen="playing";
  startCatchDodgeLevel();
  const status=document.getElementById("catchGameStatus");
  if(status)
    status.textContent="";
}

function resetCatchDodgeGame(){
  catchDodgeShowTitle();
}

function resizeCatchDodgeGame(){
  if(!catchDodgeRings.length)
    return;
  catchDodgeBaseBallRadius=catchDodgeComputeBallRadius();
  catchDodgeBallRadius=catchDodgeBaseBallRadius*catchDodgeBallScale;
  catchDodgeLayoutRings();
  const distance=catchDodgeDistance();
  const maximumDistance=catchDodgeOuterRadius()+catchDodgeBallRadius;
  if(distance>maximumDistance){
    const scale=maximumDistance/distance;
    catchDodgeBallX*=scale;
    catchDodgeBallY*=scale;
  }
}

function catchDodgeTogglePause(){
  if(catchDodgeScreen==="playing"){
    catchDodgeScreen="paused";
    catchDodgeDraggingPointer=null;
    catchDodgeRotationDirection=0;
  }else if(catchDodgeScreen==="paused"){
    catchDodgeScreen="playing";
  }
}

function startCatchDodgeMazeDrag(x,y,pointerId){
  catchDodgeEnsureAudio();
  if(catchDodgeScreen==="title"){
    const buttons=catchDodgeTitleButtonRects();
    const selected=buttons.findIndex(button=>catchDodgePointInRect(x,y,button));
    const hasContinue=catchDodgeBestLevel>0&&catchDodgeBestLevel<catchDodgeMaximumLevel;
    const levelsIndex=hasContinue?2:1;
    if(selected===levelsIndex){
      catchDodgeScreen="levels";
      return;
    }
    if(selected===1&&hasContinue){
      catchDodgeBeginRun(catchDodgeBestLevel+1);
      return;
    }
    catchDodgeBeginRun(1);
    return;
  }
  if(catchDodgeScreen==="levels"){
    const layout=catchDodgeLevelMenuLayout();
    if(catchDodgePointInRect(x,y,layout.back)){
      catchDodgeScreen="title";
      return;
    }
    const selected=layout.tiles.findIndex(tile=>catchDodgePointInRect(x,y,tile));
    if(selected>=0){
      catchDodgeSelectedLevel=selected;
      if(catchDodgeLevelIsUnlocked(selected))
        catchDodgeBeginRun(selected+1);
    }
    return;
  }
  if(catchDodgeScreen==="won"){
    catchDodgeShowTitle();
    return;
  }
  if(catchDodgeScreen==="paused"){
    catchDodgeScreen="playing";
    return;
  }
  if(catchDodgeScreen!=="playing"||catchDodgeDeadTime>0)
    return;
  const button=catchDodgeReleaseButton;
  if(catchDodgeStuck&&button&&x>=button.x&&x<=button.x+button.width&&
      y>=button.y&&y<=button.y+button.height){
    catchDodgeReleaseBall();
    return;
  }
  catchDodgeDraggingPointer=pointerId;
  catchDodgeDragDelta=0;
  catchDodgeLastPointerAngle=Math.atan2(y-H()*.5,x-W()*.5);
  stage.setPointerCapture(pointerId);
}

function moveCatchDodgeMazeDrag(x,y,pointerId){
  if(catchDodgeDraggingPointer!==pointerId)
    return;
  const angle=Math.atan2(y-H()*.5,x-W()*.5);
  catchDodgeDragDelta+=catchDodgeAngleDifference(angle,catchDodgeLastPointerAngle);
  catchDodgeLastPointerAngle=angle;
}

function stopCatchDodgeMazeDrag(pointerId){
  if(catchDodgeDraggingPointer===pointerId)
    catchDodgeDraggingPointer=null;
}

function catchDodgeRecordLevel(level,stars,time){
  const index=level-1;
  if(stars>catchDodgeStats.stars[index])
    catchDodgeStats.stars[index]=stars;
  if(!catchDodgeStats.times[index]||time<catchDodgeStats.times[index])
    catchDodgeStats.times[index]=time;
  saveCatchDodgeStats();
}

// Si se omite el nivel no se guardan estrellas, tiempo ni récord.
function skipCatchDodgeLevel(){
  if(catchDodgeScreen!=="playing"||catchDodgeLevelTime<catchDodgeSkipAfter)
    return;
  finishCatchDodgeLevel(true);
}

function finishCatchDodgeLevel(skipped=false){
  if(catchDodgeScreen==="title"){
    startCatchDodgeLevel();
    return;
  }
  const par=catchDodgeParTime(catchDodgeLevel);
  const stars=skipped
    ? 0
    : catchDodgeLevelTime<=par?3:catchDodgeLevelTime<=par*2?2:1;
  catchDodgeLastStars=stars;
  catchDodgeLastTime=catchDodgeLevelTime;
  if(!skipped){
    catchDodgeRecordLevel(catchDodgeLevel,stars,catchDodgeLevelTime);
    saveCatchDodgeBestLevel(catchDodgeLevel);
    catchDodgeBallBurst(40,280);
    catchDodgeFlash=.5;
    catchDodgeTone(523,.14,"sine",.06,0,0);
    catchDodgeTone(659,.14,"sine",.06,0,.1);
    catchDodgeTone(784,.22,"sine",.06,0,.2);
  }
  if(catchDodgeLevel===catchDodgeMaximumLevel){
    catchDodgeScreen="won";
    catchDodgeOver=true;
    return;
  }
  catchDodgeScreen="transition";
  catchDodgeLevelTransition=1.8;
}

function catchDodgeUpdateEffects(seconds){
  for(let index=catchDodgeParticles.length-1;index>=0;index--){
    const particle=catchDodgeParticles[index];
    particle.life-=seconds;
    if(particle.life<=0){
      catchDodgeParticles.splice(index,1);
      continue;
    }
    particle.velocityY+=520*seconds;
    particle.x+=particle.velocityX*seconds;
    particle.y+=particle.velocityY*seconds;
  }
  catchDodgeFlash=Math.max(0,catchDodgeFlash-seconds);
  catchDodgeDeathFlash=Math.max(0,catchDodgeDeathFlash-seconds);
  catchDodgeShake=Math.max(0,catchDodgeShake-seconds*28);
}

function catchDodgeStepPhysics(step,dragVelocity,dragging,attract){
  const progress=(catchDodgeLevel-1)/(catchDodgeMaximumLevel-1);
  const gravity=catchDodgeBaseGravity*(1+progress*.28)*
    (catchDodgeFeatherTime>0?catchDodgeFeatherGravity:1);

  // Rotación del laberinto: arrastre rígido, teclado con inercia (más pesada en niveles altos).
  let targetVelocity;
  let rate;
  if(dragging){
    targetVelocity=dragVelocity;
    rate=40;
  }else if(attract){
    targetVelocity=catchDodgeAttractSpeed;
    rate=2;
  }else if(catchDodgeRotationDirection!==0){
    targetVelocity=catchDodgeRotationDirection*catchDodgeKeyboardSpeed;
    rate=7*(1-progress*.45);
  }else{
    targetVelocity=0;
    rate=2.6;
  }
  catchDodgeRotationVelocity+=(targetVelocity-catchDodgeRotationVelocity)*
    Math.min(1,step*rate);
  catchDodgeMazeRotation+=catchDodgeRotationVelocity*step;

  // Pegada al anillo: la bola gira con él hasta que el jugador la suelte.
  if(catchDodgeStuck){
    const stuckAngle=catchDodgeRingRotation(catchDodgeStuck.corridor)+catchDodgeStuck.angle;
    catchDodgeBallX=Math.cos(stuckAngle)*catchDodgeStuck.radius;
    catchDodgeBallY=Math.sin(stuckAngle)*catchDodgeStuck.radius;
    catchDodgeBallVelocityX=0;
    catchDodgeBallVelocityY=0;
    return;
  }

  // Bola: gravedad, rozamiento del aire y límite de velocidad.
  catchDodgeBallVelocityY+=gravity*step;
  const drag=Math.exp(-.05*step);
  catchDodgeBallVelocityX*=drag;
  catchDodgeBallVelocityY*=drag;
  const speed=Math.hypot(catchDodgeBallVelocityX,catchDodgeBallVelocityY);
  if(speed>catchDodgeMaximumSpeed){
    const scale=catchDodgeMaximumSpeed/speed;
    catchDodgeBallVelocityX*=scale;
    catchDodgeBallVelocityY*=scale;
  }
  catchDodgeBallX+=catchDodgeBallVelocityX*step;
  catchDodgeBallY+=catchDodgeBallVelocityY*step;

  // Varias pasadas para resolver esquinas entre tablas y anillos.
  for(let pass=0;pass<3;pass++){
    catchDodgeCollidePaddles();
    for(let index=0;index<catchDodgeRingCount;index++)
      catchDodgeCollideRing(index);
  }

  catchDodgeBallSpin*=Math.exp(-.5*step);
  catchDodgeBallRotation+=catchDodgeBallSpin*step;

  if(!Number.isFinite(catchDodgeBallX)||!Number.isFinite(catchDodgeBallY)){
    catchDodgeSpawnBall();
    return;
  }
  // Red de seguridad: la carcasa nunca debe perderse.
  if(catchDodgeIsInward()){
    const limit=catchDodgeRingRadius(catchDodgeRingCount-1)+catchDodgeBallReach();
    if(catchDodgeDistance()>limit)
      catchDodgeSpawnBall();
  }
}

function updateCatchDodgeGame(dt){
  const seconds=Math.min(dt/60,.05);
  if(!(seconds>0))
    return;
  catchDodgeClock+=seconds;
  catchDodgeUpdateEffects(seconds);

  if(catchDodgeScreen==="paused"||catchDodgeScreen==="won")
    return;
  if(catchDodgeScreen==="transition"){
    catchDodgeLevelTransition-=seconds;
    if(catchDodgeLevelTransition<=0){
      catchDodgeLevel++;
      catchDodgeScreen="playing";
      startCatchDodgeLevel();
    }
    return;
  }

  const attract=catchDodgeScreen==="title"||catchDodgeScreen==="levels";

  // Tras morir, la partida espera un momento y reinicia el intento.
  if(catchDodgeDeadTime>0){
    catchDodgeDeadTime-=seconds;
    if(catchDodgeDeadTime<=0){
      catchDodgeAttempt++;
      catchDodgeRestartState();
    }
    return;
  }

  // Temporizadores de objetos y tamaño de la bola.
  catchDodgeShrinkTime=Math.max(0,catchDodgeShrinkTime-seconds);
  catchDodgeFeatherTime=Math.max(0,catchDodgeFeatherTime-seconds);
  catchDodgeFreezeTime=Math.max(0,catchDodgeFreezeTime-seconds);
  catchDodgePortalLock=Math.max(0,catchDodgePortalLock-seconds);
  if(catchDodgeFreezeTime<=0)
    catchDodgeHazardTime+=seconds;
  let targetScale=catchDodgeShrinkTime>0?catchDodgeShrinkScale:1;
  if(targetScale>catchDodgeBallScale&&!catchDodgeCanGrow())
    targetScale=catchDodgeBallScale;
  catchDodgeBallScale+=(targetScale-catchDodgeBallScale)*Math.min(1,seconds*7);
  if(Math.abs(targetScale-catchDodgeBallScale)<.003)
    catchDodgeBallScale=targetScale;
  catchDodgeBallRadius=catchDodgeBaseBallRadius*catchDodgeBallScale;

  if(!attract){
    catchDodgeRunTime+=seconds;
    catchDodgeLevelTime+=seconds;
  }
  catchDodgeBannerTime=Math.max(0,catchDodgeBannerTime-seconds);

  const dragging=!attract&&catchDodgeDraggingPointer!==null;
  const dragVelocity=dragging
    ? clamp(
        catchDodgeDragDelta/seconds,
        -catchDodgeMaximumRotationSpeed,
        catchDodgeMaximumRotationSpeed
      )
    : 0;
  catchDodgeDragDelta=0;

  // Sub-pasos adaptativos: ningún objeto recorre más de ~40% del radio de contacto por paso.
  const reach=Math.min(
    catchDodgeBallReach(),
    catchDodgeBallRadius+catchDodgePaddleThickness()*.5
  );
  const rotationBound=Math.max(
    Math.abs(catchDodgeRotationVelocity),
    Math.abs(dragVelocity),
    catchDodgeKeyboardSpeed
  );
  const wallSpeed=rotationBound*catchDodgeMaxFactor*catchDodgeOuterRadius();
  const ballSpeed=Math.hypot(catchDodgeBallVelocityX,catchDodgeBallVelocityY)+
    catchDodgeBaseGravity*1.3*seconds;
  const travel=(ballSpeed+wallSpeed)*seconds;
  const stepCount=Math.max(2,Math.min(80,Math.ceil(travel/(reach*.4))));
  const step=seconds/stepCount;

  for(let stepIndex=0;stepIndex<stepCount;stepIndex++){
    catchDodgeStepPhysics(step,dragVelocity,dragging,attract);
    if(!attract&&catchDodgeCheckObjects())
      break;

    const passed=catchDodgeComputePassed();
    if(passed>catchDodgePassedRings&&passed<catchDodgeGoalRings()&&!attract){
      catchDodgeBallBurst(12,150);
      catchDodgeTone(440+passed*45,.12,"sine",.045,660);
    }
    catchDodgePassedRings=passed;
    if(passed>=catchDodgeGoalRings()){
      finishCatchDodgeLevel();
      break;
    }
  }

  if(catchDodgeImpact>200){
    catchDodgeBallBurst(Math.min(8,Math.round(catchDodgeImpact/70)),90);
    catchDodgeShake=Math.min(6,Math.max(catchDodgeShake,catchDodgeImpact/130));
  }
  catchDodgeImpact=0;

  catchDodgeTrail.push({x:catchDodgeBallX,y:catchDodgeBallY});
  if(catchDodgeTrail.length>catchDodgeTrailLength)
    catchDodgeTrail.shift();
}

/* ---------- Dibujo ---------- */

function catchDodgeRingColor(index){
  const tone=index/Math.max(1,catchDodgeRingCount-1);
  return {
    main:`hsl(${28-tone*6} ${54+tone*8}% ${62-tone*22}%)`,
    light:`hsl(${28-tone*6} ${60+tone*8}% ${74-tone*22}%)`,
    dark:`hsl(${24-tone*4} 48% ${30-tone*8}%)`
  };
}

function drawCatchDodgeBoard(outerRadius,innerRadius){
  // Asas de madera (giran con el laberinto).
  ctx.save();
  ctx.rotate(catchDodgeMazeRotation);
  for(let handle=0;handle<6;handle++){
    const angle=handle*Math.PI/3;
    const innerX=Math.cos(angle)*(outerRadius-3);
    const innerY=Math.sin(angle)*(outerRadius-3);
    const outerX=Math.cos(angle)*(outerRadius+27);
    const outerY=Math.sin(angle)*(outerRadius+27);
    ctx.beginPath();
    ctx.moveTo(innerX,innerY);
    ctx.lineTo(outerX,outerY);
    ctx.strokeStyle="#61371f";
    ctx.lineWidth=13;
    ctx.lineCap="round";
    ctx.shadowColor="rgba(0,0,0,.38)";
    ctx.shadowBlur=6;
    ctx.stroke();
    ctx.shadowBlur=0;
    ctx.beginPath();
    ctx.arc(outerX,outerY,8,0,Math.PI*2);
    ctx.fillStyle="#b9763f";
    ctx.fill();
    ctx.strokeStyle="rgba(255,215,159,.38)";
    ctx.lineWidth=1.5;
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.shadowColor="rgba(0,0,0,.62)";
  ctx.shadowBlur=18;
  ctx.fillStyle="#4a2a1b";
  ctx.beginPath();
  ctx.arc(0,0,outerRadius+8,0,Math.PI*2);
  ctx.fill();
  ctx.restore();

  const boardGradient=ctx.createRadialGradient(0,0,0,0,0,outerRadius);
  boardGradient.addColorStop(0,"#3a2318");
  boardGradient.addColorStop(1,"#1d110c");
  ctx.beginPath();
  ctx.arc(0,0,outerRadius,0,Math.PI*2);
  ctx.fillStyle=boardGradient;
  ctx.fill();

  const spacing=catchDodgeRingSpacing();
  for(let corridor=0;corridor<catchDodgeRingCount;corridor+=2){
    const radius=catchDodgeRingRadius(corridor)-spacing*.5;
    ctx.beginPath();
    ctx.arc(0,0,Math.max(0,radius),0,Math.PI*2);
    ctx.strokeStyle="rgba(255,200,140,.04)";
    ctx.lineWidth=spacing;
    ctx.stroke();
  }

  // Meta del modo "in": el centro late en verde.
  if(catchDodgeIsInward()){
    const pulse=.5+Math.sin(catchDodgeClock*3.2)*.5;
    const goalRadius=catchDodgeRingRadius(0)-catchDodgeWallWidth();
    const glow=ctx.createRadialGradient(0,0,0,0,0,goalRadius);
    glow.addColorStop(0,`rgba(120,255,190,${.28+pulse*.2})`);
    glow.addColorStop(1,"rgba(120,255,190,0)");
    ctx.beginPath();
    ctx.arc(0,0,goalRadius,0,Math.PI*2);
    ctx.fillStyle=glow;
    ctx.fill();
  }
}

function drawCatchDodgePaddle(corridor,angle,color){
  const half=catchDodgeWallWidth()*.5;
  const thickness=catchDodgePaddleThickness();
  const start=catchDodgeRingRadius(corridor-1)+half*.4;
  const end=catchDodgeRingRadius(corridor)-half*.4;
  ctx.save();
  ctx.rotate(angle);
  ctx.shadowColor="rgba(20,10,6,.7)";
  ctx.shadowBlur=5;
  ctx.fillStyle="#59331f";
  ctx.fillRect(start,-thickness*.5-1.5,end-start,thickness+3);
  ctx.shadowBlur=0;
  const wood=ctx.createLinearGradient(0,-thickness*.5,0,thickness*.5);
  wood.addColorStop(0,color.light);
  wood.addColorStop(.5,color.main);
  wood.addColorStop(1,color.dark);
  ctx.fillStyle=wood;
  ctx.fillRect(start,-thickness*.5,end-start,thickness);
  ctx.fillStyle="rgba(255,226,186,.35)";
  ctx.fillRect(start,-thickness*.5,end-start,1);
  ctx.restore();
}

function drawCatchDodgeRings(){
  const wallWidth=catchDodgeWallWidth();
  const hints=catchDodgeLevel<=8&&catchDodgeScreen!=="title";
  const targetRing=catchDodgeIsInward()
    ? catchDodgeRingCount-2-catchDodgePassedRings
    : catchDodgePassedRings;
  for(let index=0;index<catchDodgeRingCount;index++){
    const radius=catchDodgeRingRadius(index);
    const ring=catchDodgeRings[index];
    const color=catchDodgeRingColor(index);
    ctx.save();
    ctx.rotate(catchDodgeRingRotation(index));

    // Tablas fijadas a este anillo (se dibujan debajo del anillo para ocultar la unión).
    for(const paddle of catchDodgePaddles){
      if(paddle.corridor===index)
        drawCatchDodgePaddle(index,paddle.angle,color);
    }

    ctx.lineCap="round";
    for(const arc of ring.arcs){
      const start=arc.start;
      const end=arc.start+arc.span;
      ctx.save();
      ctx.rotate(catchDodgeMazeRotation*(arc.factor-ring.factor));
      ctx.beginPath();
      ctx.arc(0,0,radius,start,end);
      ctx.strokeStyle="#59331f";
      ctx.lineWidth=wallWidth+4;
      ctx.shadowColor="rgba(20,10,6,.7)";
      ctx.shadowBlur=6;
      ctx.stroke();
      ctx.shadowBlur=0;
      ctx.beginPath();
      ctx.arc(0,0,radius,start,end);
      ctx.strokeStyle=color.main;
      ctx.lineWidth=wallWidth;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0,0,radius-wallWidth*.3,start,end);
      ctx.strokeStyle="rgba(255,226,186,.5)";
      ctx.lineWidth=1;
      ctx.stroke();
      if(ring.split){
        // Flecha en cada media pared: indica su sentido de giro relativo.
        const middle=start+arc.span*.5;
        const direction=arc.factor>=0?1:-1;
        const size=Math.max(2,wallWidth*.34);
        ctx.save();
        ctx.translate(Math.cos(middle)*radius,Math.sin(middle)*radius);
        ctx.rotate(middle+direction*Math.PI*.5);
        ctx.beginPath();
        ctx.moveTo(size*1.3,0);
        ctx.lineTo(-size*.7,-size);
        ctx.lineTo(-size*.7,size);
        ctx.closePath();
        ctx.fillStyle="rgba(255,236,200,.85)";
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // Marcas en los huecos estrechos (solo caben con el reductor).
    if(ring.narrow){
      for(const gap of ring.gaps){
        for(const edge of [gap.center-gap.width*.5,gap.center+gap.width*.5]){
          ctx.beginPath();
          ctx.arc(
            Math.cos(edge)*radius,
            Math.sin(edge)*radius,
            Math.max(1.4,wallWidth*.3),
            0,
            Math.PI*2
          );
          ctx.fillStyle="#b48cff";
          ctx.fill();
        }
      }
    }

    if(hints&&index===targetRing){
      for(const gap of ring.gaps){
        for(const edge of [gap.center-gap.width*.5,gap.center+gap.width*.5]){
          ctx.beginPath();
          ctx.arc(
            Math.cos(edge)*radius,
            Math.sin(edge)*radius,
            Math.max(1.2,wallWidth*.26),
            0,
            Math.PI*2
          );
          ctx.fillStyle="rgba(120,255,190,.75)";
          ctx.fill();
        }
      }
    }

    // Salida del modo "out": brillo sobre el hueco del anillo exterior.
    if(!catchDodgeIsInward()&&index===catchDodgeRingCount-1){
      const pulse=.5+Math.sin(catchDodgeClock*3.2)*.5;
      for(const gap of ring.gaps){
        const glowX=Math.cos(gap.center)*(radius+wallWidth);
        const glowY=Math.sin(gap.center)*(radius+wallWidth);
        const glow=ctx.createRadialGradient(glowX,glowY,0,glowX,glowY,wallWidth*3);
        glow.addColorStop(0,`rgba(120,255,190,${.35+pulse*.25})`);
        glow.addColorStop(1,"rgba(120,255,190,0)");
        ctx.beginPath();
        ctx.arc(glowX,glowY,wallWidth*3,0,Math.PI*2);
        ctx.fillStyle=glow;
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function drawCatchDodgeItem(item){
  const position=catchDodgeItemPosition(item);
  const radius=catchDodgeObjectRadius();
  const pulse=.5+.5*Math.sin(catchDodgeClock*4+item.angle*3);
  ctx.save();
  ctx.translate(position.x,position.y);
  if(!item.armed)
    ctx.globalAlpha=.45;
  if(item.type==="glue"){
    ctx.shadowColor="#c8ff4d";
    ctx.shadowBlur=6+pulse*6;
    const goo=ctx.createRadialGradient(-radius*.3,-radius*.3,1,0,0,radius*1.2);
    goo.addColorStop(0,"#f4ff9a");
    goo.addColorStop(1,"#6f9d00");
    ctx.fillStyle=goo;
    ctx.beginPath();
    ctx.arc(0,0,radius*1.05,0,Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-radius*.55,radius*.9,radius*.3,0,Math.PI*2);
    ctx.arc(radius*.5,radius*1.0,radius*.24,0,Math.PI*2);
    ctx.fill();
    ctx.shadowBlur=0;
    ctx.fillStyle="rgba(255,255,255,.55)";
    ctx.beginPath();
    ctx.arc(-radius*.35,-radius*.4,radius*.25,0,Math.PI*2);
    ctx.fill();
  }else if(item.type==="portal"){
    const color=catchDodgePortalColors[item.pair%3];
    ctx.shadowColor=color;
    ctx.shadowBlur=8+pulse*8;
    ctx.fillStyle="rgba(10,6,20,.8)";
    ctx.beginPath();
    ctx.arc(0,0,radius*1.1,0,Math.PI*2);
    ctx.fill();
    ctx.strokeStyle=color;
    ctx.lineWidth=Math.max(1.2,radius*.22);
    ctx.rotate(catchDodgeClock*3);
    ctx.beginPath();
    ctx.arc(0,0,radius*.85,0,Math.PI*1.35);
    ctx.stroke();
    ctx.rotate(-catchDodgeClock*5.5);
    ctx.beginPath();
    ctx.arc(0,0,radius*.45,Math.PI,Math.PI*2.1);
    ctx.stroke();
  }else{
    const colors={
      shrink:["#e0ccff","#8a5cf0"],
      feather:["#e4faff","#58b8e8"],
      freeze:["#e6fbff","#2cb4e8"]
    }[item.type];
    ctx.shadowColor=colors[1];
    ctx.shadowBlur=6+pulse*8;
    const body=ctx.createRadialGradient(-radius*.3,-radius*.3,1,0,0,radius*1.2);
    body.addColorStop(0,colors[0]);
    body.addColorStop(1,colors[1]);
    ctx.fillStyle=body;
    ctx.beginPath();
    ctx.arc(0,0,radius*1.1,0,Math.PI*2);
    ctx.fill();
    ctx.shadowBlur=0;
    ctx.strokeStyle="rgba(255,255,255,.92)";
    ctx.fillStyle="rgba(255,255,255,.92)";
    ctx.lineWidth=Math.max(1,radius*.17);
    ctx.lineCap="round";
    if(item.type==="shrink"){
      for(let k=0;k<4;k++){
        const angle=k*Math.PI/2+Math.PI/4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle)*radius*.85,Math.sin(angle)*radius*.85);
        ctx.lineTo(Math.cos(angle)*radius*.38,Math.sin(angle)*radius*.38);
        ctx.stroke();
      }
    }else if(item.type==="feather"){
      ctx.beginPath();
      ctx.moveTo(-radius*.6,radius*.6);
      ctx.quadraticCurveTo(-radius*.25,-radius*.75,radius*.6,-radius*.55);
      ctx.quadraticCurveTo(radius*.4,radius*.15,-radius*.6,radius*.6);
      ctx.fill();
    }else if(item.type==="freeze"){
      for(let k=0;k<3;k++){
        const angle=k*Math.PI/3;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(angle)*radius*.7,-Math.sin(angle)*radius*.7);
        ctx.lineTo(Math.cos(angle)*radius*.7,Math.sin(angle)*radius*.7);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawCatchDodgeHazard(hazard){
  const position=catchDodgeHazardPosition(hazard);
  const radius=catchDodgeObjectRadius()*.92;
  const frozen=catchDodgeFreezeTime>0;
  const body=frozen?"#7fdcff":"#ff4a4a";
  const dark=frozen?"#2a7aa8":"#8c1010";
  ctx.save();
  ctx.translate(position.x,position.y);
  ctx.rotate(frozen?0:catchDodgeClock*2.2);
  ctx.shadowColor=body;
  ctx.shadowBlur=9+Math.sin(catchDodgeClock*7)*3;
  ctx.fillStyle=dark;
  for(let k=0;k<8;k++){
    const angle=k*Math.PI/4;
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(radius*1.55,0);
    ctx.lineTo(radius*.7,-radius*.28);
    ctx.lineTo(radius*.7,radius*.28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const gradient=ctx.createRadialGradient(-radius*.3,-radius*.3,1,0,0,radius*1.1);
  gradient.addColorStop(0,"#fff");
  gradient.addColorStop(.35,body);
  gradient.addColorStop(1,dark);
  ctx.fillStyle=gradient;
  ctx.beginPath();
  ctx.arc(0,0,radius,0,Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function drawCatchDodgeObjects(){
  for(const item of catchDodgeItems)
    if(!item.taken)
      drawCatchDodgeItem(item);
  for(const hazard of catchDodgeHazards)
    drawCatchDodgeHazard(hazard);
}

function drawCatchDodgeBall(centerX,centerY,color){
  if(catchDodgeDeadTime>0)
    return;
  const radius=catchDodgeBallRadius;
  for(let index=0;index<catchDodgeTrail.length;index++){
    const point=catchDodgeTrail[index];
    const progress=(index+1)/catchDodgeTrail.length;
    ctx.beginPath();
    ctx.arc(centerX+point.x,centerY+point.y,radius*(.25+progress*.45),0,Math.PI*2);
    ctx.fillStyle=color;
    ctx.globalAlpha=progress*.16;
    ctx.fill();
  }
  ctx.globalAlpha=1;

  const ballX=centerX+catchDodgeBallX;
  const ballY=centerY+catchDodgeBallY;
  const gradient=ctx.createRadialGradient(
    ballX-radius*.35,
    ballY-radius*.4,
    1,
    ballX,
    ballY,
    radius*1.6
  );
  gradient.addColorStop(0,"#fff");
  gradient.addColorStop(.4,color);
  gradient.addColorStop(1,color);
  if(catchDodgeStuck){
    ctx.beginPath();
    ctx.arc(ballX,ballY,radius*(1.7+Math.sin(catchDodgeClock*6)*.08),0,Math.PI*2);
    ctx.fillStyle="rgba(190,240,60,.55)";
    ctx.fill();
  }
  ctx.save();
  ctx.shadowColor=catchDodgeShrinkTime>0?"#b48cff":catchDodgeFeatherTime>0?"#9fe8ff":color;
  ctx.shadowBlur=12;
  ctx.beginPath();
  ctx.arc(ballX,ballY,radius,0,Math.PI*2);
  ctx.fillStyle=gradient;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(ballX,ballY);
  ctx.rotate(catchDodgeBallRotation);
  ctx.strokeStyle="rgba(255,255,255,.62)";
  ctx.lineWidth=Math.max(1,radius*.11);
  ctx.beginPath();
  ctx.arc(0,0,radius*.72,-Math.PI*.48,Math.PI*.48);
  ctx.stroke();
  ctx.restore();
}

function drawCatchDodgeHud(centerX){
  const config=catchDodgeConfig();
  const par=catchDodgeParTime(catchDodgeLevel);
  ctx.textBaseline="middle";

  ctx.fillStyle="rgba(238,242,255,.94)";
  ctx.font=catchDodgeFont(800,14);
  ctx.textAlign="left";
  ctx.fillText(`NIVEL ${catchDodgeLevel}/${catchDodgeMaximumLevel}`,16,28);
  ctx.textAlign="right";
  ctx.fillText(`RÉCORD ${catchDodgeBestLevel}/${catchDodgeMaximumLevel}`,W()-16,28);

  ctx.font=catchDodgeFont(600,12);
  ctx.fillStyle="rgba(238,242,255,.72)";
  ctx.textAlign="left";
  ctx.fillText(config.name,16,47);
  ctx.textAlign="right";
  ctx.fillText(`★ ${catchDodgeTotalStars()}/${catchDodgeMaximumLevel*3}`,W()-16,47);

  const overPar=catchDodgeLevelTime>par;
  ctx.textAlign="left";
  ctx.fillStyle=overPar?"rgba(255,190,150,.85)":"rgba(238,242,255,.72)";
  ctx.fillText(
    `⏱ ${catchDodgeFormatTime(catchDodgeLevelTime)} · par ${catchDodgeFormatTime(par)}`,
    16,
    65
  );
  ctx.fillStyle="rgba(238,242,255,.72)";
  ctx.textAlign="right";
  ctx.fillText(
    `Intento ${catchDodgeAttempt} · Total ${catchDodgeFormatTime(catchDodgeRunTime)}`,
    W()-16,
    65
  );

  const goal=catchDodgeGoalRings();
  const dotSpacing=14;
  const startX=centerX-(goal-1)*dotSpacing*.5;
  for(let index=0;index<goal;index++){
    ctx.beginPath();
    ctx.arc(startX+index*dotSpacing,86,4,0,Math.PI*2);
    ctx.fillStyle=index<catchDodgePassedRings
      ? "rgba(120,255,190,.95)"
      : "rgba(238,242,255,.22)";
    ctx.fill();
  }

  // Efectos activos.
  const chips=[];
  if(catchDodgeShrinkTime>0)
    chips.push({text:`● Reductor ${Math.ceil(catchDodgeShrinkTime)}s`,color:"#c7a8ff"});
  if(catchDodgeFeatherTime>0)
    chips.push({text:`☁ Pluma ${Math.ceil(catchDodgeFeatherTime)}s`,color:"#9fe8ff"});
  if(catchDodgeFreezeTime>0)
    chips.push({text:`❄ Hielo ${Math.ceil(catchDodgeFreezeTime)}s`,color:"#7fdcff"});
  if(chips.length){
    ctx.font=catchDodgeFont(700,12);
    ctx.textAlign="left";
    const gap=14;
    const widths=chips.map(chip=>ctx.measureText(chip.text).width);
    let x=centerX-(widths.reduce((sum,width)=>sum+width,0)+gap*(chips.length-1))*.5;
    chips.forEach((chip,index)=>{
      ctx.fillStyle=chip.color;
      ctx.fillText(chip.text,x,106);
      x+=widths[index]+gap;
    });
  }

  if(catchDodgeBannerTime>0&&catchDodgeScreen==="playing"&&catchDodgeDeadTime<=0){
    const text=config.tip||(catchDodgeIsInward()
      ? "Sube la bola con las tablas y déjala caer al centro"
      : "Haz caer la bola por las salidas hasta el exterior");
    ctx.textAlign="center";
    ctx.globalAlpha=Math.min(1,catchDodgeBannerTime);
    ctx.fillStyle="#fff";
    ctx.font=catchDodgeFont(700,15);
    const words=text.split(" ");
    const lines=[];
    let line="";
    for(const word of words){
      const candidate=line?line+" "+word:word;
      if(line&&ctx.measureText(candidate).width>W()-40){
        lines.push(line);
        line=word;
      }else{
        line=candidate;
      }
    }
    lines.push(line);
    lines.forEach((value,index)=>ctx.fillText(value,centerX,130+index*20));
    ctx.globalAlpha=1;
  }

  // Botón para soltar el pegamento.
  catchDodgeReleaseButton=null;
  if(catchDodgeStuck&&catchDodgeScreen==="playing"){
    const width=Math.min(220,W()-32);
    const height=38;
    const x=W()-16-width;
    const y=H()-62-height;
    catchDodgeReleaseButton={x,y,width,height};
    const pulse=.5+.5*Math.sin(catchDodgeClock*6);
    ctx.fillStyle=`rgba(190,240,60,${.22+pulse*.16})`;
    ctx.strokeStyle="rgba(210,255,90,.95)";
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.rect(x,y,width,height);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign="center";
    ctx.fillStyle="#f4ffb8";
    ctx.font=catchDodgeFont(800,14);
    ctx.fillText("SOLTAR (Espacio)",x+width*.5,y+height*.5);
  }

  if(catchDodgeScreen==="playing"&&catchDodgeLevelTime>=catchDodgeSkipAfter){
    ctx.textAlign="center";
    ctx.fillStyle="#ffd76a";
    ctx.font=catchDodgeFont(700,13);
    ctx.fillText("¿Atascado? Pulsa N para saltar este nivel (sin estrellas)",centerX,H()-38);
  }

  ctx.textAlign="center";
  ctx.fillStyle="rgba(238,242,255,.7)";
  ctx.font=catchDodgeFont(600,12);
  ctx.fillText(
    `Arrastra para girar · ← → / A D · Espacio suelta · P pausa · R reinicia · M sonido ${catchDodgeMuted?"(off)":"(on)"}`,
    centerX,
    H()-16
  );
}

function drawCatchDodgeOverlay(centerX,centerY,title,lines,alpha){
  ctx.fillStyle=`rgba(5,8,18,${alpha})`;
  ctx.fillRect(0,0,W(),H());
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  const top=centerY-lines.length*13-6;
  ctx.fillStyle="#fff";
  ctx.font=catchDodgeFont(800,32);
  ctx.fillText(title,centerX,top);
  lines.forEach((line,index)=>{
    ctx.fillStyle=line.color||"rgba(238,242,255,.86)";
    ctx.font=catchDodgeFont(line.weight||500,line.size||15);
    ctx.fillText(line.text,centerX,top+34+index*26);
  });
}

function catchDodgePointInRect(x,y,rect){
  return !!rect&&x>=rect.x&&x<=rect.x+rect.w&&y>=rect.y&&y<=rect.y+rect.h;
}

function catchDodgeLevelIsUnlocked(index){
  return index+1<=Math.min(catchDodgeMaximumLevel,catchDodgeBestLevel+1);
}

function catchDodgeTitleButtonRects(){
  const count=catchDodgeBestLevel>0&&catchDodgeBestLevel<catchDodgeMaximumLevel?3:2;
  const centerY=H()*.5;
  if(W()>=720){
    const gap=12,width=Math.min(205,(W()-48-gap*(count-1))/count),height=46;
    const left=(W()-(width*count+gap*(count-1)))*.5;
    return Array.from({length:count},(_,index)=>({x:left+index*(width+gap),y:centerY+5,w:width,h:height}));
  }
  const width=Math.min(310,Math.max(180,W()-48));
  const gap=6,height=count===3?Math.min(35,Math.max(24,(H()*.42-gap*(count-1))/count)):Math.min(42,Math.max(31,(H()*.42-gap)/2));
  const x=(W()-width)*.5;
  return Array.from({length:count},(_,index)=>({x,y:centerY+4+index*(height+gap),w:width,h:height}));
}

function catchDodgeTitleActions(){
  return catchDodgeBestLevel>0&&catchDodgeBestLevel<catchDodgeMaximumLevel
    ?["JUGAR NIVEL 1",`CONTINUAR · NIVEL ${catchDodgeBestLevel+1}`,"ELEGIR NIVEL"]
    :["JUGAR", "ELEGIR NIVEL"];
}

function catchDodgeDrawMenuIcon(centerX,centerY){
  ctx.save();
  ctx.translate(centerX,centerY-116);
  ctx.shadowColor="#62ffe2";
  ctx.shadowBlur=15;
  ctx.strokeStyle="rgba(127,255,235,.78)";
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.arc(0,0,14,0,Math.PI*2);
  ctx.stroke();
  ctx.rotate(catchDodgeClock*.55);
  for(let ring=0;ring<2;ring++){
    ctx.beginPath();
    ctx.arc(0,0,9-ring*4,ring*.7,Math.PI*1.72+ring*.7);
    ctx.strokeStyle=ring?"#a3fff0":"#54c9dd";
    ctx.stroke();
  }
  const angle=catchDodgeClock*1.8;
  ctx.beginPath();
  ctx.arc(Math.cos(angle)*9,Math.sin(angle)*9,2.4,0,Math.PI*2);
  ctx.fillStyle="#fff5b0";
  ctx.fill();
  ctx.restore();
}

function catchDodgeLevelMenuLayout(){
  const columns=5,rows=6,gap=H()<300?5:8;
  const tileWidth=Math.max(42,Math.min(96,(W()-48-gap*(columns-1))/columns));
  const tileHeight=Math.max(16,Math.min(46,(H()-106-gap*(rows-1))/rows));
  const totalWidth=columns*tileWidth+(columns-1)*gap;
  const totalHeight=rows*tileHeight+(rows-1)*gap;
  const left=(W()-totalWidth)*.5;
  const top=Math.max(58,Math.min(H()-totalHeight-27,(H()-totalHeight)*.56));
  const tiles=catchDodgeLevels.map((_,index)=>({
    x:left+(index%columns)*(tileWidth+gap),
    y:top+Math.floor(index/columns)*(tileHeight+gap),
    w:tileWidth,
    h:tileHeight
  }));
  return {back:{x:18,y:16,w:94,h:32},tiles,top,totalHeight};
}

function catchDodgeDrawButton(rect,label,selected){
  const pulse=.5+.5*Math.sin(catchDodgeClock*3.4);
  ctx.save();
  ctx.fillStyle=selected?`rgba(35,166,153,${.8+pulse*.15})`:"rgba(17,35,52,.9)";
  ctx.strokeStyle=selected?"#a3fff0":"rgba(172,216,231,.55)";
  ctx.lineWidth=selected?2.5:1.5;
  ctx.shadowColor=selected?"rgba(71,255,219,.75)":"transparent";
  ctx.shadowBlur=selected?12+pulse*8:0;
  ctx.fillRect(rect.x,rect.y,rect.w,rect.h);
  ctx.strokeRect(rect.x,rect.y,rect.w,rect.h);
  ctx.shadowBlur=0;
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.fillStyle="#f3fffd";
  ctx.font=catchDodgeFont(800,rect.w<180?11:13);
  ctx.fillText(label,rect.x+rect.w*.5,rect.y+rect.h*.5);
  ctx.restore();
}

function drawCatchDodgeWelcome(centerX,centerY){
  const width=Math.min(W()-24,560),height=Math.min(H()-16,320);
  const left=(W()-width)*.5,top=centerY-height*.5;
  const buttons=catchDodgeTitleButtonRects();
  const actions=catchDodgeTitleActions();
  const pulse=.5+.5*Math.sin(catchDodgeClock*2.1);
  const shade=ctx.createLinearGradient(0,0,0,H());
  shade.addColorStop(0,"rgba(3,10,24,.47)");
  shade.addColorStop(.55,"rgba(4,9,21,.73)");
  shade.addColorStop(1,"rgba(3,8,18,.53)");
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,W(),H());

  ctx.save();
  ctx.fillStyle="rgba(7,18,31,.74)";
  ctx.strokeStyle="rgba(93,220,218,.54)";
  ctx.lineWidth=1.5;
  ctx.shadowColor="rgba(24,222,221,.22)";
  ctx.shadowBlur=24;
  ctx.fillRect(left,top,width,height);
  ctx.strokeRect(left,top,width,height);
  ctx.restore();

  if(H()>=265)
    catchDodgeDrawMenuIcon(centerX,centerY);
  ctx.save();
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.shadowColor="#58ffe3";
  ctx.shadowBlur=18+pulse*12;
  ctx.fillStyle="#f2fffc";
  ctx.font=catchDodgeFont(900,Math.min(38,W()*.075));
  ctx.fillText("LABERINTO CIRCULAR",centerX,centerY-82);
  ctx.shadowBlur=0;
  ctx.fillStyle="rgba(221,242,248,.9)";
  ctx.font=catchDodgeFont(600,13);
  ctx.fillText("Gira los anillos, esquiva los peligros y alcanza la salida",centerX,centerY-53,width-36);
  ctx.fillStyle="rgba(168,222,228,.8)";
  ctx.font=catchDodgeFont(600,11);
  ctx.fillText(`${catchDodgeMaximumLevel} niveles  ·  ★ ${catchDodgeTotalStars()}/${catchDodgeMaximumLevel*3}  ·  Récord ${catchDodgeBestLevel}/${catchDodgeMaximumLevel}`,centerX,centerY-34,width-36);
  ctx.restore();

  buttons.forEach((button,index)=>catchDodgeDrawButton(button,actions[index],index===catchDodgeTitleChoice));
  const footerY=Math.max(...buttons.map(button=>button.y+button.h))+12;
  if(footerY<=H()-8){
    ctx.save();
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillStyle="rgba(195,225,230,.75)";
    ctx.font=catchDodgeFont(600,10);
    ctx.fillText(catchDodgeBestLevel>0&&catchDodgeBestLevel<catchDodgeMaximumLevel
      ?"Flechas para elegir · Intro para entrar · C para continuar"
      :"Flechas para elegir · Intro para entrar",centerX,footerY);
    ctx.restore();
  }
}

function drawCatchDodgeLevelMenu(){
  const layout=catchDodgeLevelMenuLayout();
  ctx.fillStyle="rgba(3,8,18,.8)";
  ctx.fillRect(0,0,W(),H());
  ctx.save();
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.fillStyle="#f3fffd";
  ctx.shadowColor="#58ffe3";
  ctx.shadowBlur=15;
  ctx.font=catchDodgeFont(900,Math.min(30,W()*.065));
  ctx.fillText("SELECCIONA UN NIVEL",W()*.5,35);
  ctx.shadowBlur=0;
  ctx.fillStyle="rgba(209,235,239,.78)";
  ctx.font=catchDodgeFont(600,11);
  ctx.fillText("Completa un nivel para desbloquear el siguiente",W()*.5,56);
  ctx.restore();

  catchDodgeDrawButton(layout.back,"VOLVER",false);
  layout.tiles.forEach((rect,index)=>{
    const unlocked=catchDodgeLevelIsUnlocked(index);
    const selected=index===catchDodgeSelectedLevel;
    ctx.save();
    ctx.fillStyle=!unlocked?"rgba(15,23,35,.76)":selected?"rgba(36,139,135,.9)":"rgba(18,42,58,.92)";
    ctx.strokeStyle=selected?"#a3fff0":unlocked?"rgba(99,200,209,.68)":"rgba(125,145,161,.3)";
    ctx.lineWidth=selected?2.5:1.25;
    if(selected){ctx.shadowColor="rgba(71,255,219,.65)";ctx.shadowBlur=13;}
    ctx.fillRect(rect.x,rect.y,rect.w,rect.h);
    ctx.strokeRect(rect.x,rect.y,rect.w,rect.h);
    ctx.shadowBlur=0;
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillStyle=unlocked?"#f1fffc":"rgba(211,222,229,.48)";
    ctx.font=catchDodgeFont(800,rect.h<28?11:15);
    ctx.fillText(unlocked?String(index+1):"🔒",rect.x+rect.w*.5,rect.y+rect.h*.4);
    const stars=catchDodgeStats.stars[index]||0;
    if(rect.h>=28){
      ctx.fillStyle=stars?"#ffd76a":"rgba(220,235,238,.36)";
      ctx.font=catchDodgeFont(700,9);
      ctx.fillText(unlocked?"★".repeat(stars)+"☆".repeat(3-stars):"CERRADO",rect.x+rect.w*.5,rect.y+rect.h*.79);
    }
    ctx.restore();
  });

  const level=catchDodgeLevels[catchDodgeSelectedLevel];
  ctx.save();
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.fillStyle=catchDodgeLevelIsUnlocked(catchDodgeSelectedLevel)?"#e9fffb":"rgba(220,230,238,.65)";
  ctx.font=catchDodgeFont(700,12);
  ctx.fillText(`NIVEL ${catchDodgeSelectedLevel+1} · ${level.name}`,W()*.5,Math.min(H()-10,layout.top+layout.totalHeight+14));
  ctx.restore();
}

function drawCatchDodgeGame(dt){
  if(!catchDodgeRings.length)
    catchDodgeShowTitle();
  updateCatchDodgeGame(dt);
  clear();

  const centerX=W()*.5;
  const centerY=H()*.5;
  const outerRadius=catchDodgeOuterRadius();
  const innerRadius=catchDodgeInnerRadius();
  const settings=getEffectSettings("catch");

  const shakeX=(Math.random()-.5)*catchDodgeShake;
  const shakeY=(Math.random()-.5)*catchDodgeShake;
  ctx.save();
  ctx.translate(shakeX,shakeY);
  ctx.save();
  ctx.translate(centerX,centerY);
  drawCatchDodgeBoard(outerRadius,innerRadius);
  drawCatchDodgeRings();
  drawCatchDodgeObjects();
  ctx.restore();
  drawCatchDodgeBall(centerX,centerY,settings.color);
  for(const particle of catchDodgeParticles){
    ctx.globalAlpha=Math.max(0,particle.life/particle.maxLife);
    ctx.beginPath();
    ctx.arc(particle.x,particle.y,particle.size,0,Math.PI*2);
    ctx.fillStyle=particle.color;
    ctx.fill();
  }
  ctx.globalAlpha=1;
  ctx.restore();

  if(catchDodgeScreen!=="title"&&catchDodgeScreen!=="levels")
    drawCatchDodgeHud(centerX);

  if(catchDodgeFlash>0){
    ctx.fillStyle=`rgba(255,255,255,${catchDodgeFlash*.35})`;
    ctx.fillRect(0,0,W(),H());
  }
  if(catchDodgeDeathFlash>0){
    ctx.fillStyle=`rgba(255,40,40,${catchDodgeDeathFlash*.42})`;
    ctx.fillRect(0,0,W(),H());
  }
  if(catchDodgeDeadTime>0&&catchDodgeScreen==="playing"){
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillStyle="#fff";
    ctx.font=catchDodgeFont(800,30);
    ctx.fillText("¡Tocado!",centerX,centerY);
  }

  if(catchDodgeScreen==="title"){
    drawCatchDodgeWelcome(centerX,centerY);
  }else if(catchDodgeScreen==="levels"){
    drawCatchDodgeLevelMenu();
  }else if(catchDodgeScreen==="paused"){
    drawCatchDodgeOverlay(centerX,centerY,"PAUSA",[
      {text:"Haz clic o pulsa P para continuar"},
      {text:"R reinicia el nivel · M activa o silencia el sonido",size:13,color:"rgba(238,242,255,.7)"}
    ],.66);
  }else if(catchDodgeScreen==="transition"){
    const par=catchDodgeParTime(catchDodgeLevel);
    const skipped=catchDodgeLastStars===0;
    drawCatchDodgeOverlay(centerX,centerY,skipped?`Nivel ${catchDodgeLevel} omitido`:`¡Nivel ${catchDodgeLevel} superado!`,[
      {text:skipped?"Sin estrellas":catchDodgeStarText(catchDodgeLastStars),size:30,color:"#ffd76a"},
      {text:`Tiempo ${catchDodgeFormatTime(catchDodgeLastTime)} · par ${catchDodgeFormatTime(par)}`},
      {text:`Siguiente: ${catchDodgeLevels[catchDodgeLevel].name}`,size:13,color:"rgba(238,242,255,.7)"}
    ],.62);
  }else if(catchDodgeScreen==="won"){
    drawCatchDodgeOverlay(centerX,centerY,"¡Has escapado!",[
      {text:`Los ${catchDodgeMaximumLevel} niveles en ${catchDodgeFormatTime(catchDodgeRunTime)}`,size:16,weight:600},
      {text:`★ ${catchDodgeTotalStars()}/${catchDodgeMaximumLevel*3} estrellas`,size:20,color:"#ffd76a"},
      {text:"Haz clic para volver al título",size:14}
    ],.72);
  }
}

/* ---------- Teclado y foco ---------- */

document.addEventListener("keydown",event=>{
  const target=event.target;
  if(current!=="catch"||customizationPanel.open||
      target instanceof Element&&
        target.closest("input,select,textarea,[contenteditable=true]"))
    return;
  const key=event.key;
  const horizontalKeys=["ArrowLeft","a","A","ArrowRight","d","D"];
  const verticalKeys=["ArrowUp","w","W","ArrowDown","s","S"];
  if(catchDodgeScreen==="title"&&(horizontalKeys.includes(key)||verticalKeys.includes(key))){
    const previous=["ArrowLeft","a","A","ArrowUp","w","W"].includes(key);
    const count=catchDodgeTitleActions().length;
    catchDodgeTitleChoice=(catchDodgeTitleChoice+count+(previous?-1:1))%count;
    event.preventDefault();
    return;
  }
  if(catchDodgeScreen==="levels"&&(horizontalKeys.includes(key)||verticalKeys.includes(key))){
    const column=catchDodgeSelectedLevel%5;
    const row=Math.floor(catchDodgeSelectedLevel/5);
    if(key==="ArrowLeft"||key==="a"||key==="A")
      catchDodgeSelectedLevel=(catchDodgeSelectedLevel+catchDodgeMaximumLevel-1)%catchDodgeMaximumLevel;
    else if(key==="ArrowRight"||key==="d"||key==="D")
      catchDodgeSelectedLevel=(catchDodgeSelectedLevel+1)%catchDodgeMaximumLevel;
    else if(key==="ArrowUp"||key==="w"||key==="W")
      catchDodgeSelectedLevel=((row+5)%6)*5+column;
    else
      catchDodgeSelectedLevel=((row+1)%6)*5+column;
    event.preventDefault();
    return;
  }
  if(catchDodgeScreen==="levels"&&(key==="Escape"||key==="Backspace")){
    catchDodgeScreen="title";
    event.preventDefault();
    return;
  }
  if(["ArrowLeft","a","A","ArrowRight","d","D"].includes(key)){
    catchDodgeEnsureAudio();
    catchDodgeRotationDirection=["ArrowLeft","a","A"].includes(key)?-1:1;
    event.preventDefault();
  }else if(key==="p"||key==="P"||key==="Escape"){
    catchDodgeTogglePause();
    event.preventDefault();
  }else if(key==="r"||key==="R"){
    restartCatchDodgeLevel();
    event.preventDefault();
  }else if(key==="n"||key==="N"){
    skipCatchDodgeLevel();
    event.preventDefault();
  }else if(key==="m"||key==="M"){
    catchDodgeToggleMute();
    event.preventDefault();
  }else if(key===" "||key==="Enter"){
    if(catchDodgeScreen==="title"){
      if(catchDodgeTitleChoice===0)
        catchDodgeBeginRun(1);
      else if(catchDodgeTitleChoice===1&&catchDodgeTitleActions().length===3)
        catchDodgeBeginRun(catchDodgeBestLevel+1);
      else
        catchDodgeScreen="levels";
    }else if(catchDodgeScreen==="levels"){
      if(catchDodgeLevelIsUnlocked(catchDodgeSelectedLevel))
        catchDodgeBeginRun(catchDodgeSelectedLevel+1);
    }
    else if(catchDodgeScreen==="won")
      catchDodgeShowTitle();
    else if(catchDodgeScreen==="paused")
      catchDodgeTogglePause();
    else if(catchDodgeScreen==="playing")
      catchDodgeReleaseBall();
    event.preventDefault();
  }else if(key==="ArrowDown"||key==="s"||key==="S"){
    if(catchDodgeScreen==="playing")
      catchDodgeReleaseBall();
    event.preventDefault();
  }else if(key==="c"||key==="C"){
    if(catchDodgeScreen==="title"&&catchDodgeBestLevel>0&&
        catchDodgeBestLevel<catchDodgeMaximumLevel){
      catchDodgeBeginRun(catchDodgeBestLevel+1);
      event.preventDefault();
    }
  }
});

document.addEventListener("keyup",event=>{
  if(current==="catch"&&
      ["ArrowLeft","a","A","ArrowRight","d","D"].includes(event.key))
    catchDodgeRotationDirection=0;
});

window.addEventListener("blur",()=>{
  catchDodgeRotationDirection=0;
  catchDodgeDraggingPointer=null;
  if(catchDodgeScreen==="playing")
    catchDodgeScreen="paused";
});
