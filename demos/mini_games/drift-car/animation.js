// Drift GP: un cochecito que derrapa por 8 circuitos en 3D (Canvas 2D con proyección en perspectiva).
//
// Integración (mismas convenciones que circular-maze.js):
//   - Usa los globales de la página: W(), H(), clear(), ctx, stage y, si existen, current
//     y customizationPanel. El color y la tracción del coche se eligen dentro del juego (menú).
//   - Registra el juego con el id "drift": current==="drift" activa teclado y puntero.
//   - Llama a drawDriftGame(dt) en cada fotograma (dt en fotogramas a 60 fps, como el laberinto),
//     a resetDriftGame() al entrar al juego y a resizeDriftGame() al cambiar el tamaño.
//   - Los eventos de puntero se escuchan solos sobre `stage`. Si prefieres enrutarlos tú,
//     usa startDriftPointer(x,y,id), moveDriftPointer(x,y,id) y stopDriftPointer(id)
//     y pon driftOwnPointerEvents=false.
//
// Controles: ↑/W acelerar · ↓/S frenar y marcha atrás · ←→/A D girar · Espacio/Shift derrape
//            R reaparecer · C cámara · P/Esc pausa · M sonido. En táctil hay botones en pantalla.
// Modos (V): contrarreloj, contra hasta 10 rivales CPU y campeonato. F dificultad · +/- rivales o carreras.
// Menú: ←→ circuito · C tipo de coche · X color activo · ↑↓ color · Enter correr.
//   En el garaje ambos jugadores cambian carrocería, tracción y dos colores; J2 también puede usar L/K/U/Y.
// Dos jugadores (pantalla dividida, mismo teclado): J1 WASD + Espacio/Shift izq. (R reaparece);
//   J2 flechas + Shift der./Intro... (Intro reaparece). También mandos (Gamepad API). N cambia 1/2 jugadores en el menú.
// Al terminar un derrape largo el coche recibe un acelerón (3 niveles según lo que hayas derrapado).
//
// Organización del archivo (por orden):
//   A  constantes, temas, circuitos, utilidades, guardado y construcción de la pista
//   B  estado, física del coche (driftTuning/driftDrives), piloto automático, carrera, efectos, sonido y entrada
//   C  bucle de actualización, cámara y proyección, cielo con nubes, suelo y carretera
//   D  sólidos 3D (escenario, coche), interfaz (HUD, menú, pausa, final), puntero y dibujo principal
// Para ajustar la conducción edita driftTuning y driftDrives; para los tiempos de medalla, driftCircuits.par.

const driftGameId="drift";
const driftLaps=3;
const driftStorageKey="background-lab.drift-gp.v1";
const driftSampleSpacing=5;
const driftPhysicsStep=1/120;
const driftMaxSpeed=52;
const driftKerbWidth=2.4;
const driftRunoff=14;
const driftCarMargin=.8;
const driftCarHalfWidth=1.2;
const driftCarHalfLength=2.3;
const driftNearPlane=.3;
const driftRoofLow=11.5;   // altura mínima de las paredes de la cueva
const driftCaveLean=-1;    // cuánto se cierran hacia dentro por arriba
let driftOwnPointerEvents=true;

const driftThemes={
  day:{
    skyTop:[78,150,232],skyHorizon:[196,224,248],fog:[190,218,244],
    grassA:[74,160,70],grassB:[66,148,62],roadA:[64,66,74],roadB:[70,72,80],
    kerbA:[222,52,52],kerbB:[244,244,244],wallA:[222,52,52],wallB:[244,244,244],
    mountain:[96,128,160],sun:{az:.9,alt:.55,color:[255,244,200]},stars:false,trees:"round",
    cloud:{color:[255,255,255],shade:[176,196,226],density:.55,alpha:.95}
  },
  sunset:{
    skyTop:[56,46,120],skyHorizon:[255,150,92],fog:[246,166,118],
    grassA:[196,176,104],grassB:[186,166,96],roadA:[70,66,78],roadB:[76,72,84],
    kerbA:[240,120,40],kerbB:[255,240,220],wallA:[240,120,40],wallB:[255,240,220],
    mountain:[120,70,110],sun:{az:-.7,alt:.1,color:[255,210,150]},stars:false,trees:"palm",
    cloud:{color:[255,214,186],shade:[150,86,128],density:.5,alpha:.9}
  },
  night:{
    skyTop:[4,5,20],skyHorizon:[34,22,78],fog:[20,14,48],
    grassA:[18,40,40],grassB:[14,34,36],roadA:[40,40,54],roadB:[46,46,60],
    kerbA:[255,60,170],kerbB:[60,230,255],wallA:[255,60,170],wallB:[60,230,255],
    mountain:[24,18,52],sun:{az:.5,alt:.45,color:[220,230,255]},stars:true,trees:"lamp",night:true,
    cloud:{color:[78,70,132],shade:[22,18,56],density:.5,alpha:.6}
  },
  desert:{
    skyTop:[110,166,228],skyHorizon:[250,226,172],fog:[244,218,168],
    grassA:[224,182,102],grassB:[214,172,94],roadA:[78,72,70],roadB:[84,78,76],
    kerbA:[210,70,40],kerbB:[250,240,225],wallA:[210,70,40],wallB:[250,240,225],
    mountain:[196,128,86],sun:{az:.2,alt:.7,color:[255,248,214]},stars:false,trees:"cactus",
    cloud:{color:[255,250,240],shade:[218,198,176],density:.28,alpha:.9}
  },
  snow:{
    skyTop:[150,180,222],skyHorizon:[236,243,251],fog:[228,237,247],
    grassA:[242,246,252],grassB:[228,234,244],roadA:[72,76,86],roadB:[78,82,92],
    kerbA:[40,110,210],kerbB:[245,248,255],wallA:[40,110,210],wallB:[245,248,255],
    mountain:[168,184,210],sun:{az:-.4,alt:.35,color:[255,252,240]},stars:false,trees:"pine",
    cloud:{color:[246,248,252],shade:[168,180,200],density:.85,alpha:.95}
  },
  cave:{
    skyTop:[8,6,10],skyHorizon:[46,34,48],fog:[30,23,34],
    grassA:[62,50,48],grassB:[55,44,44],roadA:[66,62,70],roadB:[74,69,78],
    kerbA:[70,220,230],kerbB:[52,44,60],wallA:[70,220,230],wallB:[74,60,72],
    mountain:[52,38,50],sun:null,stars:false,trees:"cave",night:true,cloud:null,ceiling:true,
    cliff:{offset:4,low:9,high:17,colorA:[112,88,92],colorB:[84,66,76]}
  },
  volcano:{
    skyTop:[24,6,8],skyHorizon:[196,62,22],fog:[96,34,24],
    grassA:[46,34,34],grassB:[39,28,30],roadA:[58,52,54],roadB:[66,59,60],
    kerbA:[255,106,20],kerbB:[56,40,38],wallA:[255,130,30],wallB:[62,44,40],
    mountain:[48,20,20],sun:null,stars:false,trees:"lava",night:true,volcano:true,embers:true,
    cloud:{color:[104,66,62],shade:[38,22,24],density:.75,alpha:.8}
  },
  canyon:{
    skyTop:[74,140,222],skyHorizon:[255,214,160],fog:[240,184,134],
    grassA:[198,116,66],grassB:[188,106,60],roadA:[84,70,66],roadB:[92,77,72],
    kerbA:[168,56,30],kerbB:[250,232,206],wallA:[168,56,30],wallB:[250,232,206],
    mountain:[176,88,60],sun:{az:-.2,alt:.5,color:[255,236,190]},stars:false,trees:"canyon",mesa:true,
    cloud:{color:[255,246,232],shade:[214,170,150],density:.25,alpha:.85},
    cliff:{offset:6,low:11,high:24,colorA:[204,108,62],colorB:[164,76,48]}
  }
};

// par: tiempos de oro / plata / bronce para las 3 vueltas, en segundos (calculados con el piloto automático, con margen para no cometer errores).
const driftCircuits=[
  {name:"Valle Verde",difficulty:1,tag:"Óvalo rápido · fácil",width:22,theme:"day",par:[98.1,110.6,129.8],
   points:[[0,-200],[160,-190],[250,-100],[250,60],[160,160],[0,190],[-160,160],[-250,60],[-250,-100],[-160,-190]]},
  {name:"Costa Sol",difficulty:3,tag:"Atardecer · horquillas",width:19,theme:"sunset",par:[155.8,175.7,206.2],
   points:[[0,-220],[180,-220],[300,-150],[320,-20],[220,60],[100,40],[40,120],[80,230],[-20,300],[-160,260],[-230,170],[-170,90],[-250,20],[-300,-90],[-210,-200]]},
  {name:"Neón Nocturno",difficulty:3,tag:"Noche · eses y curvas",width:19,theme:"night",par:[158.0,178.1,209.1],
   points:[[0,-250],[200,-250],[330,-170],[310,-50],[250,40],[290,130],[300,220],[150,300],[-20,250],[-100,140],[-250,170],[-340,60],[-300,-80],[-170,-120],[-120,-200]]},
  {name:"Desierto Dorado",difficulty:4,tag:"Largo y veloz",width:21,theme:"desert",par:[207.0,233.4,273.9],
   points:[[0,-300],[250,-300],[400,-200],[400,0],[280,120],[380,260],[250,350],[60,330],[-60,230],[-200,320],[-380,260],[-420,100],[-340,10],[-400,-100],[-340,-250],[-180,-280]]},
  {name:"Cumbre Nevada",difficulty:5,tag:"Técnico · el más difícil",width:16,theme:"snow",par:[203.8,229.7,269.7],
   points:[[0,-260],[150,-280],[260,-200],[230,-90],[100,-60],[60,40],[180,100],[280,200],[200,300],[60,260],[-60,300],[-200,260],[-190,140],[-80,100],[-110,-10],[-250,-40],[-330,-150],[-240,-240],[-120,-210]]},
  {name:"Cueva Cristal",difficulty:6,tag:"Extremo · oscuro y cerrado",width:15,runoff:7,theme:"cave",par:[230.9,260.6,306.3],
   points:[[0,-260],[170,-270],[270,-210],[260,-100],[160,-90],[90,-30],[150,50],[270,60],[300,170],[220,260],[100,230],[30,140],[-60,150],[-70,260],[-170,300],[-270,220],[-210,120],[-120,60],[-170,-20],[-290,-30],[-320,-140],[-230,-230],[-120,-190]]},
  {name:"Volcán Furioso",difficulty:6,tag:"Extremo · lava y horquillas",width:14.5,runoff:7,theme:"volcano",par:[269.5,304.2,357.5],
   points:[[0,-255],[136,-264],[255,-221],[280,-128],[204,-94],[110,-128],[51,-68],[102,0],[212,-8],[298,51],[272,153],[187,144],[119,85],[51,128],[94,212],[34,280],[-68,255],[-51,162],[-119,110],[-196,170],[-289,162],[-306,68],[-221,34],[-110,17],[-102,-60],[-212,-76],[-280,-162],[-212,-246],[-110,-204]]},
  {name:"Gran Cañón",difficulty:7,tag:"Extremo · largo y estrecho",width:14,runoff:6,theme:"canyon",par:[296.4,334.6,393.3],
   points:[[0,-279],[180,-287],[295,-238],[287,-139],[197,-131],[164,-66],[246,-25],[344,16],[353,131],[279,189],[205,131],[131,107],[98,180],[164,246],[139,320],[33,320],[-16,246],[16,164],[-25,90],[-107,115],[-115,213],[-205,271],[-303,213],[-279,123],[-197,57],[-246,-8],[-344,-33],[-353,-139],[-271,-172],[-197,-107],[-107,-123],[-131,-213],[-90,-271]]}
];

/* ---------- Utilidades ---------- */

function driftClamp(value,low,high){
  return Math.max(low,Math.min(high,value));
}

function driftLerp(first,second,amount){
  return first+(second-first)*amount;
}

function driftAngleDiff(first,second){
  return Math.atan2(Math.sin(first-second),Math.cos(first-second));
}

function driftMix(first,second,amount){
  return [
    first[0]+(second[0]-first[0])*amount,
    first[1]+(second[1]-first[1])*amount,
    first[2]+(second[2]-first[2])*amount
  ];
}

function driftRgb(color,alpha){
  const r=Math.round(driftClamp(color[0],0,255));
  const g=Math.round(driftClamp(color[1],0,255));
  const b=Math.round(driftClamp(color[2],0,255));
  return alpha===undefined?`rgb(${r},${g},${b})`:`rgba(${r},${g},${b},${alpha})`;
}

function driftRandomGenerator(seed){
  let state=seed|0;
  return function(){
    state=state+0x6D2B79F5|0;
    let value=Math.imul(state^state>>>15,1|state);
    value=value+Math.imul(value^value>>>7,61|value)^value;
    return ((value^value>>>14)>>>0)/4294967296;
  };
}

function driftShuffle(values){
  const shuffled=values.slice();
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  return shuffled;
}

function driftFormatTime(totalSeconds){
  if(!Number.isFinite(totalSeconds)||totalSeconds<=0)
    return "--:--.---";
  const minutes=Math.floor(totalSeconds/60);
  const seconds=totalSeconds-minutes*60;
  return `${minutes}:${seconds<10?"0":""}${seconds.toFixed(3)}`;
}

function driftUi(){
  return driftClamp(Math.min(driftVW(),driftVH())/560,.72,2.2);
}

function driftFont(weight,size){
  return `${weight} ${Math.round(size*driftUi())}px Inter,system-ui,sans-serif`;
}

// Paleta de colores de carrocería que se puede elegir en el menú (uno por cada coche).
const driftPalette=[
  {name:"Rojo",rgb:[255,77,77]},{name:"Naranja",rgb:[255,150,40]},{name:"Amarillo",rgb:[255,214,64]},
  {name:"Verde",rgb:[60,200,110]},{name:"Turquesa",rgb:[40,205,210]},{name:"Azul",rgb:[60,120,255]},
  {name:"Violeta",rgb:[150,90,255]},{name:"Rosa",rgb:[255,110,190]},{name:"Blanco",rgb:[236,238,245]},
  {name:"Grafito",rgb:[70,74,86]}
];

const driftCarModels=[
  {name:"GT CUPÉ",short:"GT",width:.87},
  {name:"RALLY",short:"RALLY",width:.92},
  {name:"HIPERDEPORTIVO",short:"HÍPER",width:.96}
];

function driftCarColor(drive){
  const key=drive||(driftSave&&driftSave.drive)||"rwd";
  const index=driftSave&&driftSave.colors?driftSave.colors[key]:0;
  return (driftPalette[index]||driftPalette[0]).rgb;
}

function driftSecondaryCarColor(drive){
  const key=drive||(driftSave&&driftSave.drive)||"rwd";
  const index=driftSave&&driftSave.secondaryColors?driftSave.secondaryColors[key]:5;
  return (driftPalette[index]||driftPalette[5]).rgb;
}

/* ---------- Guardado ---------- */

function driftEmptySave(){
  const count=driftCircuits.length;
  return {
    unlocked:1,
    best:new Array(count).fill(0),
    bestLap:new Array(count).fill(0),
    medal:new Array(count).fill(0),
    drift:new Array(count).fill(0),
    muted:false,
    drive:"rwd",
    colors:{rwd:0,fwd:5},secondaryColors:{rwd:5,fwd:2},
    players:1,drive2:"fwd",color2:3,secondaryColor2:8,model:0,model2:1,
    ghost:true,
    mode:"time",cpuLevel:1,cpuCount:4,champRaces:driftCircuits.length
  };
}

function driftLoadSave(){
  const save=driftEmptySave();
  try{
    const parsed=JSON.parse(localStorage.getItem(driftStorageKey)||"null");
    if(!parsed)
      return save;
    const unlocked=Number(parsed.unlocked);
    if(Number.isInteger(unlocked)&&unlocked>=1&&unlocked<=driftCircuits.length)
      save.unlocked=unlocked;
    for(const key of ["best","bestLap","medal","drift"]){
      if(!Array.isArray(parsed[key]))
        continue;
      for(let index=0;index<driftCircuits.length;index++){
        const value=Number(parsed[key][index]);
        if(Number.isFinite(value)&&value>=0)
          save[key][index]=key==="medal"?Math.min(3,Math.floor(value)):value;
      }
    }
    // Quien ya había terminado el último circuito antiguo recibe desbloqueado el siguiente.
    for(let index=0;index<driftCircuits.length-1;index++)
      if(save.best[index]>0)
        save.unlocked=Math.max(save.unlocked,index+2);
    if(["time","cpu","champ"].includes(parsed.mode))
      save.mode=parsed.mode;
    if([0,1,2].includes(parsed.cpuLevel))
      save.cpuLevel=parsed.cpuLevel;
    if(Number.isInteger(parsed.cpuCount)&&parsed.cpuCount>=1&&parsed.cpuCount<=10)
      save.cpuCount=parsed.cpuCount;
    if(Number.isInteger(parsed.champRaces)&&parsed.champRaces>=2&&parsed.champRaces<=driftCircuits.length)
      save.champRaces=parsed.champRaces;
    save.muted=parsed.muted===true;
    save.ghost=parsed.ghost!==false;
    if(parsed.players===2)
      save.players=2;
    if(parsed.drive2==="fwd"||parsed.drive2==="rwd")
      save.drive2=parsed.drive2;
    const color2=Number(parsed.color2);
    if(Number.isInteger(color2)&&color2>=0&&color2<driftPalette.length)
      save.color2=color2;
    const secondaryColor2=Number(parsed.secondaryColor2);
    if(Number.isInteger(secondaryColor2)&&secondaryColor2>=0&&secondaryColor2<driftPalette.length)
      save.secondaryColor2=secondaryColor2;
    const model=Number(parsed.model);
    if(Number.isInteger(model)&&model>=0&&model<driftCarModels.length)
      save.model=model;
    const model2=Number(parsed.model2);
    if(Number.isInteger(model2)&&model2>=0&&model2<driftCarModels.length)
      save.model2=model2;
    if(parsed.drive==="fwd"||parsed.drive==="rwd")
      save.drive=parsed.drive;
    if(parsed.colors)
      for(const key of ["rwd","fwd"]){
        const index=Number(parsed.colors[key]);
        if(Number.isInteger(index)&&index>=0&&index<driftPalette.length)
          save.colors[key]=index;
      }
    if(parsed.secondaryColors)
      for(const key of ["rwd","fwd"]){
        const index=Number(parsed.secondaryColors[key]);
        if(Number.isInteger(index)&&index>=0&&index<driftPalette.length)
          save.secondaryColors[key]=index;
      }
  }catch(error){
    console.error("No se pudo leer el guardado de Drift GP.",error);
  }
  return save;
}

function driftWriteSave(){
  try{
    localStorage.setItem(driftStorageKey,JSON.stringify(driftSave));
  }catch(error){
    console.error("No se pudo guardar el progreso de Drift GP.",error);
  }
}

let driftSave=driftLoadSave();

/* ---------- Construcción de la pista ---------- */

const driftTrackCache=[];

function driftBuildTrack(index){
  const circuit=driftCircuits[index];
  const points=circuit.points;
  const count=points.length;
  const dense=[];
  for(let i=0;i<count;i++){
    const p0=points[(i+count-1)%count];
    const p1=points[i];
    const p2=points[(i+1)%count];
    const p3=points[(i+2)%count];
    const steps=Math.max(8,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/3));
    for(let k=0;k<steps;k++){
      const t=k/steps;
      const t2=t*t;
      const t3=t2*t;
      const spline=axis=>.5*(
        2*p1[axis]+
        (-p0[axis]+p2[axis])*t+
        (2*p0[axis]-5*p1[axis]+4*p2[axis]-p3[axis])*t2+
        (-p0[axis]+3*p1[axis]-3*p2[axis]+p3[axis])*t3
      );
      dense.push([spline(0),spline(1)]);
    }
  }

  // Remuestreo a distancia constante.
  const cumulative=[0];
  for(let i=1;i<=dense.length;i++){
    const previous=dense[i-1];
    const next=dense[i%dense.length];
    cumulative.push(cumulative[i-1]+Math.hypot(next[0]-previous[0],next[1]-previous[1]));
  }
  const total=cumulative[dense.length];
  const n=Math.max(40,Math.round(total/driftSampleSpacing));
  const spacing=total/n;
  const x=new Float32Array(n);
  const z=new Float32Array(n);
  let pointer=0;
  for(let j=0;j<n;j++){
    const target=j*spacing;
    while(pointer<dense.length-1&&cumulative[pointer+1]<target)
      pointer++;
    const span=cumulative[pointer+1]-cumulative[pointer]||1;
    const amount=(target-cumulative[pointer])/span;
    const from=dense[pointer];
    const to=dense[(pointer+1)%dense.length];
    x[j]=driftLerp(from[0],to[0],amount);
    z[j]=driftLerp(from[1],to[1],amount);
  }

  const tx=new Float32Array(n);
  const tz=new Float32Array(n);
  const rx=new Float32Array(n);
  const rz=new Float32Array(n);
  for(let j=0;j<n;j++){
    const next=(j+1)%n;
    const previous=(j+n-1)%n;
    const dx=x[next]-x[previous];
    const dz=z[next]-z[previous];
    const length=Math.hypot(dx,dz)||1;
    tx[j]=dx/length;
    tz[j]=dz/length;
    rx[j]=tz[j];
    rz[j]=-tx[j];
  }

  const half=circuit.width*.5;
  const limit=half+driftKerbWidth+(circuit.runoff||driftRunoff);
  const track={
    n,spacing,length:total,x,z,tx,tz,rx,rz,half,limit,name:circuit.name,
    width:circuit.width,theme:driftThemes[circuit.theme],scenery:[],
    minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity
  };
  for(let j=0;j<n;j++){
    track.minX=Math.min(track.minX,x[j]);
    track.maxX=Math.max(track.maxX,x[j]);
    track.minZ=Math.min(track.minZ,z[j]);
    track.maxZ=Math.max(track.maxZ,z[j]);
  }
  driftBuildScenery(track,index);
  return track;
}

function driftDistanceToTrack(track,px,pz){
  let best=Infinity;
  for(let j=0;j<track.n;j++){
    const distance=(px-track.x[j])*(px-track.x[j])+(pz-track.z[j])*(pz-track.z[j]);
    if(distance<best)
      best=distance;
  }
  return Math.sqrt(best);
}

function driftBuildScenery(track,index){
  const random=driftRandomGenerator(7000+index*131);
  const kind=track.theme.trees;
  const cliff=track.theme.cliff;
  track.decals=[];
  const step=kind==="lamp"?7:3;
  const density=kind==="lamp"?1:cliff?.58:.7;
  for(let j=0;j<track.n;j+=step){
    for(const side of [-1,1]){
      if(random()>density)
        continue;
      // Con paredes de roca, los adornos van en la franja entre la valla y la pared.
      const offset=track.limit+(cliff?1.6+random()*(cliff.offset-3):5+(kind==="lamp"?1:random()*70));
      const px=track.x[j]+track.rx[j]*offset*side;
      const pz=track.z[j]+track.rz[j]*offset*side;
      if(driftDistanceToTrack(track,px,pz)<track.limit+(cliff?1:4))
        continue;
      track.scenery.push({
        kind,x:px,z:pz,size:(.8+random()*.6)*(cliff?.7:1),variant:random(),yaw:random()*Math.PI*2,
        side,glow:(j/step+(side>0?1:0))%2===0?0:1
      });
    }
  }
  // Carteles de circuito para dar escala al recorrido y puntos reconocibles a cada mapa.
  if(!cliff){
    const bannerStep=Math.max(24,Math.floor(track.n/6));
    for(let j=Math.floor(bannerStep/2);j<track.n;j+=bannerStep){
      const side=(Math.floor(j/bannerStep)&1)?-1:1;
      const offset=track.limit+12+random()*3;
      track.scenery.push({
        kind:"billboard",
        x:track.x[j]+track.rx[j]*offset*side,
        z:track.z[j]+track.rz[j]*offset*side,
        size:.88+random()*.22,variant:random(),yaw:Math.atan2(track.tx[j],track.tz[j]),side,
        glow:(j/bannerStep)&1
      });
    }
  }
  // Estalactitas colgando del techo de la cueva (también sobre la pista, muy por encima del coche).
  if(kind==="cave")
    for(let j=0;j<track.n;j+=4){
      const offset=(random()*2-1)*(track.limit+2);
      track.scenery.push({
        kind:"stalactite",x:track.x[j]+track.rx[j]*offset*.8,z:track.z[j]+track.rz[j]*offset*.8,
        size:.7+random()*.9,variant:random(),yaw:random()*Math.PI*2,side:1,glow:0
      });
    }
  // Charcos de lava.
  if(kind==="lava")
    for(let k=0;k<260;k++){
      const j=Math.floor(random()*track.n);
      const side=random()<.5?-1:1;
      const radius=2.5+random()*7;
      const offset=track.limit+radius+1+random()*45;
      const px=track.x[j]+track.rx[j]*offset*side;
      const pz=track.z[j]+track.rz[j]*offset*side;
      if(driftDistanceToTrack(track,px,pz)<track.limit+radius+1)
        continue;
      const shape=[];
      for(let a=0;a<9;a++){
        const angle=a/9*Math.PI*2;
        const r=radius*(.6+random()*.5);
        shape.push([Math.cos(angle)*r,Math.sin(angle)*r]);
      }
      track.decals.push({x:px,z:pz,shape,phase:random()*6});
    }
  // Rocas o arbustos de relleno lejos de la pista.
  for(let k=0;k<(cliff?0:70);k++){
    const j=Math.floor(random()*track.n);
    const side=random()<.5?-1:1;
    const offset=track.limit+30+random()*160;
    const px=track.x[j]+track.rx[j]*offset*side;
    const pz=track.z[j]+track.rz[j]*offset*side;
    if(driftDistanceToTrack(track,px,pz)<track.limit+20)
      continue;
    track.scenery.push({
      kind:kind==="lamp"?"tower":"rock",x:px,z:pz,size:1+random()*1.8,variant:random(),
      yaw:random()*Math.PI*2,side,glow:0
    });
  }
  driftBuildCliffs(track,random);
}

// Paredes de roca (cueva y cañón): un tramo cada dos muestras, sin huecos. En el interior de las curvas
// cerradas la pared se acerca a la valla en vez de desaparecer. La cueva tiene además techo abovedado.
function driftBuildCliffs(track,random){
  track.cliffs=[];
  track.roof=[];
  const cliff=track.theme.cliff;
  if(!cliff)
    return;
  const cave=!!track.theme.ceiling;
  const samples=[];
  for(let j=0;j<track.n-1;j+=2)
    samples.push(j);
  const heights=samples.map(()=>cave?driftRoofLow+random()*2.2:driftLerp(cliff.low,cliff.high,random()));
  const sides={};
  for(const side of [-1,1]){
    sides[side]=samples.map((j,k)=>{
      let offset=cliff.offset+random()*1.8;
      let x,z;
      for(;;){
        const lateral=side*(track.limit+offset);
        x=track.x[j]+track.rx[j]*lateral;
        z=track.z[j]+track.rz[j]*lateral;
        if(offset<=1.4||driftDistanceToTrack(track,x,z)>=track.limit+offset-.8)
          break;
        offset-=.6;
      }
      return {x,z,ox:track.rx[j]*side,oz:track.rz[j]*side,h:heights[k]};
    });
    sides[side].forEach((a,k)=>{
      const b=sides[side][(k+1)%samples.length];
      track.cliffs.push({a,b,x:(a.x+b.x)/2,z:(a.z+b.z)/2,tone:random()});
    });
  }
  if(!cave)
    return;
  // El techo une la parte alta de las dos paredes pasando por la clave de la bóveda.
  const top=(n,k)=>[n.x+n.ox*driftCaveLean,heights[k],n.z+n.oz*driftCaveLean];
  const ribs=samples.map((j,k)=>[top(sides[-1][k],k),[track.x[j],heights[k]+2+random()*1.5,track.z[j]],top(sides[1][k],k)]);
  ribs.forEach((a,k)=>{
    const b=ribs[(k+1)%ribs.length];
    track.roof.push({a,b,x:(a[1][0]+b[1][0])/2,z:(a[1][2]+b[1][2])/2,tone:random()});
  });
}

function driftRoofFaces(segment){
  const {a,b,tone}=segment;
  const color=[128+tone*44,100+tone*30,112+tone*34];
  const out=[];
  for(let k=0;k<2;k++)
    out.push({
      pts:[a[k],b[k],b[k+1],a[k+1]],
      center:[segment.x,60,segment.z],color:k?[color[0]*.84,color[1]*.84,color[2]*.84]:color,emissive:false
    });
  return out;
}

function driftGetTrack(index){
  if(!driftTrackCache[index])
    driftTrackCache[index]=driftBuildTrack(index);
  return driftTrackCache[index];
}

/* ---------- Estado ---------- */

let driftScreen="welcome"; // welcome | menu | countdown | racing | paused | finished | champion
let driftWelcomeSeen=false;
let driftPaintTarget="primary";
let driftSelected=0;
let driftCircuitIndex=0;
let driftTrack=null;
let driftCar=null;
let driftRace=null;
let driftCountdown=0;
let driftAccumulator=0;
let driftClock=0;
let driftLastDraw=0;
let driftCameraMode=0;
let driftTouchMode=false;
let driftListenersReady=false;
const driftSkidCell=30;
const driftSkidLimit=60000;
let driftSkidCount=0;
const driftGhostSkidLast={"-1":null,"1":null};
let driftGhostSmokeTick=0;
let driftGhostSkidTick=0;
let driftSkidTick=0;
let driftSmokeTick=0;
let driftInput={throttle:0,brake:0,steer:0,hand:0};
let driftPausedFrom="racing";
const driftKeys={};
const driftTouches=new Map();
const driftGhosts=[];
let driftGhostPlay=null;
let driftSkids=new Map(); // celdas de 30 m con todas las marcas de la carrera (3 vueltas)
let driftParticles=[];
let driftToasts=[];
function driftNewCam(){
  return {x:0,y:5,z:0,yaw:0,follow:0,pitch:.2,F:600,cx:0,cy:0,cosY:1,sinY:0,cosP:1,sinP:0,shake:0,fov:1};
}
let driftCam=driftNewCam();

// Dos jugadores: cada jugador tiene su coche, su carrera, su cámara y sus avisos; se "enlazan" a los globales
// (driftCar, driftRace, driftCam, driftToasts, driftInput) mientras se actualizan o se dibujan.
let driftTeam=null; // null en contrarreloj a solas; si no, todos los coches (los humanos primero)
let driftChamp=null; // campeonato en curso
let driftResults=null; // clasificación de la última carrera con rivales
let driftSilent=false; // silencia los sonidos mientras se actualiza un coche de la CPU
let driftScreenTime=0; // instante en que apareció la pantalla de resultados
let driftViewport=null; // {x,y,w,h} de la vista que se está dibujando (null = pantalla completa)
let driftVersusEnd=0;
const driftCodes={};
function driftVW(){
  return driftViewport?driftViewport.w:W();
}
function driftVH(){
  return driftViewport?driftViewport.h:H();
}
function driftBindPlayer(i){
  const p=driftTeam[i];
  driftCar=p.car;
  driftRace=p.race;
  driftCam=p.cam;
  driftToasts=p.toasts;
  driftInput=p.input;
}

function driftToast(text,color,size,time){
  driftToasts.push({text,color:color||"#fff",size:size||1,life:time||1.6,max:time||1.6});
  if(driftToasts.length>4)
    driftToasts.shift();
}

/* ---------- Coche ---------- */

function driftNewCar(track,index,driveKey,lateral,modelIndex){
  const j=((index%track.n)+track.n)%track.n;
  const side=lateral||0;
  return {
    x:track.x[j]+track.rx[j]*side,z:track.z[j]+track.rz[j]*side,h:Math.atan2(track.tx[j],track.tz[j]),
    vx:0,vz:0,steer:0,yawRate:0,roll:0,pitch:0,wheel:0,
    idx:j,lat:0,along:0,surface:"road",slip:0,speed:0,vF:0,vR:0,
    prevVF:0,impact:0,braking:false,slide:0,
    drive:driftDrives[driveKey||driftSave.drive]||driftDrives.rwd,color:null,
    model:Number.isInteger(modelIndex)?driftClamp(modelIndex,0,driftCarModels.length-1):0,
    skidLast:{"-1":null,"1":null},aLong:0,hbGrip:1,hold:0,holdDir:1,charge:0,chargeLevel:0,driftGrace:0,levelUp:0,
    boost:0,boostPower:0,boostLevel:0,boostFlash:0,skidTick:0,smokeTick:0,sparkTick:0
  };
}

// Posición del coche respecto a la pista: muestra más cercana, desplazamiento lateral y avance.
function driftLocate(car,track,everywhere){
  const n=track.n;
  let best=Infinity;
  let bestIndex=car.idx;
  if(everywhere){
    for(let j=0;j<n;j++){
      const distance=(car.x-track.x[j])*(car.x-track.x[j])+(car.z-track.z[j])*(car.z-track.z[j]);
      if(distance<best){
        best=distance;
        bestIndex=j;
      }
    }
  }else{
    for(let offset=-12;offset<=24;offset++){
      const j=(car.idx+offset+n)%n;
      const distance=(car.x-track.x[j])*(car.x-track.x[j])+(car.z-track.z[j])*(car.z-track.z[j]);
      if(distance<best){
        best=distance;
        bestIndex=j;
      }
    }
  }
  const dx=car.x-track.x[bestIndex];
  const dz=car.z-track.z[bestIndex];
  car.idx=bestIndex;
  car.lat=dx*track.rx[bestIndex]+dz*track.rz[bestIndex];
  car.along=dx*track.tx[bestIndex]+dz*track.tz[bestIndex];
}

function driftSurfaceAt(car,track){
  const lateral=Math.abs(car.lat);
  if(lateral<=track.half)
    return "road";
  return lateral<=track.half+driftKerbWidth?"kerb":"grass";
}

/* ---------- Física del coche ---------- */

// Todos los números que definen cómo se conduce están aquí, con su significado.
const driftTuning=Object.freeze({
  axleHalf:1.35,          // distancia del centro de masas a cada eje (m)
  inertia:1.6,            // inercia de giro (radio de giro al cuadrado)
  substeps:2,             // subpasos de integración por paso de física
  minSlipSpeed:3.5,       // velocidad mínima para calcular ángulos de deslizamiento
  tire:{stiffness:1.55,fallOff:.16,fallStart:1.2,fallSpan:2},
  steering:{
    lockMin:.1,lockRange:.5,lockSpeed:16,lockExponent:1.3,maxAngle:.62, // ángulo de ruedas según la velocidad
    taperStart:15,taperSpan:35,taperAmount:.42,                           // el volante pierde recorrido con la velocidad
    assist:.6,assistMax:.3,assistMaxSlip:1.2,assistDeadZone:.06,assistRamp:.2 // contravolante automático
  },
  load:{perAccel:.013,min:-.22,max:.2,gain:1.6},      // transferencia de peso al acelerar y frenar
  surface:{grass:.45,kerb:.96},                       // multiplicador de agarre
  drivetrain:{speedFade:80,reverseAccel:16,reverseLimit:-14},
  brake:{force:26,front:.56,rear:.44,minSpeed:1.5},
  handbrake:{grip:.55,gripIn:10,gripOut:4.5,drag:6,dragSpeed:6},
  frictionCircle:.6,                                  // cuánto agarre lateral roba la fuerza longitudinal
  recovery:{start:.9,span:.5,gain:.5},                // agarre extra para no hacer trompos
  stabilizer:{start:.62,holdExtra:.35,gain:10,max:8}, // alinea el coche con la trayectoria pasado cierto ángulo
  resistance:{drag:.003,rolling:.8,grass:1.1,grassSpeed:30,grassDrag:3,parked:10},
  hold:{
    // Derrape al estilo kart: el botón lo inicia y lo mantiene; al soltarlo se acaba y da el turbo.
    minSpeed:9,keepSpeed:5,startSteer:.25,releaseRate:7,
    angleBase:.5,angleSteer:.22,angleMin:.2,angleMax:.62,maxTorque:11,thrust:.55,coastThrottle:.3,
    yawBase:.8,yawPerSpeed:.025,yawFree:3
  },
  boost:{times:[0,.5,.82,1.2],power:[0,16,19,22],fade:.25},
  charge:{minSpeed:12,minSlip:.24,slipRef:.5,rateMin:.75,rateMax:1.45,levels:[.62,1.45,2.5],
    releaseSlip:.16,grace:.5,releaseSpeed:10},
  wall:{restitution:1.3,keep:.88,yawKeep:.5,loseChargeSpeed:4},
  body:{roll:.0075,rollMax:.11,pitch:.0011,pitchMax:.05,response:8,wheelRadius:.31}
});

// Dos tracciones con comportamiento propio. Cada eje tiene su agarre lateral y un círculo de fricción:
// el eje motriz que acelera (o los dos al frenar) pierde agarre lateral. Por eso la trasera sobrevira con el
// acelerador y la delantera subvira, pero suelta la zaga al levantar el pie o con el freno de mano.
const driftDrives={
  rwd:{key:"rwd",name:"Tracción trasera",short:"TRASERA",info:"Zaga ágil · derrapes amplios",
    gripF:15.8,gripR:15.0,engine:27.5,driveFront:false,
    stats:{accel:4,turn:3,drift:5},
    driftAngle:.5,holdGain:9,holdRear:.22,
    steerIn:6,steerOut:9,steerCurve:1,tirePeak:.17,yawDamping:.35,loadRate:6},
  fwd:{key:"fwd",name:"Tracción delantera",short:"DELANTERA",info:"Estable · giros suaves",
    gripF:16.4,gripR:17.6,engine:25.5,driveFront:true,
    stats:{accel:3,turn:5,drift:2},
    driftAngle:.46,holdGain:16,holdRear:.72,
    steerIn:2.6,steerOut:4.2,steerCurve:1.3,tirePeak:.2,yawDamping:2,loadRate:3.2}
};

// Curva del neumático: fuerza lateral normalizada (-1..1) según el ángulo de deslizamiento.
function driftTire(alpha,peak){
  const tire=driftTuning.tire;
  const x=Math.abs(alpha)/peak;
  const base=Math.tanh(tire.stiffness*x);
  const fall=1-tire.fallOff*driftClamp((x-tire.fallStart)/tire.fallSpan,0,1);
  return Math.sign(alpha)*base*fall;
}

// Ángulo de las ruedas delanteras: baja con la velocidad y suma el contravolante cuando el coche se cruza.
function driftWheelAngle(car,speed,u,beta){
  const s=driftTuning.steering;
  let delta=car.steer*(s.lockMin+s.lockRange/(1+Math.pow(speed/s.lockSpeed,s.lockExponent)));
  if(u>6&&Math.abs(beta)<s.assistMaxSlip)
    delta+=driftClamp(beta*s.assist,-s.assistMax,s.assistMax)
      *driftClamp((Math.abs(beta)-s.assistDeadZone)/s.assistRamp,0,1);
  return driftClamp(delta,-s.maxAngle,s.maxAngle);
}

// Empuje del sostén de derrape: lleva el ángulo de la zaga hacia un objetivo que regula el volante.
function driftHoldTorque(car,profile,beta){
  const h=driftTuning.hold;
  const along=driftClamp(car.steer*car.holdDir,-1,1);
  const target=-car.holdDir*driftClamp(profile.driftAngle*(h.angleBase+h.angleSteer*along),h.angleMin,h.angleMax);
  return driftClamp((beta-target)*profile.holdGain,-h.maxTorque,h.maxTorque);
}

// Resistencia total al avance (aire, rodadura, hierba y freno de aparcado).
function driftResistance(u,grass,parked){
  const r=driftTuning.resistance;
  let resistance=r.drag*u*Math.abs(u)+(u>.3?r.rolling:u<-.3?-r.rolling:0)+(grass?u*r.grass:0);
  if(grass&&u>r.grassSpeed)
    resistance+=(u-r.grassSpeed)*r.grassDrag;
  if(Math.abs(u)<.6&&parked)
    resistance+=u*r.parked;
  return resistance;
}

// Un subpaso de integración del modelo de dos ejes.
function driftIntegrate(car,input,h,surface,hand){
  const T=driftTuning;
  const profile=car.drive;
  const fx=Math.sin(car.h),fz=Math.cos(car.h),rx=Math.cos(car.h),rz=-Math.sin(car.h);
  const u=car.vx*fx+car.vz*fz;
  const v=car.vx*rx+car.vz*rz;
  const r=car.yawRate;
  const speed=Math.hypot(u,v);
  const forward=u>=0?1:-1;
  const uAbs=Math.max(Math.abs(u),T.minSlipSpeed);
  const grass=surface==="grass";
  const throttle=input.throttle;
  const brake=input.brake;

  const reversing=u<-2&&Math.abs(v)<Math.abs(u)*.5;
  const beta=speed>6&&!reversing?Math.atan2(v,u):0;
  const delta=driftWheelAngle(car,speed,u,beta);

  // Reparto de carga: acelerar pasa peso atrás, frenar lo pasa adelante.
  const shift=driftClamp(car.aLong*T.load.perAccel,T.load.min,T.load.max);
  const surfaceGrip=grass?T.surface.grass:surface==="kerb"?T.surface.kerb:1;
  const Gf=profile.gripF*(1-shift*T.load.gain)*surfaceGrip;
  let holdTorque=0;
  let holdRear=1;
  if(car.hold>0){
    const strength=Math.min(1,car.hold*2); // pleno efecto hasta la mitad del sostén
    holdTorque=driftHoldTorque(car,profile,beta)*strength;
    holdRear=1-profile.holdRear*strength;
  }
  const Gr=profile.gripR*(1+shift*T.load.gain)*surfaceGrip*car.hbGrip*holdRear;

  // Fuerzas longitudinales por eje (motor, freno y freno de mano).
  let driveAcc=0;
  let brakeAcc=0;
  if(throttle>0)
    driveAcc=throttle*Math.max(0,profile.engine*(1-u/T.drivetrain.speedFade));
  car.braking=false;
  if(brake>0){
    if(u>T.brake.minSpeed){
      brakeAcc=brake*T.brake.force;
      car.braking=true;
    }else if(u>T.drivetrain.reverseLimit)
      driveAcc-=brake*T.drivetrain.reverseAccel;
  }
  let Fxf=0;
  let Fxr=0;
  if(profile.driveFront)
    Fxf+=driveAcc;
  else
    Fxr+=driveAcc;
  Fxf-=brakeAcc*T.brake.front;
  Fxr-=brakeAcc*T.brake.rear;
  if(hand)
    Fxr-=Math.sign(u)*Math.min(T.handbrake.drag,Math.abs(u));
  Fxf=driftClamp(Fxf,-Gf,Gf);
  Fxr=driftClamp(Fxr,-Math.max(Gr,2),Math.max(Gr,2));

  // Fuerzas laterales con círculo de fricción.
  const rec=T.recovery;
  const recover=1+rec.gain*driftClamp((Math.abs(beta)-rec.start)/rec.span,0,1);
  const circle=T.frictionCircle;
  const capF=Gf*recover*Math.sqrt(Math.max(.04,1-Math.pow(circle*Math.abs(Fxf)/Math.max(Gf,1),2)));
  const capR=Gr*recover*Math.sqrt(Math.max(.04,1-Math.pow(circle*Math.abs(Fxr)/Math.max(Gr,1),2)));
  const alphaF=Math.atan2(v+r*T.axleHalf,uAbs)-delta*forward;
  const alphaR=Math.atan2(v-r*T.axleHalf,uAbs);
  const Fyf=-capF*driftTire(alphaF,profile.tirePeak);
  const Fyr=-capR*driftTire(alphaR,profile.tirePeak);
  const cd=Math.cos(delta),sd=Math.sin(delta);
  const bodyFx=Fxf*cd-Fyf*sd;
  const bodyFy=Fxf*sd+Fyf*cd;

  let boostAcc=0;
  if(car.hold>0&&throttle>T.hold.coastThrottle&&u>0)
    boostAcc+=T.hold.thrust*Math.min(1,car.hold*2)*throttle*Math.max(0,profile.engine*(1-u/T.drivetrain.speedFade));
  if(car.boost>0&&u>0)
    boostAcc+=car.boostPower*Math.min(1,car.boost/T.boost.fade);

  const ax=bodyFx+Fxr-driftResistance(u,grass,throttle===0&&brake===0)+boostAcc;
  const ay=bodyFy+Fyr;
  // Estabilizador arcade: pasado cierto ángulo de derrape la zaga se alinea con la trayectoria, así no hay trompos.
  const st=T.stabilizer;
  const align=Math.sign(beta)*driftClamp((Math.abs(beta)-st.start-car.hold*st.holdExtra)*st.gain,0,st.max);
  const yawAcc=(T.axleHalf*bodyFy-T.axleHalf*Fyr)/T.inertia-r*profile.yawDamping+align+holdTorque;

  car.vx+=(fx*ax+rx*ay)*h;
  car.vz+=(fz*ax+rz*ay)*h;
  const yawLimit=car.hold>0?T.hold.yawBase+Math.abs(u)*T.hold.yawPerSpeed:T.hold.yawFree;
  car.yawRate=driftClamp(r+yawAcc*h,-yawLimit,yawLimit);
  car.h+=car.yawRate*h;
  car.x+=car.vx*h;
  car.z+=car.vz*h;
  car.aLong+=(ax-car.aLong)*Math.min(1,h*profile.loadRate);
  car.slide=v;
}

// Volante suavizado: velocidad de giro y curva propias de cada tracción.
function driftUpdateSteering(car,input,dt,hand){
  const s=driftTuning.steering;
  const limit=hand||car.hold>0?1:1-s.taperAmount*driftClamp((car.speed-s.taperStart)/s.taperSpan,0,1);
  const shaped=Math.sign(input.steer)*Math.pow(Math.abs(input.steer),car.drive.steerCurve);
  const target=shaped*limit;
  const rate=Math.abs(target)>Math.abs(car.steer)?car.drive.steerIn:car.drive.steerOut;
  car.steer+=driftClamp(target-car.steer,-rate*dt,rate*dt);
  const hb=driftTuning.handbrake;
  car.hbGrip+=((hand?hb.grip:1)-car.hbGrip)*Math.min(1,dt*(hand?hb.gripIn:hb.gripOut));
}

// Carga del derrape: al terminarlo con carga suficiente hay un acelerón.
function driftUpdateCharge(car,dt){
  const c=driftTuning.charge;
  const drifting=car.speed>c.minSpeed&&car.slip>c.minSlip&&car.surface!=="grass";
  if(drifting){
    car.driftGrace=0;
    car.charge+=dt*driftClamp(car.slip/c.slipRef,c.rateMin,c.rateMax);
    const level=car.charge>=c.levels[2]?3:car.charge>=c.levels[1]?2:car.charge>=c.levels[0]?1:0;
    if(level>car.chargeLevel){
      car.chargeLevel=level;
      car.levelUp=level;
    }
  }else if(car.charge>0){
    car.driftGrace+=dt;
    if(car.slip<c.releaseSlip||car.driftGrace>c.grace||car.speed<c.releaseSpeed)
      driftReleaseCharge(car);
  }
}

// Inclinación de la carrocería y giro de ruedas (solo visual).
function driftAnimateBody(car,dt){
  const b=driftTuning.body;
  const rollTarget=driftClamp(car.yawRate*car.vF*b.roll,-b.rollMax,b.rollMax);
  car.roll+=(rollTarget-car.roll)*Math.min(1,dt*b.response);
  const pitchTarget=driftClamp(-car.aLong*b.pitch,-b.pitchMax,b.pitchMax);
  car.pitch+=(pitchTarget-car.pitch)*Math.min(1,dt*b.response);
  car.wheel+=car.vF*dt/b.wheelRadius;
}

// Muros: empuja el coche dentro de la pista, rebota y pierde la carga del derrape si el golpe es fuerte.
function driftResolveWalls(car,track){
  // Lo que sobresale hacia la valla depende de lo cruzado que esté el coche: ni costado ni morro la atraviesan.
  const along=Math.abs(Math.sin(car.h)*track.tx[car.idx]+Math.cos(car.h)*track.tz[car.idx]);
  const reach=driftCarHalfWidth*along+driftCarHalfLength*Math.sqrt(Math.max(0,1-along*along));
  const limit=track.limit-Math.max(driftCarMargin,reach-.35);
  if(Math.abs(car.lat)<=limit)
    return;
  const w=driftTuning.wall;
  const side=car.lat>0?1:-1;
  const excess=Math.abs(car.lat)-limit;
  const i=car.idx;
  car.x-=track.rx[i]*side*excess;
  car.z-=track.rz[i]*side*excess;
  const normalX=-track.rx[i]*side;
  const normalZ=-track.rz[i]*side;
  const normalSpeed=car.vx*normalX+car.vz*normalZ;
  if(normalSpeed<0){
    car.vx-=w.restitution*normalSpeed*normalX;
    car.vz-=w.restitution*normalSpeed*normalZ;
    car.vx*=w.keep;
    car.vz*=w.keep;
    car.yawRate*=w.yawKeep;
    car.impact=Math.max(car.impact,-normalSpeed);
    if(-normalSpeed>w.loseChargeSpeed){
      car.charge=0;
      car.chargeLevel=0;
      car.boost=0;
    }
  }
  car.lat=side*limit;
}

// Un paso completo de física para un coche (jugador, piloto automático o fantasma de pruebas).
function driftStepCar(car,input,dt,track){
  const hand=input.hand>0;
  driftUpdateSteering(car,input,dt,hand);
  driftUpdateHold(car,input,dt);
  const substeps=driftTuning.substeps;
  for(let k=0;k<substeps;k++)
    driftIntegrate(car,input,dt/substeps,car.surface,hand);
  if(car.boost>0)
    car.boost=Math.max(0,car.boost-dt);

  const fx=Math.sin(car.h),fz=Math.cos(car.h),rx=Math.cos(car.h),rz=-Math.sin(car.h);
  car.vF=car.vx*fx+car.vz*fz;
  car.vR=car.vx*rx+car.vz*rz;
  car.speed=Math.hypot(car.vx,car.vz);
  car.slip=Math.atan2(Math.abs(car.vR),Math.max(Math.abs(car.vF),1));

  driftUpdateCharge(car,dt);
  driftAnimateBody(car,dt);
  driftLocate(car,track,false);
  car.surface=driftSurfaceAt(car,track);
  driftResolveWalls(car,track);
}

// Derrape estilo kart: con el botón pulsado y el volante girado el coche se cruza; mientras sigas
// pulsando se mantiene (el volante abre o cierra la curva) y al soltar termina y concede el turbo cargado.
function driftUpdateHold(car,input,dt){
  const h=driftTuning.hold;
  const held=input.hand>0;
  const canDrift=car.speed>h.minSpeed&&car.vF>0&&car.surface!=="grass";
  if(held&&canDrift&&car.hold<.5&&Math.abs(input.steer)>h.startSteer){
    car.hold=1;
    car.holdDir=Math.sign(input.steer);
  }
  if(car.hold>0){
    if(!held){
      car.hold-=h.releaseRate*dt;
      if(car.chargeLevel>0)
        driftReleaseCharge(car);
    }
    if(car.speed<h.keepSpeed||car.surface==="grass"||car.vF<0||car.hold<0)
      car.hold=0;
  }
}

// Al terminar un derrape con carga, concede el acelerón correspondiente a su nivel.
function driftReleaseCharge(car){
  const level=car.chargeLevel;
  if(level>0){
    car.boost=driftTuning.boost.times[level];
    car.boostPower=driftTuning.boost.power[level];
    car.boostLevel=level;
    car.boostFlash=level;
  }
  car.charge=0;
  car.chargeLevel=0;
  car.driftGrace=0;
}

/* ---------- Piloto automático (menú, tras la meta y cálculo de medallas) ---------- */

function driftBotInput(car,track,caution,drift,lane,pace){
  const n=track.n;
  const speed=car.speed;
  const lookAhead=Math.max(2,Math.round((14+speed*.55)/track.spacing));
  const target=(car.idx+lookAhead)%n;
  const offset=lane||0;
  const error=driftAngleDiff(Math.atan2(
    track.x[target]+track.rx[target]*offset-car.x,track.z[target]+track.rz[target]*offset-car.z
  ),car.h);
  const steer=driftClamp(error*1.8,-1,1);

  // Velocidad objetivo según la curvatura más cerrada por delante.
  const windowSamples=Math.round((speed*1.5+25)/track.spacing);
  let maxCurvature=.0005;
  for(let k=0;k<windowSamples;k+=2){
    const a=(car.idx+k)%n;
    const b=(car.idx+k+3)%n;
    const turn=Math.abs(driftAngleDiff(
      Math.atan2(track.tx[b],track.tz[b]),
      Math.atan2(track.tx[a],track.tz[a])
    ));
    maxCurvature=Math.max(maxCurvature,turn/(3*track.spacing));
  }
  const targetSpeed=driftClamp(Math.sqrt((caution||22)/maxCurvature),13,driftMaxSpeed*.97*(pace||1));
  let throttle=0;
  let brake=0;
  if(speed<targetSpeed-1)
    throttle=1;
  else if(speed>targetSpeed+3)
    brake=driftClamp((speed-targetSpeed)/8,0,1);
  else
    throttle=.35;
  const hand=drift&&Math.abs(steer)>.45&&speed>22?1:0; // el piloto del menú derrapa en las curvas
  return {throttle,brake,steer,hand};
}

/* ---------- Rivales de la CPU ---------- */

const driftFieldSize=5;
const driftPoints=[10,7,5,3,1];
// caution: aceleración lateral con la que toma las curvas · pace: punta · engine/grip: mejoras del coche
// boostEvery: segundos entre turbos en recta (0 = sin turbo).
const driftCpuLevels=[
  {name:"FÁCIL",color:"#9bffcf",caution:16,pace:.8,engine:.9,grip:1,boostEvery:0,boostLevel:0},
  {name:"INTERMEDIO",color:"#ffd76a",caution:23,pace:.94,engine:1,grip:1.08,boostEvery:9,boostLevel:1},
  {name:"DIFÍCIL",color:"#ff8a7a",caution:34,pace:1.13,engine:1.17,grip:1.32,boostEvery:4.5,boostLevel:3}
];
const driftCpuDrivers=[
  {name:"Rayo",skill:1.04,lane:-3.6},{name:"Nitro",skill:1.02,lane:3.6},
  {name:"Brisa",skill:1,lane:-1.8},{name:"Titán",skill:.98,lane:1.8},
  {name:"Cometa",skill:.96,lane:-4.6},{name:"Turbo",skill:.94,lane:4.6},
  {name:"Sombra",skill:.92,lane:-.8},{name:"Chispa",skill:.9,lane:.8},
  {name:"Fénix",skill:.88,lane:-2.8},{name:"Vórtex",skill:.86,lane:2.8}
];
// Parrilla compacta de tres carriles; cada fila queda a 15 m de la anterior.
function driftGridSlot(slot){
  const lanes=[-3,0,3];
  return [Math.floor(slot/3)*3+1,lanes[slot%3]];
}

function driftCpuInput(p,dt){
  const car=p.car;
  const track=driftTrack;
  const level=driftCpuLevels[driftSave.cpuLevel];
  const ai=p.ai;
  // Si hay un coche justo delante, lo esquiva por el otro lado.
  let lane=ai.lane;
  const fx=Math.sin(car.h),fz=Math.cos(car.h),rx=Math.cos(car.h),rz=-Math.sin(car.h);
  for(const other of driftTeam){
    if(other===p)
      continue;
    const dx=other.car.x-car.x,dz=other.car.z-car.z;
    const ahead=dx*fx+dz*fz;
    const across=dx*rx+dz*rz;
    if(ahead>0&&ahead<11&&Math.abs(across)<2.6)
      lane=driftClamp(car.lat+(across>0?-3.2:3.2),-track.half+1.4,track.half-1.4);
  }
  const skill=driftSave.cpuLevel===2?1+(ai.skill-1)*.4:ai.skill;
  const input=driftBotInput(car,track,level.caution*skill,false,lane,level.pace*(.5+skill*.5));
  // Turbo de la CPU: solo en recta y con el coche bien colocado.
  if(level.boostEvery){
    ai.boostWait-=dt;
    if(ai.boostWait<=0&&car.speed>18&&Math.abs(input.steer)<.12&&input.throttle===1&&car.surface!=="grass"){
      car.charge=0;
      car.chargeLevel=level.boostLevel;
      driftReleaseCharge(car);
      ai.boostWait=level.boostEvery*(2-ai.skill)*(.8+Math.random()*.4);
    }
  }
  return input;
}

// Devuelve a la pista a un coche de la CPU que se haya quedado atascado.
function driftCpuUnstick(p,dt){
  const car=p.car;
  const track=driftTrack;
  p.ai.stuck=car.speed<4?p.ai.stuck+dt:0;
  if(p.ai.stuck<1.8)
    return;
  p.ai.stuck=0;
  const i=car.idx;
  car.x=track.x[i];
  car.z=track.z[i];
  car.h=Math.atan2(track.tx[i],track.tz[i]);
  car.vx=Math.sin(car.h)*12;
  car.vz=Math.cos(car.h)*12;
  car.yawRate=0;
}

/* ---------- Carrera ---------- */

function driftNewRace(index){
  return {
    index,time:0,lap:1,lapStart:0,lapTimes:[],cp:[false,false,false],
    bestLap:0,finished:false,finishTime:0,medal:0,newRecord:false,newLapRecord:false,
    drift:{pending:0,mult:1,time:0,idle:0,active:false,banked:0},
    ghost:[],ghostTimer:0,wrongWay:0,wallHits:0,prevIdx:0
  };
}

function driftSetTrack(index){
  driftCircuitIndex=index;
  driftTrack=driftGetTrack(index);
}

function driftClearEffects(){
  driftSkids=new Map();
  driftSkidCount=0;
  driftGhostSkidLast[-1]=null;
  driftGhostSkidLast[1]=null;
  driftParticles=[];
  driftToasts=[];
  if(driftTeam)
    for(const p of driftTeam)
      p.toasts=[];
}

function driftSnapCamera(){
  const car=driftCar;
  driftCam.yaw=car.h;
  driftCam.follow=car.h;
  driftCam.fov=1;
  driftCam.shake=0;
}

function driftStartDemo(index){
  driftTeam=null;
  driftSetTrack(index);
  driftCar=driftNewCar(driftTrack,driftTrack.n-3);
  driftCar.model=driftSave.model;
  driftCar.vx=Math.sin(driftCar.h)*20;
  driftCar.vz=Math.cos(driftCar.h)*20;
  driftRace=null;
  driftGhostPlay=null;
  driftClearEffects();
  driftSnapCamera();
}

// Carrera con varios coches: duelo de 2 jugadores o parrilla de 5 contra la CPU.
function driftStartField(index){
  driftEnsureAudio();
  driftSetTrack(index);
  const humans=[{id:"p1",name:driftSave.players===2?"JUGADOR 1":"TÚ",key:driftSave.drive,color:driftCarColor(driftSave.drive),
    secondaryColor:driftSecondaryCarColor(driftSave.drive),model:driftSave.model,human:true}];
  if(driftSave.players===2)
    humans.push({id:"p2",name:"JUGADOR 2",key:driftSave.drive2,color:driftPalette[driftSave.color2].rgb,
      secondaryColor:driftPalette[driftSave.secondaryColor2].rgb,model:driftSave.model2,human:true});
  const specs=humans.slice();
  const duel=driftSave.mode==="time";
  if(!duel){
    const rivalCount=driftSave.mode==="cpu"?driftSave.cpuCount:Math.max(0,driftFieldSize-humans.length);
    const used=humans.map(s=>s.color);
    const free=driftShuffle(driftPalette.map((_,k)=>k).filter(k=>!used.includes(driftPalette[k].rgb)));
    const models=driftShuffle(driftCarModels.map((_,k)=>k));
    for(let k=0;k<rivalCount;k++){
      const colorIndex=free.length?free[k%free.length]:(k+1)%driftPalette.length;
      const driver=driftCpuDrivers[k%driftCpuDrivers.length];
      specs.push({
        id:`cpu${k+1}`,name:driver.name,key:Math.random()<.5?"fwd":"rwd",
        color:driftPalette[colorIndex].rgb,secondaryColor:driftPalette[(colorIndex+5)%driftPalette.length].rgb,
        model:models[k%models.length],human:false,
        ai:{skill:driver.skill,lane:driver.lane,boostWait:3+Math.random()*4,stuck:0}
      });
    }
  }
  // Orden de salida: en campeonato, el resultado de la carrera anterior.
  let grid=driftChamp&&driftChamp.grid;
  if(!grid){
    const ids=specs.filter(s=>!s.human).map(s=>s.id);
    grid=ids.slice(0,2).concat(humans.map(s=>s.id),ids.slice(2));
  }
  driftTeam=specs.map(s=>{
    const slot=grid.indexOf(s.id);
    const gridSlot=driftGridSlot(slot);
    const car=duel
      ?driftNewCar(driftTrack,0,s.key,s.id==="p1"?-2.6:2.6,s.model)
      :driftNewCar(driftTrack,-gridSlot[0],s.key,gridSlot[1],s.model);
    car.color=s.color;
    car.secondaryColor=s.secondaryColor;
    if(!s.human){
      const level=driftCpuLevels[driftSave.cpuLevel];
      car.drive={...car.drive,engine:car.drive.engine*level.engine,gripF:car.drive.gripF*level.grip,gripR:car.drive.gripR*level.grip};
    }
    const race=driftNewRace(index);
    race.prevIdx=car.idx;
    return {
      id:s.id,name:s.name,color:s.color,human:s.human,ai:s.ai,car,race,cam:driftNewCam(),toasts:[],
      input:{throttle:0,brake:0,steer:0,hand:0},place:duel?specs.indexOf(s)+1:slot+1
    };
  });
  driftGhostPlay=null;
  driftResults=null;
  driftClearEffects();
  for(let i=driftTeam.length-1;i>=0;i--){
    driftBindPlayer(i);
    driftSnapCamera();
  }
  driftVersusEnd=0;
  driftCountdown=3.6;
  driftScreen="countdown";
  driftAccumulator=0;
}

// Pantalla dividida solo cuando hay dos personas.
function driftSplit(){
  return !!driftTeam&&driftTeam.length>1&&driftTeam[1].human;
}

function driftStartChampionship(first){
  const count=driftCircuits.length;
  driftChamp={
    rounds:Array.from({length:driftSave.champRaces},(_,k)=>(first+k)%count),
    round:0,grid:null,standings:{}
  };
  driftStartRace(driftChamp.rounds[0]);
}

function driftStartRace(index){
  if(driftSave.mode!=="time"||driftSave.players===2)
    return driftStartField(index);
  driftTeam=null;
  driftEnsureAudio();
  driftSetTrack(index);
  driftCar=driftNewCar(driftTrack,0,driftSave.drive,0,driftSave.model);
  driftRace=driftNewRace(index);
  driftRace.prevIdx=driftCar.idx;
  driftGhostPlay=driftGhosts[index]||null;
  driftClearEffects();
  driftSnapCamera();
  driftCountdown=3.6;
  driftScreen="countdown";
  driftAccumulator=0;
}

function resetDriftGame(){
  driftEnsureListeners();
  driftSave=driftLoadSave();
  driftSelected=driftClamp(driftSelected,0,(driftSave.mode==="time"?driftSave.unlocked:driftCircuits.length)-1);
  driftChamp=null;
  driftResults=null;
  driftMenuScroll=driftSelected;
  driftScreen=driftWelcomeSeen?"menu":"welcome";
  driftWelcomeSeen=true;
  for(const key of Object.keys(driftKeys))
    driftKeys[key]=false;
  for(const key of Object.keys(driftCodes))
    driftCodes[key]=false;
  driftTouches.clear();
  driftStartDemo(driftSelected);
}

function resizeDriftGame(){
  driftMinimapCache=null;
}

function driftRespawn(){
  if(driftScreen!=="racing"||!driftCar||driftRace.finished)
    return;
  const car=driftCar;
  const track=driftTrack;
  const i=car.idx;
  car.x=track.x[i];
  car.z=track.z[i];
  car.h=Math.atan2(track.tx[i],track.tz[i]);
  car.vx=0;
  car.vz=0;
  car.yawRate=0;
  car.steer=0;
  car.lat=0;
  car.charge=0;
  car.chargeLevel=0;
  car.boost=0;
  car.hold=0;
  car.skidLast[-1]=null;
  car.skidLast[1]=null;
  driftLoseDrift("");
  driftToast("Reaparecer","#cfe8ff");
}

function driftLoseDrift(text){
  const drift=driftRace.drift;
  if(drift.pending>5&&text)
    driftToast(text,"#ff8a7a");
  drift.pending=0;
  drift.mult=1;
  drift.time=0;
  drift.idle=0;
  drift.active=false;
}

function driftBankDrift(){
  const drift=driftRace.drift;
  const points=Math.round(drift.pending);
  if(points>=30){
    drift.banked+=points;
    driftToast(`+${points}`,"#ffd76a",1.15,1.3);
    driftBeep(660,.12,"sine",.05,990);
  }
  drift.pending=0;
  drift.mult=1;
  drift.time=0;
  drift.idle=0;
  drift.active=false;
}

// Posición en carrera de un jugador (vueltas completas + avance por la pista).
function driftProgress(p){
  const n=driftTrack.n;
  let idx=p.car.idx;
  if(p.race.lap===1&&!p.race.cp[0]&&idx>n*.9)
    idx-=n;
  return (p.race.lap-1)*n+idx;
}

function driftUpdatePlaces(){
  const order=driftTeam.slice().sort((a,b)=>{
    if(a.race.finished!==b.race.finished)
      return a.race.finished?-1:1;
    if(a.race.finished)
      return a.race.finishTime-b.race.finishTime;
    return driftProgress(b)-driftProgress(a);
  });
  order.forEach((p,k)=>{
    p.place=k+1;
  });
}

function driftFinishFieldRacer(){
  const race=driftRace;
  race.finished=true;
  race.finishTime=race.time;
  if(race.drift.pending>0)
    driftBankDrift();
  driftUpdatePlaces();
  const player=driftTeam.find(p=>p.race===race);
  if(!player.human)
    return;
  driftToast(`¡META! ${player.place}º`,player.place===1?"#ffd76a":"#cfe8ff",1.3,2.5);
  driftBeep(523,.14,"sine",.06);
  driftBeep(784,.28,"sine",.06,0,.14);
  const waiting=driftTeam.some(p=>p.human&&!p.race.finished);
  // Cuando llegan todas las personas se cierra enseguida; si falta una, tiene 15 s.
  driftVersusEnd=waiting?15:2.5;
}

// Cierra la carrera: a quien no ha llegado se le estima el tiempo según su avance.
function driftCloseRace(){
  const track=driftTrack;
  const rows=driftTeam.map(p=>{
    let time=p.race.finishTime;
    if(!p.race.finished){
      const done=Math.max(0,driftProgress(p))*track.spacing;
      const average=driftClamp(done/Math.max(p.race.time,1),18,45);
      time=p.race.time+Math.max(1,driftLaps*track.length-done)/average;
    }
    return {
      id:p.id,name:p.name,color:p.color,human:p.human,time,finished:p.race.finished,
      bestLap:p.race.bestLap,drift:p.race.drift.banked
    };
  });
  rows.sort((a,b)=>a.finished!==b.finished?(a.finished?-1:1):a.time-b.time);
  rows.forEach((row,k)=>{
    row.place=k+1;
    row.points=driftPoints[k]||0;
    const player=driftTeam.find(p=>p.id===row.id);
    player.place=k+1;
  });
  driftResults=rows;
  if(driftChamp){
    for(const row of rows){
      const entry=driftChamp.standings[row.id]||
        (driftChamp.standings[row.id]={id:row.id,name:row.name,color:row.color,human:row.human,points:0,time:0,places:[]});
      entry.points+=row.points;
      entry.time+=row.time;
      entry.places[driftChamp.round]=row.place;
    }
  }
  driftShowResults("finished");
}

function driftShowResults(screen){
  driftScreen=screen;
  driftScreenTime=performance.now();
  driftTouches.clear();
}

function driftChampOrder(){
  return Object.values(driftChamp.standings).sort((a,b)=>b.points-a.points||a.time-b.time);
}

// Choques entre coches: separa cada pareja y reparte el impulso.
function driftCarCollision(){
  for(let i=0;i<driftTeam.length;i++)
    for(let k=i+1;k<driftTeam.length;k++)
      driftCollidePair(driftTeam[i],driftTeam[k]);
}

function driftCollidePair(first,second){
  const a=first.car;
  const b=second.car;
  const dx=b.x-a.x;
  const dz=b.z-a.z;
  const axes=[];
  for(const car of [a,b]){
    axes.push([Math.cos(car.h),-Math.sin(car.h)]);
    axes.push([Math.sin(car.h),Math.cos(car.h)]);
  }
  let smallest=Infinity;
  let nx=0,nz=0;
  for(const [x,z] of axes){
    const aForward=Math.sin(a.h)*x+Math.cos(a.h)*z;
    const aRight=Math.cos(a.h)*x-Math.sin(a.h)*z;
    const bForward=Math.sin(b.h)*x+Math.cos(b.h)*z;
    const bRight=Math.cos(b.h)*x-Math.sin(b.h)*z;
    const reachA=driftCarHalfLength*Math.abs(aForward)+driftCarHalfWidth*Math.abs(aRight);
    const reachB=driftCarHalfLength*Math.abs(bForward)+driftCarHalfWidth*Math.abs(bRight);
    const distance=dx*x+dz*z;
    const overlap=reachA+reachB-Math.abs(distance);
    if(overlap<=0)
      return;
    if(overlap<smallest){
      smallest=overlap;
      const direction=distance<0?-1:1;
      nx=x*direction;
      nz=z*direction;
    }
  }
  const push=smallest*.5+.005;
  a.x-=nx*push;
  a.z-=nz*push;
  b.x+=nx*push;
  b.z+=nz*push;
  const relative=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;
  if(relative>=0)
    return;
  const impulse=-(1+.45)*relative/2;
  a.vx-=impulse*nx;
  a.vz-=impulse*nz;
  b.vx+=impulse*nx;
  b.vz+=impulse*nz;
  if(relative<-4&&(first.human||second.human)){
    for(const p of [first,second])
      p.cam.shake=Math.max(p.cam.shake,Math.min(.7,-relative/20));
    const now=performance.now();
    if(now-driftLastBump>140){
      driftLastBump=now;
      driftBeep(110,.1,"square",.05,60);
    }
    for(let k=0;k<6;k++)
      driftParticles.push({
        kind:"spark",x:(a.x+b.x)/2,y:.5,z:(a.z+b.z)/2,
        vx:(Math.random()-.5)*10,vy:Math.random()*5,vz:(Math.random()-.5)*10,
        life:.4,max:.4,size:.12
      });
  }
}
let driftLastBump=0;

function driftFinishRace(){
  if(driftTeam){
    driftFinishFieldRacer();
    return;
  }
  const race=driftRace;
  const index=race.index;
  race.finished=true;
  race.finishTime=race.time;
  const par=driftCircuits[index].par;
  race.medal=race.time<=par[0]?3:race.time<=par[1]?2:race.time<=par[2]?1:0;
  if(driftRace.drift.pending>0)
    driftBankDrift();
  if(!driftSave.best[index]||race.time<driftSave.best[index]){
    if(driftSave.best[index])
      race.newRecord=true;
    driftSave.best[index]=race.time;
  }
  if(race.bestLap&&(!driftSave.bestLap[index]||race.bestLap<driftSave.bestLap[index])){
    if(driftSave.bestLap[index])
      race.newLapRecord=true;
    driftSave.bestLap[index]=race.bestLap;
  }
  driftSave.medal[index]=Math.max(driftSave.medal[index],race.medal);
  driftSave.drift[index]=Math.max(driftSave.drift[index],race.drift.banked);
  if(index+2>driftSave.unlocked&&index+1<driftCircuits.length)
    driftSave.unlocked=index+2;
  driftWriteSave();
  const ghost=driftGhosts[index];
  if(!ghost||race.time<ghost.time)
    driftGhosts[index]={time:race.time,frames:race.ghost};
  driftShowResults("finished");
  driftBeep(523,.14,"sine",.06);
  driftBeep(659,.14,"sine",.06,0,.12);
  driftBeep(784,.28,"sine",.06,0,.24);
}

function driftRaceTick(dt){
  const race=driftRace;
  const car=driftCar;
  const track=driftTrack;
  race.time+=dt;

  // Puntos de control y vueltas.
  const n=track.n;
  const previous=race.prevIdx;
  const idx=car.idx;
  for(let k=0;k<3;k++){
    const checkpoint=Math.floor(n*(k+1)/4);
    if(idx>=checkpoint&&idx<checkpoint+14&&(k===0||race.cp[k-1]))
      race.cp[k]=true;
  }
  if(previous>n*.75&&idx<n*.25&&race.cp[0]&&race.cp[1]&&race.cp[2]){
    const lapTime=race.time-race.lapStart;
    race.lapTimes.push(lapTime);
    if(!race.bestLap||lapTime<race.bestLap){
      race.bestLap=lapTime;
      driftToast(`Mejor vuelta ${driftFormatTime(lapTime)}`,"#9bffcf",.9,2);
    }
    race.lapStart=race.time;
    race.cp=[false,false,false];
    race.lap++;
    driftBeep(880,.1,"sine",.05);
    if(race.lap>driftLaps){
      race.lap=driftLaps;
      driftFinishRace();
      return;
    }
    driftToast(race.lap===driftLaps?"¡Última vuelta!":`Vuelta ${race.lap}`,"#fff",1.2,1.4);
  }
  race.prevIdx=idx;

  // Marcha atrás por la pista.
  const forward=car.vx*track.tx[idx]+car.vz*track.tz[idx];
  race.wrongWay=forward<-4?race.wrongWay+dt:Math.max(0,race.wrongWay-dt*2);

  // Derrapes.
  const drift=race.drift;
  const drifting=car.speed>12&&car.slip>.25&&car.surface!=="grass";
  if(drifting){
    drift.active=true;
    drift.idle=0;
    drift.time+=dt;
    drift.mult=1+Math.min(4,Math.floor(drift.time/2));
    drift.pending+=dt*car.speed*car.slip*57.3*.1*drift.mult;
  }else if(drift.active){
    drift.idle+=dt;
    if(car.surface==="grass")
      driftLoseDrift("¡Derrape perdido!");
    else if(drift.idle>.7)
      driftBankDrift();
  }
  if(car.impact>6){
    race.wallHits++;
    driftLoseDrift("¡Derrape perdido!");
  }

  // Fantasma: se graba cada 0.05 s.
  race.ghostTimer+=dt;
  if(race.ghostTimer>=.05){
    race.ghostTimer-=.05;
    race.ghost.push([car.x,car.z,car.h,driftIsSliding(car)?car.slip:0]);
  }
}

/* ---------- Efectos (marcas, humo, chispas) ---------- */

function driftWheelPosition(car,side,rear){
  const fx=Math.sin(car.h);
  const fz=Math.cos(car.h);
  const rx=Math.cos(car.h);
  const rz=-Math.sin(car.h);
  const forward=rear?-1.35:1.35;
  return [car.x+rx*.98*side+fx*forward,car.z+rz*.98*side+fz*forward];
}

function driftIsSliding(car){
  return car.speed>8&&(car.slip>.2||car.braking&&car.speed>20)&&car.surface!=="grass";
}

// Guarda una marca de neumático en la celda de la rejilla que le corresponde.
function driftAddSkid(mark){
  if(driftSkidCount>=driftSkidLimit)
    return;
  const key=Math.floor(mark.x2/driftSkidCell)*100003+Math.floor(mark.z2/driftSkidCell);
  let cell=driftSkids.get(key);
  if(!cell){
    cell=[];
    driftSkids.set(key,cell);
  }
  cell.push(mark);
  driftSkidCount++;
}

// Marcas y humo de un coche (el jugador o el fantasma) con los neumáticos traseros.
function driftTireTrail(car,sliding,last,ghost,slip){
  for(const side of [-1,1]){
    const position=driftWheelPosition(car,side,true);
    const previous=last[side];
    if(sliding&&previous)
      driftAddSkid({
        x1:previous[0],z1:previous[1],x2:position[0],z2:position[1],
        a:driftClamp(.25+slip,.2,.7)*(ghost?.7:1),ghost
      });
    last[side]=sliding?position:null;
  }
}

function driftSmokeFrom(car,vx,vz,ghost){
  for(const side of [-1,1]){
    const position=driftWheelPosition(car,side,true);
    driftParticles.push({
      kind:"smoke",ghost,x:position[0],y:.3,z:position[1],
      vx:vx*.2+(Math.random()-.5)*2,vy:.8+Math.random()*.8,vz:vz*.2+(Math.random()-.5)*2,
      life:.9+Math.random()*.5,max:1.4,size:.7+Math.random()*.5
    });
  }
}

// El fantasma también derrapa: deja sus marcas y su humo (azulados) en las tres vueltas.
function driftGhostEffects(dt){
  const ghost=driftGhostState();
  if(!ghost){
    driftGhostSkidLast[-1]=null;
    driftGhostSkidLast[1]=null;
    return;
  }
  const ghostCar={x:ghost.x,z:ghost.z,h:ghost.h};
  driftGhostSkidTick+=dt;
  if(driftGhostSkidTick>=.03){
    driftGhostSkidTick=0;
    driftTireTrail(ghostCar,ghost.sliding,driftGhostSkidLast,true,ghost.slip);
  }
  driftGhostSmokeTick+=dt;
  if(ghost.sliding&&driftGhostSmokeTick>=.05){
    driftGhostSmokeTick=0;
    driftSmokeFrom(ghostCar,ghost.vx,ghost.vz,true);
  }
}

function driftSpawnEffects(car,dt){
  const sliding=driftIsSliding(car);
  car.skidTick+=dt;
  if(car.skidTick>=.03){
    car.skidTick=0;
    driftTireTrail(car,sliding,car.skidLast,false,car.slip);
  }
  car.smokeTick+=dt;
  if(sliding&&car.smokeTick>=.035){
    car.smokeTick=0;
    driftSmokeFrom(car,car.vx,car.vz,false);
  }
  driftGhostEffects(dt);
  driftBoostEffects(car,dt);
  if(car.impact>5){
    const count=Math.min(14,Math.round(car.impact));
    for(let k=0;k<count;k++){
      driftParticles.push({
        kind:"spark",x:car.x,y:.5,z:car.z,
        vx:(Math.random()-.5)*14,vy:Math.random()*6,vz:(Math.random()-.5)*14,
        life:.4+Math.random()*.4,max:.8,size:.12
      });
    }
    driftCam.shake=Math.max(driftCam.shake,Math.min(1,car.impact/20));
    driftBeep(90+Math.random()*40,.12,"square",Math.min(.08,car.impact/200),45);
  }
  car.impact=0;
  const cap=driftTeam?820:420;
  if(driftParticles.length>cap)
    driftParticles.splice(0,driftParticles.length-cap);
}

const driftLevelColors=[null,[90,170,255],[255,165,50],[214,104,255]];
const driftBoostNames=["","¡Acelerón!","¡Turbo!","¡TURBO MÁXIMO!"];
let driftSparkTick=0;

function driftSparkAt(x,z,color,spread,life){
  driftParticles.push({
    kind:"spark",x,y:.3+Math.random()*.2,z,
    vx:(Math.random()-.5)*spread,vy:.6+Math.random()*3,vz:(Math.random()-.5)*spread,
    life:life*(.6+Math.random()*.5),max:life,size:.1,color
  });
}

// Chispas de carga del derrape, subida de nivel y llamas del acelerón.
function driftBoostEffects(car,dt){
  const racing=driftScreen==="racing";
  if(car.levelUp>0){
    const color=driftLevelColors[car.levelUp];
    for(const side of [-1,1]){
      const position=driftWheelPosition(car,side,true);
      for(let k=0;k<7;k++)
        driftSparkAt(position[0],position[1],color,7,.5);
    }
    if(racing)
      driftBeep(480+car.levelUp*150,.07,"triangle",.045);
    car.levelUp=0;
  }
  if(car.chargeLevel>0&&car.charge>0){
    car.sparkTick+=dt;
    if(car.sparkTick>=.045){
      car.sparkTick=0;
      const color=driftLevelColors[car.chargeLevel];
      for(const side of [-1,1]){
        const position=driftWheelPosition(car,side,true);
        driftSparkAt(position[0],position[1],color,3.5,.35);
      }
    }
  }
  if(car.boostFlash>0){
    if(racing){
      const color=driftLevelColors[car.boostFlash];
      driftToast(driftBoostNames[car.boostFlash],driftRgb(color),1.1,1.1);
      driftBeep(260,.4,"sawtooth",.045,880);
    }
    driftCam.shake=Math.max(driftCam.shake,.3);
    car.boostFlash=0;
  }
  if(car.boost>0){
    const color=driftLevelColors[car.boostLevel]||driftLevelColors[1];
    const fx=Math.sin(car.h),fz=Math.cos(car.h);
    for(let k=0;k<2;k++)
      driftParticles.push({
        kind:"spark",x:car.x-fx*2.15,y:.5+Math.random()*.15,z:car.z-fz*2.15,
        vx:car.vx*.55-fx*6+(Math.random()-.5)*2,vy:Math.random()*1.2,vz:car.vz*.55-fz*6+(Math.random()-.5)*2,
        life:.22,max:.22,size:.14,color
      });
  }
}

function driftUpdateParticles(seconds){
  for(let k=driftParticles.length-1;k>=0;k--){
    const p=driftParticles[k];
    p.life-=seconds;
    if(p.life<=0){
      driftParticles.splice(k,1);
      continue;
    }
    if(p.kind==="spark")
      p.vy-=16*seconds;
    p.x+=p.vx*seconds;
    p.y=Math.max(.05,p.y+p.vy*seconds);
    p.z+=p.vz*seconds;
  }
  for(let k=driftToasts.length-1;k>=0;k--){
    driftToasts[k].life-=seconds;
    if(driftToasts[k].life<=0)
      driftToasts.splice(k,1);
  }
}

/* ---------- Sonido ---------- */

let driftAudio=null;

function driftEnsureAudio(){
  if(driftSave.muted)
    return null;
  try{
    if(!driftAudio){
      const AudioContextClass=window.AudioContext||window.webkitAudioContext;
      if(!AudioContextClass)
        return null;
      const ac=new AudioContextClass();
      const master=ac.createGain();
      master.gain.value=.55;
      master.connect(ac.destination);
      const filter=ac.createBiquadFilter();
      filter.type="lowpass";
      filter.frequency.value=650;
      const engineGain=ac.createGain();
      engineGain.gain.value=0;
      filter.connect(engineGain);
      engineGain.connect(master);
      const engine=ac.createOscillator();
      engine.type="sawtooth";
      engine.connect(filter);
      engine.start();
      const engine2=ac.createOscillator();
      engine2.type="triangle";
      engine2.connect(filter);
      engine2.start();
      const buffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
      const data=buffer.getChannelData(0);
      for(let k=0;k<data.length;k++)
        data[k]=Math.random()*2-1;
      const noise=ac.createBufferSource();
      noise.buffer=buffer;
      noise.loop=true;
      const noiseFilter=ac.createBiquadFilter();
      noiseFilter.type="bandpass";
      noiseFilter.frequency.value=1500;
      noiseFilter.Q.value=1.1;
      const noiseGain=ac.createGain();
      noiseGain.gain.value=0;
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(master);
      noise.start();
      driftAudio={ac,master,engine,engine2,filter,engineGain,noiseGain};
    }
    if(driftAudio.ac.state==="suspended")
      driftAudio.ac.resume();
    return driftAudio;
  }catch(error){
    console.error("No se pudo iniciar el audio de Drift GP.",error);
    return null;
  }
}

function driftBeep(frequency,duration,type,volume,slideTo,delay){
  const audio=driftAudio;
  if(driftSilent||!audio||driftSave.muted||audio.ac.state!=="running")
    return;
  try{
    const start=audio.ac.currentTime+(delay||0);
    const oscillator=audio.ac.createOscillator();
    const gain=audio.ac.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(frequency,start);
    if(slideTo)
      oscillator.frequency.exponentialRampToValueAtTime(slideTo,start+duration);
    gain.gain.setValueAtTime(volume,start);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    oscillator.connect(gain);
    gain.connect(audio.master);
    oscillator.start(start);
    oscillator.stop(start+duration+.03);
  }catch(error){
    console.error("No se pudo reproducir un sonido de Drift GP.",error);
  }
}

function driftUpdateAudio(active){
  const audio=driftAudio;
  if(!audio)
    return;
  const now=audio.ac.currentTime;
  let engineLevel=0;
  let noiseLevel=0;
  let frequency=48;
  const car=driftCar;
  if(active&&car&&!driftSave.muted){
    const inRace=driftScreen==="racing"||driftScreen==="countdown";
    const volume=inRace?1:.3;
    frequency=46+car.speed*3.7+driftInput.throttle*16;
    engineLevel=(.05+driftInput.throttle*.04+car.speed/driftMaxSpeed*.04)*volume;
    if(driftScreen==="racing"&&car.speed>8){
      noiseLevel=driftClamp((car.slip-.12)*1.5,0,.3)*(car.surface==="grass"?.5:1);
      if(car.braking)
        noiseLevel=Math.max(noiseLevel,.12);
    }
  }
  audio.engine.frequency.setTargetAtTime(frequency,now,.05);
  audio.engine2.frequency.setTargetAtTime(frequency*.5,now,.05);
  audio.filter.frequency.setTargetAtTime(380+frequency*4,now,.08);
  audio.engineGain.gain.setTargetAtTime(engineLevel,now,.08);
  audio.noiseGain.gain.setTargetAtTime(noiseLevel,now,.06);
}

// Si la página deja de dibujar este juego, se silencia el motor.
setInterval(()=>{
  if(driftAudio&&performance.now()-driftLastDraw>400)
    driftUpdateAudio(false);
},300);

/* ---------- Entrada ---------- */

function driftIsActive(){
  if(typeof current==="undefined"||current!==driftGameId)
    return false;
  if(typeof customizationPanel!=="undefined"&&customizationPanel&&customizationPanel.open)
    return false;
  return true;
}

function driftTouchButtons(){
  const ui=driftUi();
  const size=74*ui;
  const margin=14*ui;
  const bottom=driftVH()-margin-size;
  return {
    left:{x:margin,y:bottom,w:size,h:size,label:"◀"},
    right:{x:margin+size+10*ui,y:bottom,w:size,h:size,label:"▶"},
    gas:{x:driftVW()-margin-size*1.25,y:bottom-size*.15,w:size*1.25,h:size*1.25,label:"▲"},
    brake:{x:driftVW()-margin-size*1.25-size-10*ui,y:bottom,w:size,h:size,label:"▼"},
    hand:{x:driftVW()-margin-size*1.25-size*2-20*ui,y:bottom,w:size,h:size,label:"DRIFT"}
  };
}

function driftHit(rect,x,y){
  return x>=rect.x&&x<=rect.x+rect.w&&y>=rect.y&&y<=rect.y+rect.h;
}

// Mandos: el primero sirve al jugador 1 (o a cualquiera con un jugador) y el segundo al jugador 2.
function driftPadInput(index){
  let pads=[];
  try{
    pads=navigator.getGamepads?Array.from(navigator.getGamepads()).filter(pad=>pad&&pad.connected):[];
  }catch(error){
    pads=[];
  }
  const pad=pads[index];
  if(!pad)
    return null;
  const button=n=>pad.buttons[n]?pad.buttons[n].value||(pad.buttons[n].pressed?1:0):0;
  let steer=pad.axes[0]||0;
  steer=Math.abs(steer)>.15?driftClamp(steer,-1,1):0;
  steer+=button(15)-button(14);
  return {
    throttle:Math.max(button(7),button(0)),
    brake:Math.max(button(6),button(1)),
    steer:driftClamp(steer,-1,1),
    hand:button(5)>.5||button(4)>.5||button(2)>.5?1:0
  };
}

const driftKeySets=[
  {up:["KeyW"],down:["KeyS"],left:["KeyA"],right:["KeyD"],hand:["Space","ShiftLeft"]},
  {up:["ArrowUp","Numpad8"],down:["ArrowDown","Numpad5"],left:["ArrowLeft","Numpad4"],right:["ArrowRight","Numpad6"],hand:["ShiftRight","Numpad0","Slash"]}
];

// player: 0 o 1 en pantalla dividida; sin argumento (un jugador) vale cualquier tecla.
function driftReadInput(player){
  let throttle,brake,steer=0,hand;
  if(player===undefined){
    const key=name=>driftKeys[name]===true;
    const held=new Set(driftTouches.values());
    throttle=key("arrowup")||key("w")||held.has("gas")?1:0;
    brake=key("arrowdown")||key("s")||held.has("brake")?1:0;
    if(key("arrowleft")||key("a")||held.has("left"))
      steer-=1;
    if(key("arrowright")||key("d")||held.has("right"))
      steer+=1;
    hand=key(" ")||key("shift")||held.has("hand")?1:0;
  }else{
    const set=driftKeySets[player];
    const any=names=>names.some(name=>driftCodes[name]===true);
    throttle=any(set.up)?1:0;
    brake=any(set.down)?1:0;
    if(any(set.left))
      steer-=1;
    if(any(set.right))
      steer+=1;
    hand=any(set.hand)?1:0;
  }
  const pad=driftPadInput(player||0);
  if(pad){
    throttle=Math.max(throttle,pad.throttle);
    brake=Math.max(brake,pad.brake);
    if(pad.steer!==0&&(steer===0||Math.abs(pad.steer)>Math.abs(steer)))
      steer=pad.steer;
    hand=Math.max(hand,pad.hand);
  }
  return {throttle,brake,steer,hand};
}

function driftSetPause(){
  if(driftScreen==="racing"||driftScreen==="countdown"){
    driftPausedFrom=driftScreen;
    driftScreen="paused";
    driftTouches.clear();
    driftUpdateAudio(false);
  }else if(driftScreen==="paused"){
    driftScreen=driftPausedFrom;
  }
}

// Activa o desactiva el fantasma de tu mejor vuelta de la sesión (se guarda).
function driftToggleGhost(){
  driftSave.ghost=!driftSave.ghost;
  driftWriteSave();
  driftGhostSkidLast[-1]=null;
  driftGhostSkidLast[1]=null;
  driftBeep(driftSave.ghost?560:360,.06,"triangle",.04);
}

function driftToggleMute(){
  driftSave.muted=!driftSave.muted;
  driftWriteSave();
  if(driftSave.muted)
    driftUpdateAudio(false);
  else
    driftEnsureAudio();
}

function driftTogglePlayers(){
  driftSave.players=driftSave.players===2?1:2;
  driftWriteSave();
  driftBeep(driftSave.players===2?620:420,.07,"triangle",.045);
}

function driftSetDrive2(key){
  driftSave.drive2=key||(driftSave.drive2==="rwd"?"fwd":"rwd");
  driftWriteSave();
  driftBeep(330,.06,"triangle",.045,440);
}

function driftCycleColor2(){
  driftSetColor2(driftSave.color2+1);
}

function driftSetColor2(index){
  driftPaintTarget="p2primary";
  driftSave.color2=((index%driftPalette.length)+driftPalette.length)%driftPalette.length;
  driftWriteSave();
  driftBeep(520,.04,"triangle",.035);
}

function driftCycleSecondaryColor2(){
  driftSetSecondaryColor2(driftSave.secondaryColor2+1);
}

function driftSetSecondaryColor2(index){
  driftPaintTarget="p2secondary";
  driftSave.secondaryColor2=((index%driftPalette.length)+driftPalette.length)%driftPalette.length;
  driftWriteSave();
  driftBeep(520,.04,"triangle",.035);
}

function driftSetModel(index,player){
  const model=((index%driftCarModels.length)+driftCarModels.length)%driftCarModels.length;
  if(player==="p2"){
    driftSave.model2=model;
  }else{
    driftSave.model=model;
    if(driftScreen==="menu")
      driftStartDemo(driftSelected);
  }
  driftWriteSave();
  driftBeep(460+model*100,.05,"triangle",.04);
}

function driftCycleModel(player){
  driftSetModel((player==="p2"?driftSave.model2:driftSave.model)+1,player);
}

function driftRespawnPlayer(i){
  if(!driftTeam)
    return;
  driftBindPlayer(i);
  driftRespawn();
  driftBindPlayer(0);
}

const driftModes=[["time","CONTRARRELOJ"],["cpu","CONTRA CPU"],["champ","CAMPEONATO"]];

function driftSetMode(mode){
  if(driftSave.mode===mode)
    return;
  driftSave.mode=mode;
  if(mode==="time"&&driftSelected+1>driftSave.unlocked){
    driftSelected=driftSave.unlocked-1;
    driftStartDemo(driftSelected);
  }
  driftWriteSave();
  driftBeep(560,.06,"triangle",.045);
}

function driftCycleMode(){
  const index=driftModes.findIndex(m=>m[0]===driftSave.mode);
  driftSetMode(driftModes[(index+1)%driftModes.length][0]);
}

function driftCycleCpuLevel(){
  driftSave.cpuLevel=(driftSave.cpuLevel+1)%driftCpuLevels.length;
  driftWriteSave();
  driftBeep(380+driftSave.cpuLevel*120,.06,"triangle",.045);
}

function driftChangeRaces(delta){
  driftSave.champRaces=driftClamp(driftSave.champRaces+delta,2,driftCircuits.length);
  driftWriteSave();
  driftBeep(500+delta*80,.05,"triangle",.04);
}

function driftLocked(index){
  return driftSave.mode==="time"&&index+1>driftSave.unlocked;
}

function driftChooseCircuit(delta){
  const next=driftClamp(driftSelected+delta,0,driftCircuits.length-1);
  if(next===driftSelected)
    return;
  driftSelected=next;
  driftStartDemo(next);
  driftBeep(440,.05,"triangle",.04);
}

function driftSetDrive(key){
  if(!driftDrives[key]||driftSave.drive===key)
    return;
  driftSave.drive=key;
  driftWriteSave();
  driftStartDemo(driftSelected);
  driftBeep(330,.06,"triangle",.045,440);
}

function driftSetColor(index){
  const count=driftPalette.length;
  driftSave.colors[driftSave.drive]=((index%count)+count)%count;
  driftWriteSave();
  driftBeep(520,.04,"triangle",.035);
}

function driftCycleColor(delta){
  driftSetColor(driftSave.colors[driftSave.drive]+delta);
}

function driftSetSecondaryColor(index){
  const count=driftPalette.length;
  driftPaintTarget="secondary";
  driftSave.secondaryColors[driftSave.drive]=((index%count)+count)%count;
  driftWriteSave();
  driftBeep(520,.04,"triangle",.035);
}

function driftCycleSecondaryColor(delta){
  driftSetSecondaryColor(driftSave.secondaryColors[driftSave.drive]+delta);
}

function driftChangeCpuCount(delta){
  driftSave.cpuCount=driftClamp(driftSave.cpuCount+delta,1,10);
  driftWriteSave();
  driftBeep(500+delta*80,.05,"triangle",.04);
}

function driftCycleActivePaint(delta){
  if(driftPaintTarget==="secondary")
    driftCycleSecondaryColor(delta);
  else if(driftPaintTarget==="p2primary")
    driftSetColor2(driftSave.color2+delta);
  else if(driftPaintTarget==="p2secondary")
    driftSetSecondaryColor2(driftSave.secondaryColor2+delta);
  else
    driftCycleColor(delta);
}

function driftActivateSelection(){
  if(driftLocked(driftSelected)){
    driftBeep(120,.12,"square",.04,80);
    return;
  }
  if(driftSave.mode==="champ")
    driftStartChampionship(driftSelected);
  else
    driftStartRace(driftSelected);
}

function driftFinishedAction(action){
  if(action==="next"){
    driftSelected=driftRace.index+1;
    driftStartRace(driftSelected);
  }else if(action==="retry"){
    driftStartRace(driftRace.index);
  }else if(action==="nextRound"){
    driftChamp.grid=driftResults.map(row=>row.id);
    driftChamp.round++;
    driftStartRace(driftChamp.rounds[driftChamp.round]);
  }else if(action==="final"){
    driftShowResults("champion");
    driftBeep(523,.14,"sine",.06);
    driftBeep(784,.14,"sine",.06,0,.12);
    driftBeep(1046,.4,"sine",.06,0,.24);
  }else if(action==="again"){
    driftStartChampionship(driftChamp.rounds[0]);
  }else if(action==="menu"){
    driftSelected=driftChamp?driftChamp.rounds[0]:driftRace.index;
    resetDriftGame();
  }
}

document.addEventListener("keydown",event=>{
  if(!driftIsActive())
    return;
  const target=event.target;
  if(target instanceof Element&&target.closest("input,select,textarea,[contenteditable=true]"))
    return;
  const key=event.key.toLowerCase();
  driftCodes[event.code]=true;
  driftEnsureAudio();
  if(driftScreen==="welcome"){
    if(key==="enter"||key===" "||key==="escape"){
      driftScreen="menu";
      driftBeep(620,.08,"triangle",.045);
    }
    event.preventDefault();
    return;
  }
  if(key==="g"){
    driftToggleGhost();
    event.preventDefault();
    return;
  }
  const handled=["arrowup","arrowdown","arrowleft","arrowright"," ","enter","escape","/","+","-"].includes(key);
  if(driftScreen==="menu"){
    if(key==="arrowleft"||key==="a")
      driftChooseCircuit(-1);
    else if(key==="arrowright"||key==="d")
      driftChooseCircuit(1);
    else if(key==="enter"||key===" ")
      driftActivateSelection();
    else if(key==="t")
      driftSetDrive(driftSave.drive==="rwd"?"fwd":"rwd");
    else if(key==="arrowup")
      driftCycleActivePaint(1);
    else if(key==="arrowdown")
      driftCycleActivePaint(-1);
    else if(key==="x")
      driftPaintTarget=driftPaintTarget==="primary"?"secondary":"primary";
    else if(key==="c")
      driftCycleModel("p1");
    else if(key==="n")
      driftTogglePlayers();
    else if(key==="v")
      driftCycleMode();
    else if(key==="f"&&driftSave.mode!=="time")
      driftCycleCpuLevel();
    else if((key==="+"||key==="-")&&driftSave.mode==="champ")
      driftChangeRaces(key==="+"?1:-1);
    else if((key==="+"||key==="-")&&driftSave.mode==="cpu")
      driftChangeCpuCount(key==="+"?1:-1);
    else if(key==="y"&&driftSave.players===2)
      driftSetDrive2();
    else if(key==="k"&&driftSave.players===2)
      driftCycleColor2();
    else if(key==="u"&&driftSave.players===2)
      driftCycleSecondaryColor2();
    else if(key==="l"&&driftSave.players===2)
      driftCycleModel("p2");
    else if(key==="m")
      driftToggleMute();
  }else if(driftScreen==="finished"||driftScreen==="champion"){
    // Margen para no saltarse los resultados con la tecla de derrape aún pulsada.
    if((key==="enter"||key===" ")&&!event.repeat&&performance.now()-driftScreenTime>700)
      driftFinishedAction(driftFinishedActions()[0]);
    else if(key==="r"&&driftFinishedActions().includes("retry"))
      driftFinishedAction("retry");
    else if(key==="escape"||key==="q")
      driftFinishedAction("menu");
    else if(key==="m")
      driftToggleMute();
  }else if(driftScreen==="paused"){
    if(key==="p"||key==="escape"||key==="enter")
      driftSetPause();
    else if(key==="r")
      driftStartRace(driftRace.index);
    else if(key==="q")
      resetDriftGame();
    else if(key==="m")
      driftToggleMute();
  }else{
    driftKeys[key]=true;
    if(key==="p"||key==="escape")
      driftSetPause();
    else if(key==="r"&&driftScreen==="racing")
      driftTeam?driftRespawnPlayer(0):driftRespawn();
    else if(key==="enter"&&driftScreen==="racing"&&driftSplit())
      driftRespawnPlayer(1);
    else if(key==="c")
      driftCameraMode=(driftCameraMode+1)%2;
    else if(key==="m")
      driftToggleMute();
  }
  if(handled||key==="shift")
    event.preventDefault();
});

document.addEventListener("keyup",event=>{
  driftCodes[event.code]=false;
  driftKeys[event.key.toLowerCase()]=false;
});

window.addEventListener("blur",()=>{
  for(const key of Object.keys(driftKeys))
    driftKeys[key]=false;
  for(const key of Object.keys(driftCodes))
    driftCodes[key]=false;
  driftTouches.clear();
  if(driftIsActive()&&(driftScreen==="racing"||driftScreen==="countdown"))
    driftSetPause();
});

/* ---------- Bucle de actualización ---------- */

let driftLastCount=0;
let driftStuckTime=0;
let driftMinimapCache=null;

function driftStepVersus(dt){
  const track=driftTrack;
  const split=driftSplit();
  for(let i=0;i<driftTeam.length;i++){
    driftBindPlayer(i);
    const p=driftTeam[i];
    driftSilent=!p.human;
    let input;
    if(driftScreen==="countdown")
      input={throttle:0,brake:0,steer:0,hand:0};
    else if(!p.human)
      input=driftCpuInput(p,dt);
    else if(driftRace.finished||driftScreen!=="racing")
      input=driftBotInput(driftCar,track,22);
    else
      input=driftReadInput(split?i:undefined);
    driftInput=input;
    p.input=input;
    driftStepCar(driftCar,input,dt,track);
    driftSpawnEffects(driftCar,dt);
    if(driftScreen==="racing"&&!driftRace.finished)
      driftRaceTick(dt);
    if(driftScreen!=="countdown"&&(!p.human||driftRace.finished||driftScreen!=="racing"))
      driftCpuUnstick({car:p.car,ai:p.ai||(p.autoAi||(p.autoAi={stuck:0}))},dt);
    driftSilent=false;
  }
  driftBindPlayer(0);
  driftCarCollision();
  if(driftScreen==="racing"){
    driftUpdatePlaces();
    if(driftVersusEnd>0){
      driftVersusEnd-=dt;
      if(driftVersusEnd<=0)
        driftCloseRace();
    }
  }
}

function driftStepOnce(dt){
  if(driftTeam){
    driftStepVersus(dt);
    return;
  }
  const car=driftCar;
  const track=driftTrack;
  let input;
  if(driftScreen==="racing")
    input=driftReadInput();
  else if(driftScreen==="countdown")
    input={throttle:0,brake:0,steer:0,hand:0};
  else
    input=driftBotInput(car,track,22);
  driftInput=input;
  driftStepCar(car,input,dt,track);
  driftSpawnEffects(car,dt);
  if(driftScreen==="racing")
    driftRaceTick(dt);
  else if(driftScreen!=="countdown"){
    // El piloto automático nunca se queda parado contra un muro.
    driftStuckTime=car.speed<2?driftStuckTime+dt:0;
    if(driftStuckTime>2.5){
      driftStuckTime=0;
      const i=car.idx;
      car.x=track.x[i];
      car.z=track.z[i];
      car.h=Math.atan2(track.tx[i],track.tz[i]);
      car.vx=Math.sin(car.h)*10;
      car.vz=Math.cos(car.h)*10;
      car.yawRate=0;
    }
  }
}

function driftUpdate(seconds){
  driftClock+=seconds;
  driftMenuScroll+=(driftSelected-driftMenuScroll)*(1-Math.exp(-seconds*10));
  driftUpdateParticles(seconds);
  if(driftTeam)
    for(const p of driftTeam){
      p.cam.shake=Math.max(0,p.cam.shake-seconds*2.5);
      if(p.toasts!==driftToasts){
        for(const toast of p.toasts)
          toast.life-=seconds;
        while(p.toasts.length&&p.toasts[0].life<=0)
          p.toasts.shift();
      }
    }
  else
    driftCam.shake=Math.max(0,driftCam.shake-seconds*2.5);
  if(driftScreen==="paused")
    return;

  if(driftScreen==="countdown"){
    driftCountdown-=seconds;
    const shown=Math.ceil(driftCountdown-.6);
    if(shown!==driftLastCount&&shown>=1&&shown<=3){
      driftLastCount=shown;
      driftBeep(440,.14,"sine",.06);
    }
    if(driftCountdown<=.6){
      driftScreen="racing";
      driftLastCount=0;
      driftToast("¡YA!","#9bffcf",1.6,.9);
      driftBeep(880,.4,"sine",.07);
    }
  }

  driftAccumulator=Math.min(driftAccumulator+seconds,.1);
  while(driftAccumulator>=driftPhysicsStep){
    driftAccumulator-=driftPhysicsStep;
    driftStepOnce(driftPhysicsStep);
  }
}

// Posición del fantasma (mejor carrera de esta sesión) para el instante actual.
function driftGhostState(){
  if(driftTeam||!driftSave.ghost||!driftGhostPlay||!driftRace||driftScreen==="finished")
    return null;
  const frames=driftGhostPlay.frames;
  const position=driftRace.time/.05;
  const index=Math.floor(position);
  if(index<0||index>=frames.length-1)
    return null;
  const amount=position-index;
  const a=frames[index];
  const b=frames[index+1];
  const slip=Math.max(a[3],b[3]);
  return {
    x:driftLerp(a[0],b[0],amount),
    z:driftLerp(a[1],b[1],amount),
    h:a[2]+driftAngleDiff(b[2],a[2])*amount,
    sliding:slip>0,slip,
    vx:(b[0]-a[0])/.05,vz:(b[1]-a[1])/.05
  };
}

/* ---------- Cámara y proyección ---------- */

function driftUpdateCamera(seconds){
  const car=driftCar;
  const cam=driftCam;
  const speed=car.speed;
  const velocityAngle=speed>6?Math.atan2(car.vx,car.vz):car.h;
  const blend=driftClamp((speed-6)/20,0,1)*.45;
  const targetYaw=car.h+driftAngleDiff(velocityAngle,car.h)*blend;
  // follow es el giro suavizado de seguimiento; yaw puede desviarse de él junto a una pared.
  cam.follow+=driftAngleDiff(targetYaw,cam.follow)*(1-Math.exp(-seconds*5));
  cam.yaw=cam.follow;
  const far=driftCameraMode===1;
  const back=far?13.5:9.4;
  const height=far?5.8:3.8;
  const shakeAmount=cam.shake*.7+driftClamp(speed/driftMaxSpeed,0,1)*.035+(car.boost>0?.06:0);
  cam.x=car.x-Math.sin(cam.yaw)*back+(Math.random()-.5)*shakeAmount;
  cam.z=car.z-Math.cos(cam.yaw)*back+(Math.random()-.5)*shakeAmount;
  cam.y=height+(Math.random()-.5)*shakeAmount;
  cam.pitch=Math.atan2(height-1.1,back+7);
  if(driftTrack.cliffs.length)
    driftKeepCameraInside(cam,car,height);
  const targetFov=1+driftClamp(speed/driftMaxSpeed,0,1)*.18+(car.boost>0?.1:0);
  cam.fov+=(targetFov-cam.fov)*(1-Math.exp(-seconds*3));
  cam.F=Math.min(driftVW()*.95,driftVH()*1.05)/cam.fov;
  cam.cx=driftVW()*.5;
  cam.cy=driftVH()*(driftScreen==="menu"?.4:.5);
  cam.cosY=Math.cos(cam.yaw);
  cam.sinY=Math.sin(cam.yaw);
  cam.cosP=Math.cos(cam.pitch);
  cam.sinP=Math.sin(cam.pitch);
}

// Con paredes de roca la cámara nunca sale del corredor: así nunca hay que esconder una pared.
function driftKeepCameraInside(cam,car,height){
  const track=driftTrack;
  let best=Infinity;
  let index=car.idx;
  for(let k=-14;k<=6;k++){
    const j=(car.idx+k+track.n)%track.n;
    const d=(cam.x-track.x[j])**2+(cam.z-track.z[j])**2;
    if(d<best){
      best=d;
      index=j;
    }
  }
  const lateral=(cam.x-track.x[index])*track.rx[index]+(cam.z-track.z[index])*track.rz[index];
  const max=track.limit-.2;
  if(Math.abs(lateral)<=max)
    return;
  const excess=lateral-Math.sign(lateral)*max;
  cam.x-=track.rx[index]*excess;
  cam.z-=track.rz[index]*excess;
  // Gira para seguir encuadrando el coche y, si queda muy cerca, mira más hacia abajo.
  cam.yaw=Math.atan2(car.x+Math.sin(cam.follow)*3-cam.x,car.z+Math.cos(cam.follow)*3-cam.z);
  const distance=Math.hypot(cam.x-car.x,cam.z-car.z);
  if(distance<7)
    cam.pitch=Math.atan2(height-.8,Math.max(distance,1)+3);
}

function driftView(x,y,z,out){
  const cam=driftCam;
  const dx=x-cam.x;
  const dy=y-cam.y;
  const dz=z-cam.z;
  const x1=dx*cam.cosY-dz*cam.sinY;
  const z1=dx*cam.sinY+dz*cam.cosY;
  out[0]=x1;
  out[1]=dy*cam.cosP+z1*cam.sinP;
  out[2]=z1*cam.cosP-dy*cam.sinP;
  return out;
}

const driftTemp=[0,0,0];

function driftDepth(x,y,z){
  return driftView(x,y,z,driftTemp)[2];
}

// Proyecta un polígono 3D recortándolo contra el plano cercano. Devuelve {pts,depth} o null.
function driftProjectPoly(points){
  const cam=driftCam;
  const view=[];
  for(const p of points)
    view.push(driftView(p[0],p[1],p[2],[0,0,0]));
  const clipped=[];
  for(let k=0;k<view.length;k++){
    const a=view[k];
    const b=view[(k+1)%view.length];
    const aIn=a[2]>=driftNearPlane;
    const bIn=b[2]>=driftNearPlane;
    if(aIn)
      clipped.push(a);
    if(aIn!==bIn){
      const amount=(driftNearPlane-a[2])/(b[2]-a[2]);
      clipped.push([
        a[0]+(b[0]-a[0])*amount,
        a[1]+(b[1]-a[1])*amount,
        driftNearPlane
      ]);
    }
  }
  if(clipped.length<3)
    return null;
  const pts=[];
  let depth=0;
  for(const v of clipped){
    pts.push([cam.cx+v[0]/v[2]*cam.F,cam.cy-v[1]/v[2]*cam.F]);
    depth+=v[2];
  }
  return {pts,depth:depth/clipped.length};
}

function driftFillProjected(projected,style){
  const pts=projected.pts;
  ctx.beginPath();
  ctx.moveTo(pts[0][0],pts[0][1]);
  for(let k=1;k<pts.length;k++)
    ctx.lineTo(pts[k][0],pts[k][1]);
  ctx.closePath();
  ctx.fillStyle=style;
  ctx.fill();
}

function driftFogged(color,depth){
  const theme=driftTrack.theme;
  const amount=driftClamp((depth-45)/520,0,1);
  return driftRgb(driftMix(color,theme.fog,amount*amount*(3-2*amount)));
}

// Dibuja un polígono plano con niebla según la profundidad.
function driftFlat(points,color){
  const projected=driftProjectPoly(points);
  if(projected)
    driftFillProjected(projected,driftFogged(color,projected.depth));
}

/* ---------- Cielo, montañas y suelo ---------- */

const driftStars=(()=>{
  const random=driftRandomGenerator(4242);
  const stars=[];
  for(let k=0;k<90;k++)
    stars.push({az:random()*Math.PI*2,alt:.05+random()*.9,size:random()<.2?2:1,phase:random()*6});
  return stars;
})();

function driftMountainHeight(azimuth,layer){
  const a=azimuth*(layer?1.7:1);
  const value=.34+.24*Math.sin(a*4+1+layer*2)+.17*Math.sin(a*9+2.3+layer)+.09*Math.sin(a*17+.4);
  return Math.max(0,value)*(layer?.7:1);
}


// Nubes en el mundo 3D: una rejilla móvil de celdas con una nube cada una (según la densidad del tema).
const driftCloudCell=640;

function driftCellRandom(ix,iz,salt){
  let h=Math.imul(ix,374761393)+Math.imul(iz,668265263)+Math.imul(salt,1442695041)|0;
  h=Math.imul(h^(h>>>13),1274126177);
  h^=h>>>16;
  return (h>>>0)/4294967296;
}

function driftCloudAt(ix,iz,theme){
  if(driftCellRandom(ix,iz,1)>theme.cloud.density)
    return null;
  const size=.7+driftCellRandom(ix,iz,5)*.9;
  const puffs=[];
  const count=5+Math.floor(driftCellRandom(ix,iz,6)*3);
  for(let k=0;k<count;k++){
    const spread=k/(count-1)-.5;
    puffs.push({
      dx:(spread*100+(driftCellRandom(ix,iz,10+k)-.5)*22)*size,
      dy:((.5-Math.abs(spread))*20+(driftCellRandom(ix,iz,30+k)-.3)*8)*size,
      dz:(driftCellRandom(ix,iz,50+k)-.5)*46*size,
      r:(22+driftCellRandom(ix,iz,70+k)*20+(.5-Math.abs(spread))*20)*size
    });
  }
  return {
    x:(ix+.15+driftCellRandom(ix,iz,2)*.7)*driftCloudCell,
    z:(iz+.15+driftCellRandom(ix,iz,3)*.7)*driftCloudCell,
    y:90+driftCellRandom(ix,iz,4)*90,
    puffs
  };
}

function driftDrawClouds(){
  const theme=driftTrack.theme;
  const cam=driftCam;
  const wind=driftClock*4;
  const baseX=Math.floor((cam.x-wind)/driftCloudCell);
  const baseZ=Math.floor(cam.z/driftCloudCell);
  const visible=[];
  for(let dz=-3;dz<=3;dz++){
    for(let dx=-3;dx<=3;dx++){
      const ix=baseX+dx;
      const iz=baseZ+dz;
      const cloud=driftCloudAt(ix,iz,theme);
      if(!cloud)
        continue;
      const wx=cloud.x+wind;
      const view=driftView(wx,cloud.y,cloud.z,[0,0,0]);
      if(view[2]<60)
        continue;
      const sx=cam.cx+view[0]/view[2]*cam.F;
      if(Math.abs(sx-cam.cx)>driftVW()*.5+260*cam.F/view[2]+80)
        continue;
      visible.push({cloud,wx,depth:view[2]});
    }
  }
  visible.sort((a,b)=>b.depth-a.depth);
  const spec=theme.cloud;
  for(const item of visible){
    const fade=driftClamp((item.depth-500)/1500,0,.7);
    const lit=driftRgb(driftMix(spec.color,theme.skyHorizon,fade));
    const shade=driftRgb(driftMix(spec.shade,theme.skyHorizon,fade));
    const projected=[];
    for(const puff of item.cloud.puffs){
      const view=driftView(item.wx+puff.dx,item.cloud.y+puff.dy,item.cloud.z+puff.dz,[0,0,0]);
      if(view[2]<40)
        continue;
      const radius=puff.r*cam.F/view[2];
      if(radius<1.5)
        continue;
      projected.push([cam.cx+view[0]/view[2]*cam.F,cam.cy-view[1]/view[2]*cam.F,radius]);
    }
    if(!projected.length)
      continue;
    ctx.globalAlpha=spec.alpha*(1-fade*.4);
    ctx.fillStyle=shade;
    ctx.beginPath();
    for(const p of projected){
      ctx.moveTo(p[0]+p[2],p[1]+p[2]*.2);
      ctx.arc(p[0],p[1]+p[2]*.2,p[2],0,Math.PI*2);
    }
    ctx.fill();
    ctx.fillStyle=lit;
    ctx.beginPath();
    for(const p of projected){
      ctx.moveTo(p[0]+p[2]*.9,p[1]-p[2]*.1);
      ctx.arc(p[0]-p[2]*.06,p[1]-p[2]*.1,p[2]*.9,0,Math.PI*2);
    }
    ctx.fill();
  }
  ctx.globalAlpha=1;
}

// Volcán lejano en una dirección fija, con cráter encendido, coladas y humo.
function driftDrawVolcano(horizon){
  const cam=driftCam;
  const diff=driftAngleDiff(.25,cam.yaw);
  if(Math.abs(diff)>1.35)
    return;
  const x=cam.cx+Math.tan(diff)*cam.F;
  const w=cam.F*.62;
  const top=horizon-cam.F*.34;
  const glow=ctx.createRadialGradient(x,top,0,x,top,w*.55);
  glow.addColorStop(0,"rgba(255,150,40,.75)");
  glow.addColorStop(1,"rgba(255,60,10,0)");
  ctx.fillStyle=glow;
  ctx.fillRect(x-w*.55,top-w*.55,w*1.1,w*1.1);
  for(let k=0;k<6;k++){
    const phase=(driftClock*.08+k/6)%1;
    ctx.beginPath();
    ctx.arc(x+Math.sin(k*2.3)*w*.06+phase*w*.25,top-phase*w*.5,w*(.05+phase*.13),0,Math.PI*2);
    ctx.fillStyle=`rgba(40,24,26,${.7*(1-phase)})`;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x-w,horizon+2);
  ctx.lineTo(x-w*.14,top);
  ctx.lineTo(x-w*.05,top+w*.04);
  ctx.lineTo(x+w*.06,top-w*.005);
  ctx.lineTo(x+w*.15,top+w*.01);
  ctx.lineTo(x+w,horizon+2);
  ctx.closePath();
  ctx.fillStyle="rgb(44,18,20)";
  ctx.fill();
  ctx.lineCap="round";
  ctx.lineJoin="round";
  for(const [a,b,c,width] of [[-.08,-.2,-.3,.022],[.03,.08,.02,.016],[.11,.27,.42,.019]]){
    ctx.beginPath();
    ctx.moveTo(x+w*a,top+w*.03);
    ctx.lineTo(x+w*b,top+(horizon-top)*.42);
    ctx.lineTo(x+w*c,top+(horizon-top)*.8);
    ctx.strokeStyle=`rgba(255,${110+Math.round(30*Math.sin(driftClock*3+a*20))},20,.9)`;
    ctx.lineWidth=w*width;
    ctx.stroke();
  }
}

// Techo rocoso de la cueva, con puntas que giran con la cámara.
function driftDrawCeiling(horizon){
  const cam=driftCam;
  const width=driftVW();
  for(let layer=1;layer>=0;layer--){
    ctx.beginPath();
    ctx.moveTo(0,-2);
    for(let x=0;x<=width+10;x+=10){
      const a=(cam.yaw+Math.atan((x-cam.cx)/cam.F))*(layer?1.3:1);
      const tooth=Math.pow(Math.abs(Math.sin(a*13+layer*2)),6)*.09+Math.pow(Math.abs(Math.sin(a*31+1)),8)*.05;
      const drop=(layer?.27:.38)-tooth-.025*Math.sin(a*5);
      ctx.lineTo(x,horizon-cam.F*Math.max(.1,drop));
    }
    ctx.lineTo(width+10,-2);
    ctx.closePath();
    ctx.fillStyle=layer?"rgb(30,21,30)":"rgb(14,9,15)";
    ctx.fill();
  }
}

// Brasas flotando (volcán), en coordenadas de pantalla.
function driftDrawEmbers(){
  const w=driftVW();
  const h=driftVH();
  ctx.save();
  ctx.globalCompositeOperation="lighter";
  for(let k=0;k<44;k++){
    const phase=(k*.173+driftClock*(.07+(k%5)*.018))%1;
    const x=((k*.618+Math.sin(driftClock*.7+k)*.025-driftCam.yaw*.35)%1+1)%1*w;
    const y=h*(1-phase);
    ctx.fillStyle=`rgba(255,${110+(k%4)*35},30,${.8*Math.sin(phase*Math.PI)})`;
    const s=(1.5+(k%3))*driftUi();
    ctx.fillRect(x,y,s,s);
  }
  ctx.restore();
}

function driftDrawSky(){
  const cam=driftCam;
  const theme=driftTrack.theme;
  const width=driftVW();
  const height=driftVH();
  const horizon=cam.cy-cam.F*Math.tan(cam.pitch);
  const horizonClamped=driftClamp(horizon,0,height);

  if(horizonClamped>0){
    const sky=ctx.createLinearGradient(0,0,0,horizonClamped);
    sky.addColorStop(0,driftRgb(theme.skyTop));
    sky.addColorStop(1,driftRgb(theme.skyHorizon));
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,width,horizonClamped+1);
  }

  if(theme.stars){
    for(const star of driftStars){
      const diff=driftAngleDiff(star.az,cam.yaw);
      if(Math.abs(diff)>1.2)
        continue;
      const sx=cam.cx+Math.tan(diff)*cam.F;
      const sy=horizon-Math.tan(star.alt)*cam.F*.8;
      if(sy>horizon)
        continue;
      ctx.fillStyle=`rgba(255,255,255,${.45+.4*Math.sin(driftClock*2+star.phase)})`;
      ctx.fillRect(sx,sy,star.size,star.size);
    }
  }

  // Sol o luna.
  const sun=theme.sun;
  const diff=sun?driftAngleDiff(sun.az,cam.yaw):9;
  if(Math.abs(diff)<1.2){
    const sx=cam.cx+Math.tan(diff)*cam.F;
    const sy=horizon-Math.tan(sun.alt)*cam.F*.85;
    const radius=cam.F*.07;
    const glow=ctx.createRadialGradient(sx,sy,0,sx,sy,radius*4);
    glow.addColorStop(0,driftRgb(sun.color,.9));
    glow.addColorStop(.25,driftRgb(sun.color,.35));
    glow.addColorStop(1,driftRgb(sun.color,0));
    ctx.fillStyle=glow;
    ctx.fillRect(sx-radius*4,sy-radius*4,radius*8,radius*8);
    ctx.beginPath();
    ctx.arc(sx,sy,radius,0,Math.PI*2);
    ctx.fillStyle=driftRgb(sun.color);
    ctx.fill();
  }

  if(theme.cloud)
    driftDrawClouds();
  if(theme.volcano)
    driftDrawVolcano(horizon);

  // Dos capas de montañas con paralaje.
  for(let layer=1;layer>=0;layer--){
    const color=driftMix(theme.mountain,theme.fog,layer?.5:.28);
    ctx.beginPath();
    ctx.moveTo(0,horizon+2);
    for(let x=0;x<=width+12;x+=12){
      const azimuth=cam.yaw+Math.atan((x-cam.cx)/cam.F);
      let rise=driftMountainHeight(azimuth,layer);
      if(theme.mesa) // mesetas de cima plana
        rise=Math.min(.55,Math.round(rise*3.2)/4.2)+.04;
      if(theme.ceiling)
        rise=rise*.8+.25+.06*Math.abs(Math.sin(azimuth*41));
      const lift=rise*cam.F*.3;
      ctx.lineTo(x,horizon-lift);
    }
    ctx.lineTo(width+12,horizon+2);
    ctx.closePath();
    ctx.fillStyle=driftRgb(color);
    ctx.fill();
  }
  if(theme.ceiling)
    driftDrawCeiling(horizon);

  // Suelo base con degradado hacia la niebla.
  if(horizonClamped<height){
    const ground=ctx.createLinearGradient(0,horizon,0,height);
    ground.addColorStop(0,driftRgb(theme.fog));
    ground.addColorStop(.35,driftRgb(driftMix(theme.grassA,theme.fog,.35)));
    ground.addColorStop(1,driftRgb(theme.grassA));
    ctx.fillStyle=ground;
    ctx.fillRect(0,horizonClamped,width,height-horizonClamped);
  }
}

function driftDrawGround(){
  const theme=driftTrack.theme;
  const cam=driftCam;
  const size=36;
  const radius=9;
  const ix0=Math.floor(cam.x/size);
  const iz0=Math.floor(cam.z/size);
  for(let dz=-radius;dz<=radius;dz++){
    for(let dx=-radius;dx<=radius;dx++){
      const ix=ix0+dx;
      const iz=iz0+dz;
      const x0=ix*size;
      const z0=iz*size;
      if(driftDepth(x0+size*.5,0,z0+size*.5)<-size*.9)
        continue;
      const projected=driftProjectPoly([
        [x0,-.02,z0],[x0+size,-.02,z0],[x0+size,-.02,z0+size],[x0,-.02,z0+size]
      ]);
      if(projected){
        const variation=driftCellRandom(ix,iz,802);
        driftFillProjected(
          projected,
          driftFogged(driftMix(theme.grassA,theme.grassB,.12+variation*.76),projected.depth)
        );
        const dx=x0+size*.5-cam.x;
        const dzWorld=z0+size*.5-cam.z;
        if(dx*dx+dzWorld*dzWorld<95*95&&variation>.52){
          const px=x0+size*(.2+driftCellRandom(ix,iz,803)*.6);
          const pz=z0+size*(.2+driftCellRandom(ix,iz,804)*.6);
          const tuft=1.1+driftCellRandom(ix,iz,805)*1.6;
          const shade=driftMix(theme.grassA,theme.grassB,.7);
          for(let blade=0;blade<3;blade++){
            const spread=(blade-1)*.34;
            driftFlat([
              [px+spread,0,pz],[px+spread+tuft*.12,tuft*.52,pz],
              [px+spread+tuft*.2,0,pz+tuft*.16]
            ],shade);
          }
        }
        if(dx*dx+dzWorld*dzWorld<125*125&&variation>.91){
          const detail=driftCellRandom(ix,iz,806);
          const px=x0+size*(.15+driftCellRandom(ix,iz,807)*.7);
          const pz=z0+size*(.15+driftCellRandom(ix,iz,808)*.7);
          if(theme.trees==="cactus"||theme.trees==="canyon"||theme.trees==="cave"||theme.trees==="pine"){
            const rock=driftMix(theme.grassB,theme.mountain,.48+detail*.3);
            driftFlat([
              [px-1.1,0,pz-.45],[px-.45,.26+detail*.28,pz-.6],
              [px+.72,.18+detail*.22,pz-.35],[px+1.1,0,pz+.45],[px-.6,0,pz+.68]
            ],rock);
          }else if(!theme.night){
            const petal=detail>.72?[255,214,106]:detail>.42?[255,248,232]:[222,142,194];
            const y=.035;
            for(let petalIndex=0;petalIndex<4;petalIndex++){
              const angle=petalIndex*Math.PI*.5;
              const ex=px+Math.cos(angle)*.42;
              const ez=pz+Math.sin(angle)*.42;
              driftFlat([[px,y,pz],[ex-.14,y,ez],[ex+.14,y,ez],[ex,y+.025,ez+.08]],petal);
            }
            driftFlat([[px-.13,y+.025,pz-.13],[px+.13,y+.025,pz-.13],[px+.13,y+.025,pz+.13],[px-.13,y+.025,pz+.13]],[255,190,54]);
          }
        }
      }
    }
  }
}

function driftDrawDecals(){
  const cam=driftCam;
  for(const pool of driftTrack.decals){
    const dx=pool.x-cam.x;
    const dz=pool.z-cam.z;
    if(dx*dx+dz*dz>220*220||driftDepth(pool.x,0,pool.z)<-10)
      continue;
    const pulse=.5+.5*Math.sin(driftClock*2+pool.phase);
    for(const [scale,color] of [[1.18,[120,34,14]],[1,[255,92+pulse*40,12]],[.5,[255,180+pulse*50,50]]]){
      const projected=driftProjectPoly(pool.shape.map(p=>[pool.x+p[0]*scale,-.01,pool.z+p[1]*scale]));
      if(projected)
        driftFillProjected(projected,driftRgb(color));
    }
  }
}

/* ---------- Carretera ---------- */

function driftDrawRoad(){
  const track=driftTrack;
  const theme=track.theme;
  const cam=driftCam;
  const n=track.n;
  const half=track.half;
  const kerb=driftKerbWidth;
  let j=0;
  while(j<n){
    const dxw=track.x[j]-cam.x;
    const dzw=track.z[j]-cam.z;
    const distance2=dxw*dxw+dzw*dzw;
    if(distance2>400*400||driftDepth(track.x[j],0,track.z[j])<-14){
      j++;
      continue;
    }
    // Nivel de detalle: lejos se agrupan 3 muestras en un solo tramo.
    const far=distance2>110*110;
    const step=far?3:1;
    const k=(j+step)%n;
    const ax=track.x[j],az=track.z[j],bx=track.x[k],bz=track.z[k];
    const arx=track.rx[j],arz=track.rz[j],brx=track.rx[k],brz=track.rz[k];
    const quad=(from,to,y)=>[
      [ax+arx*from,y,az+arz*from],[ax+arx*to,y,az+arz*to],
      [bx+brx*to,y,bz+brz*to],[bx+brx*from,y,bz+brz*from]
    ];
    const stripe=far?Math.floor(j/3):j>>1;
    driftFlat(quad(-half-kerb-1.5,-half-kerb,.004),theme.roadA.map(channel=>channel*.78));
    driftFlat(quad(half+kerb,half+kerb+1.5,.004),theme.roadA.map(channel=>channel*.78));
    driftFlat(quad(-half,half,.01),(stripe&1)?theme.roadA:theme.roadB);
    const kerbColor=((far?Math.floor(j/3):j)&1)?theme.kerbA:theme.kerbB;
    driftFlat(quad(-half-kerb,-half,.015),kerbColor);
    driftFlat(quad(half,half+kerb,.015),kerbColor);
    const rumble=far?.36:.22;
    driftFlat(quad(-half+1.15,-half+1.15+rumble,.024),kerbColor);
    driftFlat(quad(half-1.15-rumble,half-1.15,.024),kerbColor);
    const edgeWidth=far?.42:.28;
    driftFlat(quad(-half+.55,-half+.55+edgeWidth,.028),[238,238,226]);
    driftFlat(quad(half-.55-edgeWidth,half-.55,.028),[238,238,226]);
    if(distance2<250*250&&(far?(Math.floor(j/3)&1)===0:(j&3)<2))
      driftFlat(quad(-.18,.18,.02),[236,236,236]);
    j+=step;
  }

  // Línea de salida (damero).
  const columns=10;
  const cellWidth=track.width/columns;
  const tx=track.tx[0],tz=track.tz[0],rx=track.rx[0],rz=track.rz[0];
  for(let row=0;row<2;row++){
    for(let c=0;c<columns;c++){
      const lateral0=-half+c*cellWidth;
      const lateral1=lateral0+cellWidth;
      const forward0=row*1.3;
      const forward1=forward0+1.3;
      const corner=(lateral,forward)=>[
        track.x[0]+rx*lateral+tx*forward,.025,track.z[0]+rz*lateral+tz*forward
      ];
      driftFlat(
        [corner(lateral0,forward0),corner(lateral1,forward0),corner(lateral1,forward1),corner(lateral0,forward1)],
        ((c+row)&1)?[20,20,20]:[240,240,240]
      );
    }
  }

  // Marcas de neumáticos (todas las de la carrera): solo se recorren las celdas cercanas.
  const cellX=Math.floor(cam.x/driftSkidCell);
  const cellZ=Math.floor(cam.z/driftSkidCell);
  const reach=Math.ceil(130/driftSkidCell);
  for(let dz=-reach;dz<=reach;dz++){
    for(let dx=-reach;dx<=reach;dx++){
      const cell=driftSkids.get((cellX+dx)*100003+cellZ+dz);
      if(!cell)
        continue;
      for(const mark of cell){
        const dxw=mark.x2-cam.x;
        const dzw=mark.z2-cam.z;
        if(dxw*dxw+dzw*dzw>130*130)
          continue;
        const mx=mark.x2-mark.x1;
        const mz=mark.z2-mark.z1;
        const length=Math.hypot(mx,mz)||1;
        const nx=-mz/length*.16;
        const nz=mx/length*.16;
        const projected=driftProjectPoly([
          [mark.x1+nx,.03,mark.z1+nz],[mark.x1-nx,.03,mark.z1-nz],
          [mark.x2-nx,.03,mark.z2-nz],[mark.x2+nx,.03,mark.z2+nz]
        ]);
        if(projected)
          driftFillProjected(projected,mark.ghost?`rgba(20,60,90,${mark.a})`:`rgba(8,8,10,${mark.a})`);
      }
    }
  }
}

/* ---------- Sólidos 3D: cajas, conos y caras ---------- */

function driftYawTransform(ox,oy,oz,yaw){
  const c=Math.cos(yaw);
  const s=Math.sin(yaw);
  return (lx,ly,lz)=>[ox+lx*c+lz*s,oy+ly,oz-lx*s+lz*c];
}

function driftAddBox(out,xf,cx,cy,cz,w,h,d,color,emissive){
  const hx=w/2;
  const hy=h/2;
  const hz=d/2;
  const v=[];
  for(const sx of [-1,1])
    for(const sy of [-1,1])
      for(const sz of [-1,1])
        v.push(xf(cx+sx*hx,cy+sy*hy,cz+sz*hz));
  const center=xf(cx,cy,cz);
  for(const face of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])
    out.push({pts:face.map(k=>v[k]),center,color,emissive:!!emissive});
}

function driftAddBipyramid(out,xf,cx,cy,cz,radius,up,down,sides,color){
  const ring=[];
  for(let k=0;k<sides;k++){
    const angle=k/sides*Math.PI*2;
    ring.push(xf(cx+Math.cos(angle)*radius,cy,cz+Math.sin(angle)*radius));
  }
  const top=xf(cx,cy+up,cz);
  const bottom=down>0?xf(cx,cy-down,cz):null;
  const center=xf(cx,cy+up*.1,cz);
  for(let k=0;k<sides;k++){
    const next=(k+1)%sides;
    out.push({pts:[top,ring[k],ring[next]],center,color,emissive:false});
    if(bottom)
      out.push({pts:[bottom,ring[next],ring[k]],center,color:[color[0]*.7,color[1]*.7,color[2]*.7],emissive:false});
  }
}

function driftAddEllipsoid(out,xf,cx,cy,cz,rx,ry,rz,sides,color){
  const center=xf(cx,cy,cz);
  const levels=[-.55,.12,.66];
  const rings=levels.map(level=>Array.from({length:sides},(_,k)=>{
    const angle=k/sides*Math.PI*2;
    const radius=Math.sqrt(1-level*level);
    return xf(cx+Math.cos(angle)*rx*radius,cy+level*ry,cz+Math.sin(angle)*rz*radius);
  }));
  const top=xf(cx,cy+ry,cz);
  const bottom=xf(cx,cy-ry,cz);
  const add=(pts,band,k)=>{
    const tint=band===1&&k%3===0?1.08:band===0&&k%2===0?.92:1;
    out.push({pts,center,color:color.map(channel=>channel*tint),emissive:false});
  };
  for(let k=0;k<sides;k++){
    const next=(k+1)%sides;
    add([top,rings[2][k],rings[2][next]],2,k);
    add([rings[0][k],rings[0][next],rings[1][next],rings[1][k]],0,k);
    add([rings[1][k],rings[1][next],rings[2][next],rings[2][k]],1,k);
    add([bottom,rings[0][next],rings[0][k]],-1,k);
  }
}

function driftAddQuad(out,pts,color,double){
  out.push({pts,center:null,color,emissive:false,double:!!double});
}

function driftDrawFaces(faces,alpha){
  const cam=driftCam;
  const theme=driftTrack.theme;
  const ambient=theme.night?.32:.46;
  const list=[];
  for(const face of faces){
    const p=face.pts;
    const ux=p[1][0]-p[0][0],uy=p[1][1]-p[0][1],uz=p[1][2]-p[0][2];
    const vx=p[2][0]-p[0][0],vy=p[2][1]-p[0][1],vz=p[2][2]-p[0][2];
    let nx=uy*vz-uz*vy;
    let ny=uz*vx-ux*vz;
    let nz=ux*vy-uy*vx;
    const length=Math.hypot(nx,ny,nz)||1;
    nx/=length;
    ny/=length;
    nz/=length;
    let fx=0,fy=0,fz=0;
    for(const q of p){
      fx+=q[0];
      fy+=q[1];
      fz+=q[2];
    }
    fx/=p.length;
    fy/=p.length;
    fz/=p.length;
    if(face.center){
      if(nx*(fx-face.center[0])+ny*(fy-face.center[1])+nz*(fz-face.center[2])<0){
        nx=-nx;
        ny=-ny;
        nz=-nz;
      }
    }
    const toCamera=nx*(cam.x-fx)+ny*(cam.y-fy)+nz*(cam.z-fz);
    if(!face.double&&toCamera<=0)
      continue;
    if(face.double&&toCamera<0){
      nx=-nx;
      ny=-ny;
      nz=-nz;
    }
    list.push({face,nx,ny,nz,depth:driftDepth(fx,fy,fz)});
  }
  list.sort((a,b)=>b.depth-a.depth);
  const previousAlpha=ctx.globalAlpha;
  if(alpha!==undefined)
    ctx.globalAlpha=alpha;
  for(const item of list){
    const projected=driftProjectPoly(item.face.pts);
    if(!projected)
      continue;
    const color=item.face.color;
    let shade=1;
    if(!item.face.emissive)
      shade=ambient+(1-ambient)*Math.max(0,item.nx*.42+item.ny*.8+item.nz*.34);
    const lit=[color[0]*shade,color[1]*shade,color[2]*shade];
    driftFillProjected(projected,item.face.emissive?driftRgb(lit):driftFogged(lit,projected.depth));
  }
  ctx.globalAlpha=previousAlpha;
}

/* ---------- Escenario ---------- */

const driftGlows=[];

function driftSceneryFaces(item,track){
  const out=[];
  const xf=driftYawTransform(item.x,0,item.z,item.yaw);
  const size=item.size;
  const theme=track.theme;
  const shade=(item.variant-.5)*30;
  if(item.kind==="round"){
    const trunk=item.variant>.72?[112,78,50]:[88,62,42];
    driftAddBipyramid(out,xf,0,1.65*size,0,.38*size,2.2*size,.25*size,7,trunk);
    driftAddBox(out,xf,-.78*size,2.55*size,0,1.7*size,.16*size,.2*size,trunk);
    driftAddBox(out,xf,.72*size,2.85*size,.12*size,1.5*size,.16*size,.2*size,trunk);
    const foliage=item.variant>.5?[52+shade,132+shade,62]:[42+shade,116+shade,56];
    driftAddEllipsoid(out,xf,0,3.55*size,0,1.55*size,1.6*size,1.45*size,9,foliage);
    driftAddEllipsoid(out,xf,-1.05*size,4.05*size,-.18*size,1.12*size,1.2*size,1.1*size,9,[foliage[0]+16,foliage[1]+18,foliage[2]+8]);
    driftAddEllipsoid(out,xf,1.05*size,4.0*size,.2*size,1.18*size,1.18*size,1.12*size,9,[foliage[0]+8,foliage[1]+14,foliage[2]+5]);
    driftAddEllipsoid(out,xf,.1*size,4.75*size,-.05*size,.9*size,.88*size,.88*size,8,[foliage[0]+20,foliage[1]+20,foliage[2]+12]);
  }else if(item.kind==="cave"){
    if(item.variant<.4){
      // Grupo de cristales luminosos.
      const color=item.glow?[90,236,255]:[206,110,255];
      driftAddBipyramid(out,xf,0,1.1*size,0,.6*size,2.3*size,1.1*size,5,color);
      driftAddBipyramid(out,xf,.9*size,.6*size,.2,.4*size,1.4*size,.6*size,5,color);
      driftAddBipyramid(out,xf,-.7*size,.5*size,-.3,.35*size,1.1*size,.5*size,5,color);
      driftAddBipyramid(out,xf,.1*size,.45*size,.72*size,.24*size,1.2*size,.4*size,5,[112,248,255]);
      for(const face of out)
        face.emissive=true;
      const head=xf(0,1.6*size,0);
      driftGlows.push({x:head[0],y:head[1],z:head[2],color,scale:.55});
    }else{
      driftAddBipyramid(out,xf,0,0,0,1.3*size,(3+item.variant*5)*size,0,6,[128+shade,102,98]);
      driftAddBipyramid(out,xf,1.2*size,0,.5,.7*size,2.2*size,0,5,[106+shade,84,84]);
    }
  }else if(item.kind==="stalactite"){
    driftAddBipyramid(out,xf,0,driftRoofLow+2,0,.9*size,.4,3+item.variant*3,6,[150+shade,118,128]);
  }else if(item.kind==="lava"){
    if(item.variant<.35){
      // Árbol calcinado.
      driftAddBox(out,xf,0,2*size,0,.4*size,4*size,.4*size,[44,30,28]);
      driftAddBox(out,xf,.8*size,3.1*size,0,1.5*size,.22*size,.22*size,[44,30,28]);
      driftAddBox(out,xf,-.6*size,2.3*size,0,1.1*size,.2*size,.2*size,[44,30,28]);
    }else{
      // Roca de basalto con veta encendida.
      driftAddBipyramid(out,xf,0,.6*size,0,1.6*size,(1.6+item.variant*2.4)*size,.6*size,6,[78+shade*.4,56,54]);
      if(item.variant>.55){
        driftAddBox(out,xf,0,.18,1.1*size,1.7*size,.18,.22,[255,120,20],true);
        driftAddBox(out,xf,.3*size,.21,1.13*size,.12*size,.22,.24,[255,224,132],true);
      }
    }
  }else if(item.kind==="canyon"){
    if(item.variant<.4){
      driftAddEllipsoid(out,xf,0,.95*size,0,1.45*size,.82*size,1.05*size,7,[112+shade,104,58]);
      driftAddEllipsoid(out,xf,-.85*size,1.05*size,.1*size,.85*size,.68*size,.78*size,7,[130+shade,112,62]);
      driftAddEllipsoid(out,xf,.92*size,1.12*size,-.12*size,.9*size,.72*size,.82*size,7,[94+shade,92,54]);
    }else{
      // Aguja de roca con estratos.
      driftAddBipyramid(out,xf,0,0,0,1.8*size,2.8*size,0,6,[166+shade,80,48]);
      driftAddBox(out,xf,0,2.6*size,0,1.1*size,1.8*size,1.1*size,[214+shade,128,72]);
      driftAddBox(out,xf,0,3.8*size,0,1.5*size,.7*size,1.4*size,[158+shade,74,46]);
      driftAddBox(out,xf,-.18*size,2.05*size,.61*size,1.72*size,.14*size,.08*size,[234+shade,166,96]);
    }
  }else if(item.kind==="palm"){
    driftAddBox(out,xf,0,3.2*size,0,.42*size,6.4*size,.42*size,[142,102,62]);
    for(let k=0;k<7;k++){
      const angle=k/7*Math.PI*2;
      const top=6.5*size;
      const tip=[Math.cos(angle)*3.4*size,top-1.5*size,Math.sin(angle)*3.4*size];
      const left=[Math.cos(angle-.28)*1.5*size,top-.4*size,Math.sin(angle-.28)*1.5*size];
      const right=[Math.cos(angle+.28)*1.5*size,top-.4*size,Math.sin(angle+.28)*1.5*size];
      driftAddQuad(out,[xf(0,top,0),xf(...left),xf(...tip),xf(...right)],[48+shade+(k&1)*22,142+(k&1)*20,72],true);
    }
    for(const side of [-1,1])
      driftAddBipyramid(out,xf,side*.35*size,6.1*size,.2*size,.3*size,.3*size,.3*size,5,[130,88,40]);
  }else if(item.kind==="lamp"){
    driftAddBox(out,xf,0,3.6,0,.24,7.2,.24,[44,44,56]);
    const color=item.glow?theme.kerbB:theme.kerbA;
    driftAddBox(out,xf,0,7.35,0,1.5,.28,.5,color,true);
    const head=xf(0,7.3,0);
    driftGlows.push({x:head[0],y:head[1],z:head[2],color});
  }else if(item.kind==="billboard"){
    const accent=item.variant<.5?theme.kerbA:theme.kerbB;
    const frame=[24+shade*.25,29+shade*.25,42+shade*.3];
    for(const side of [-1,1]){
      driftAddBox(out,xf,side*2.85*size,2.25*size,0,.24*size,4.5*size,.3*size,[48,52,62]);
      driftAddBox(out,xf,side*2.85*size,.25*size,0,.85*size,.5*size,.9*size,[62,62,70]);
      driftAddBox(out,xf,side*2.45*size,3.0*size,-.18*size,.12*size,2.6*size,.12*size,[84,88,102]);
    }
    driftAddBox(out,xf,0,5.1*size,0,7.3*size,2.45*size,.55*size,frame);
    driftAddBox(out,xf,0,5.1*size,-.3*size,6.95*size,2.12*size,.1*size,[17,23,36]);
    driftAddBox(out,xf,0,6.12*size,-.38*size,6.95*size,.14*size,.08*size,accent,true);
    driftAddBox(out,xf,0,4.08*size,-.38*size,6.95*size,.14*size,.08*size,accent,true);
    for(let k=0;k<4;k++)
      driftAddBox(out,xf,(-2.2+k*1.45)*size,5.1*size,-.39*size,.72*size,.72*size,.08*size,
        k%2?theme.kerbB:accent,!!theme.night);
    driftAddBox(out,xf,0,5.1*size,-.4*size,6.6*size,.05*size,.04*size,[255,255,255],true);
    const head=xf(0,6.35*size,0);
    driftGlows.push({x:head[0],y:head[1],z:head[2],color:accent,scale:.72});
  }else if(item.kind==="tower"){
    const height=18+item.variant*34;
    const width=5.2*size;
    driftAddBox(out,xf,0,height*.5,0,width,height,width,[22,25,43]);
    driftAddBox(out,xf,0,.45*size,0,width*1.24,.9*size,width*1.24,[36,38,55]);
    for(let floor=4*size;floor<height-2*size;floor+=4.2*size){
      driftAddBox(out,xf,0,floor,0,width*1.04,.12*size,width*1.04,theme.kerbA,true);
      for(const side of [-1,1])
        for(let column=-1;column<=1;column++)
          driftAddBox(out,xf,column*1.45*size,floor+1.45*size,side*(width*.5+.04*size),.62*size,.88*size,.08*size,
            (column+floor)%3===0?theme.kerbB:[255,205,126],true);
    }
    driftAddBox(out,xf,0,height+.35*size,0,width*1.16,.7*size,width*1.16,item.glow?theme.kerbB:theme.kerbA,true);
    driftAddBox(out,xf,0,height+2.2*size,0,.16*size,3.8*size,.16*size,[72,76,96]);
    driftAddBox(out,xf,0,height+4.2*size,0,1.2*size,.16*size,1.2*size,theme.kerbA,true);
  }else if(item.kind==="cactus"){
    driftAddEllipsoid(out,xf,0,2.1*size,0,.58*size,2.1*size,.58*size,7,[62+shade,132,72]);
    driftAddEllipsoid(out,xf,1.0*size,2.3*size,0,.46*size,1.12*size,.48*size,7,[62+shade,132,72]);
    driftAddEllipsoid(out,xf,.7*size,1.75*size,0,.9*size,.34*size,.42*size,7,[62+shade,132,72]);
    driftAddEllipsoid(out,xf,-.95*size,2.75*size,0,.44*size,.95*size,.45*size,7,[76+shade,142,78]);
    driftAddEllipsoid(out,xf,-.68*size,2.3*size,0,.8*size,.3*size,.4*size,7,[76+shade,142,78]);
    driftAddBipyramid(out,xf,0,4.35*size,0,.32*size,.36*size,0,6,[255,110,150]);
  }else if(item.kind==="pine"){
    driftAddBox(out,xf,0,.8*size,0,.5*size,1.6*size,.5*size,[92,64,44]);
    const pine=item.variant>.55?[36,92,76]:[42,110,82];
    driftAddBipyramid(out,xf,0,1.7*size,0,2.4*size,2.6*size,0,9,pine);
    driftAddBipyramid(out,xf,0,3.4*size,0,1.9*size,2.4*size,0,9,[236,242,250]);
    driftAddBipyramid(out,xf,0,5.0*size,0,1.3*size,2.2*size,0,9,pine);
    driftAddBipyramid(out,xf,0,6.3*size,0,.85*size,1.5*size,0,9,[236,242,250]);
  }else{
    const rockColor=theme.trees==="lava"?[74,54,52]:theme.trees==="cactus"?[176,112,72]:theme.trees==="pine"?[150,158,172]:[122,114,104];
    driftAddEllipsoid(out,xf,0,.68*size,0,1.65*size,.78*size,1.3*size,7,rockColor);
    driftAddEllipsoid(out,xf,1.05*size,.48*size,.38*size,.92*size,.5*size,.74*size,6,[rockColor[0]*.86,rockColor[1]*.86,rockColor[2]*.86]);
    driftAddBipyramid(out,xf,-.92*size,.48*size,-.26*size,.72*size,.9*size,.3*size,6,[rockColor[0]*1.12,rockColor[1]*1.1,rockColor[2]*1.06]);
  }
  return out;
}

function driftWallFaces(track,j,side){
  const k=(j+1)%track.n;
  const lateral=side*(track.limit+.45);
  const p0=[track.x[j]+track.rx[j]*lateral,track.z[j]+track.rz[j]*lateral];
  const p1=[track.x[k]+track.rx[k]*lateral,track.z[k]+track.rz[k]*lateral];
  const theme=track.theme;
  const color=((j>>1)&1)?theme.wallA:theme.wallB;
  const emissive=!!theme.night;
  const out=[];
  const height=1.15;
  const outer=[track.rx[j]*side*1.2,track.rz[j]*side*1.2];
  const mid=[(p0[0]+p1[0])/2+outer[0],.5,(p0[1]+p1[1])/2+outer[1]];
  out.push({
    pts:[[p0[0],0,p0[1]],[p1[0],0,p1[1]],[p1[0],height,p1[1]],[p0[0],height,p0[1]]],
    center:mid,color,emissive
  });
  out.push({
    pts:[
      [p0[0],height,p0[1]],[p1[0],height,p1[1]],
      [p1[0]+outer[0]*.4,height,p1[1]+outer[1]*.4],[p0[0]+outer[0]*.4,height,p0[1]+outer[1]*.4]
    ],
    center:[mid[0],-1,mid[2]],color:[color[0]*.85,color[1]*.85,color[2]*.85],emissive
  });
  if(j%6===0){
    const post=driftYawTransform(p0[0]+outer[0]*.2,0,p0[1]+outer[1]*.2,Math.atan2(track.tx[j],track.tz[j]));
    driftAddBox(out,post,0,height+.28,0,.22,.56,.22,[52,54,66]);
    driftAddBox(out,post,0,height+.62,0,.34,.14,.34,theme.wallA,true);
  }
  if(j%4===0){
    const reflector=driftYawTransform((p0[0]+p1[0])*.5+outer[0]*.08,0,(p0[1]+p1[1])*.5+outer[1]*.08,Math.atan2(track.tx[j],track.tz[j]));
    driftAddBox(out,reflector,-side*.1,.78,0,.13,.24,1.2,j%8===0?theme.kerbA:theme.kerbB,!!theme.night);
  }
  return out;
}

function driftCliffFaces(track,segment){
  const cliff=track.theme.cliff;
  const {a,b,tone}=segment;
  const cave=!!track.theme.ceiling;
  const lean=cave?driftCaveLean:2.4; // la cueva se cierra hacia dentro; el cañón se abre hacia fuera
  const point=(n,level,push)=>[n.x+n.ox*push,n.h*level,n.z+n.oz*push];
  const tint=.9+tone*.2;
  const paint=c=>[c[0]*tint,c[1]*tint,c[2]*tint];
  const out=[];
  const bands=[[0,.34,0,lean*.1,cliff.colorB],[.34,.68,lean*.1,lean*.75,cliff.colorA],[.68,1,lean*.75,lean,cliff.colorB]];
  for(const [low,high,p0,p1,color] of bands){
    const q0=point(a,low,p0);
    const q1=point(b,low,p0);
    const q2=point(b,high,p1);
    const q3=point(a,high,p1);
    const center=[segment.x+a.ox*12,a.h*(low+high)*.5,segment.z+a.oz*12];
    out.push({pts:[q0,q1,q2],center,color:paint(color.map(channel=>channel*(.88+tone*.14))),emissive:false});
    out.push({pts:[q0,q2,q3],center,color:paint(color.map(channel=>channel*(1.04-tone*.13))),emissive:false});
  }
  if(!cave)
    out.push({
      pts:[point(a,1,lean),point(b,1,lean),point(b,1,lean+7),point(a,1,lean+7)],
      center:[segment.x,0,segment.z],color:paint([222,142,84]),emissive:false
    });
  return out;
}

function driftArchFaces(track){
  const out=[];
  const yaw=Math.atan2(track.tx[0],track.tz[0]);
  const xf=driftYawTransform(track.x[0],0,track.z[0],yaw);
  const span=track.width+4;
  const edge=span*.5;
  driftAddBox(out,xf,-edge,4.2,0,.9,8.4,.9,[40,40,52]);
  driftAddBox(out,xf,edge,4.2,0,.9,8.4,.9,[40,40,52]);
  driftAddBox(out,xf,0,5.08,0,9.2,2.45,1.5,[20,24,36]);
  driftAddBox(out,xf,0,6.2,-.12,8.9,.15,1.45,track.theme.kerbA,true);
  driftAddBox(out,xf,0,3.96,-.12,8.9,.15,1.45,track.theme.kerbA,true);
  for(const side of [-1,1])
    driftAddBox(out,xf,side*4.48,5.08,-.12,.15,2.2,1.45,track.theme.kerbB,!!track.theme.night);
  const cell=span/12;
  for(let k=0;k<12;k++)
    for(let row=0;row<2;row++)
      driftAddBox(out,xf,-edge+cell*(k+.5),8+row*.85,0,cell,.85,1.3,((k+row)&1)?[20,20,20]:[240,240,240]);
  driftAddBox(out,xf,0,9.1,0,span+.9,.35,1.5,track.theme.kerbA,true);
  for(const side of [-1,1]){
    driftAddBox(out,xf,side*edge,9.7,0,.5,.8,.5,track.theme.kerbA,true);
    driftAddBox(out,xf,side*edge,.4,0,1.7,.8,1.7,[70,72,86]);
  }
  return out;
}

function driftGrandstandFaces(track,side){
  const out=[];
  const yaw=Math.atan2(track.tx[2],track.tz[2]);
  const offset=track.limit+16;
  const xf=driftYawTransform(
    track.x[2]+track.rx[2]*offset*side,0,track.z[2]+track.rz[2]*offset*side,yaw
  );
  driftAddBox(out,xf,0,2.5,0,9,5,34,[118,128,150]);
  driftAddBox(out,xf,0,5.1,0,9,.5,34,[170,176,196]);
  driftAddBox(out,xf,0,7.4,0,12,.5,36,track.theme.kerbA);
  for(const z of [-16,16])
    driftAddBox(out,xf,0,3.7,z,.4,7.4,.4,[60,60,70]);
  const shirts=[[255,82,82],[255,214,64],[70,190,255],[120,230,130],[240,240,245],[200,110,255]];
  for(let k=0;k<26;k++){
    const z=-15.6+k*1.25;
    driftAddBox(out,xf,-side*3.6,5.75+(k%3)*.12,z,.55,.75,.55,shirts[(k*5+(side>0?2:0))%shirts.length]);
    driftAddBox(out,xf,-side*3.6,6.35+(k%3)*.12,z,.36,.36,.36,[236,190,150]);
  }
  return out;
}

/* ---------- Coche ---------- */

// Sistema de coordenadas del coche (con cabeceo y balanceo).
function driftCarTransform(car){
  const cp=Math.cos(car.pitch),sp=Math.sin(car.pitch);
  const cr=Math.cos(car.roll),sr=Math.sin(car.roll);
  const fx=Math.sin(car.h),fz=Math.cos(car.h);
  const rx=Math.cos(car.h),rz=-Math.sin(car.h);
  return (lx,ly,lz)=>{
    const y1=ly*cp-lz*sp;
    const z1=ly*sp+lz*cp;
    const x2=lx*cr-y1*sr;
    const y2=lx*sr+y1*cr;
    return [car.x+rx*x2+fx*z1,y2,car.z+rz*x2+fz*z1];
  };
}

// Rueda redonda y cerrada: banda y flancos fijos; los radios alternan al girar (lisos a alta velocidad,
// para que no parpadeen ni parezca que giran al revés).
function driftAddWheel(out,xf,wx,wz,side,spin,fast,rimColor){
  const sides=12;
  const radius=.36;
  const half=.16;
  const inner=wx-side*half;
  const outer=wx+side*half;
  const ring=(x,r,k)=>{
    const a=k/sides*Math.PI*2;
    return xf(x,radius+Math.sin(a)*r,wz+Math.cos(a)*r);
  };
  const center=xf(wx,radius,wz);
  const hub=xf(outer,radius,wz);
  const back=xf(inner,radius,wz);
  const turn=((Math.floor(spin/(Math.PI*2/sides))%2)+2)%2;
  const dim=[rimColor[0]*.55,rimColor[1]*.55,rimColor[2]*.55];
  const soft=[rimColor[0]*.8,rimColor[1]*.8,rimColor[2]*.8];
  for(let k=0;k<sides;k++){
    out.push({pts:[ring(inner,radius,k),ring(inner,radius,k+1),ring(outer,radius,k+1),ring(outer,radius,k)],center,color:[24,24,28],emissive:false});
    out.push({pts:[ring(outer,radius,k),ring(outer,radius,k+1),ring(outer,.22,k+1),ring(outer,.22,k)],center,color:[36,36,42],emissive:false});
    out.push({pts:[hub,ring(outer,.22,k),ring(outer,.22,k+1)],center,color:fast?soft:(k+turn)%2?rimColor:dim,emissive:false});
    out.push({pts:[back,ring(inner,radius,k),ring(inner,radius,k+1)],center,color:[18,18,22],emissive:false});
  }
}

const driftBodyHalf=.87; // media anchura máxima de la carrocería

// Devuelve las piezas por capas: ruedas del lado lejano, carrocería, ruedas cercanas y luces.
function driftCarParts(car,color,ghost){
  const base=driftCarTransform(car);
  const modelIndex=driftClamp(car.model||0,0,driftCarModels.length-1);
  const model=driftCarModels[modelIndex];
  const pick=normal=>ghost?color:normal;
  const paint=color;
  const dark=[color[0]*.62,color[1]*.62,color[2]*.62];
  const secondary=ghost?color:(car.secondaryColor||driftSecondaryCarColor(car.drive&&car.drive.key));
  const stripe=pick(secondary);
  const glass=pick([52,82,128]);
  const black=pick([28,28,34]);
  const frontDrive=car.drive&&car.drive.key==="fwd";
  const body=[];
  const middle=base(0,.65,0);
  const narrow=model.width/.96;
  const face=(pts,tone,center)=>body.push({pts:pts.map(p=>base(p[0]*narrow,p[1],p[2])),center:center||middle,color:tone,emissive:false});
  // Cara superior en tres franjas, para la raya de carreras sin solapar polígonos.
  const top=(z0,y0,w0,z1,y1,w1,tone,center)=>{
    const cuts=[-1,-.2,.2,1];
    for(let k=0;k<3;k++)
      face([[cuts[k]*w0,y0,z0],[cuts[k+1]*w0,y0,z0],[cuts[k+1]*w1,y1,z1],[cuts[k]*w1,y1,z1]],k===1?stripe:tone,center);
  };

  driftAddBox(body,base,0,.34,0,1.6,.2,3.9,black);
  // Perfil lateral de la carrocería, de atrás adelante: [z, altura, media anchura].
  const profile=modelIndex===1
    ?[[-2.15,.91,.9],[-1.42,1.02,.96],[-.3,1.08,.98],[.82,1.04,.97],[1.58,.95,.94],[2.15,.82,.88]]
    :modelIndex===2
      ?[[-2.15,.76,.82],[-1.42,.84,.96],[-.25,.9,1],[.9,.86,1.02],[1.72,.76,.92],[2.15,.67,.78]]
      :[[-2.15,.88,.9],[-1.25,.98,.96],[0,.98,.94],[.8,.96,.96],[1.55,.87,.95],[2.15,.74,.84]];
  const low=modelIndex===1 ? .46 : modelIndex===2 ? .35 : .42;
  for(let k=0;k<profile.length-1;k++){
    const [z0,y0,w0]=profile[k];
    const [z1,y1,w1]=profile[k+1];
    for(const side of [-1,1])
      face([[side*w0,low,z0],[side*w1,low,z1],[side*w1,y1,z1],[side*w0,y0,z0]],paint);
    top(z0,y0,w0,z1,y1,w1,paint);
  }
  const tail=profile[0];
  const nose=profile[profile.length-1];
  for(const [z,y,w] of [tail,nose])
    face([[-w,low,z],[w,low,z],[w,y,z],[-w,y,z]],dark);

  // Cabina acristalada.
  const rear=modelIndex===1 ? -1.52 : frontDrive ? -1.85 : modelIndex===2 ? -1.05 : -1.2;
  const roofRear=modelIndex===1 ? -1.3 : frontDrive ? -1.6 : modelIndex===2 ? -.88 : -.8;
  const roofFront=modelIndex===1 ? .18 : modelIndex===2 ? .28 : .05;
  const front=modelIndex===1 ? .9 : modelIndex===2 ? 1.02 : .8;
  const cabin=base(0,1.2,(rear+front)/2);
  const w0=modelIndex===1 ? .84 : modelIndex===2 ? .78 : .82;
  const w1=modelIndex===1 ? .7 : modelIndex===2 ? .63 : .66;
  const y0=modelIndex===1 ? 1.04 : modelIndex===2 ? .88 : .97;
  const y1=modelIndex===1 ? 1.58 : modelIndex===2 ? 1.27 : 1.46;
  for(const side of [-1,1])
    face([[side*w0,y0,rear],[side*w0,y0,front],[side*w1,y1,roofFront],[side*w1,y1,roofRear]],glass,cabin);
  face([[-w0,y0,front],[w0,y0,front],[w1,y1,roofFront],[-w1,y1,roofFront]],pick([120,170,220]),cabin);
  face([[-w0,y0,rear],[w0,y0,rear],[w1,y1,roofRear],[-w1,y1,roofRear]],glass,cabin);
  top(roofRear,y1,w1,roofFront,y1,w1,paint,cabin);

  for(const side of [-1,1]){
    driftAddBox(body,base,side*.98,1.05,.68,.22,.16,.2,dark);            // retrovisores
    driftAddBox(body,base,side*.45,.46,-2.2,.18,.14,.16,pick([150,152,164])); // escapes
  }
  if(modelIndex===1){
    // Rally: altura de suspensión, pasos de rueda marcados, toma de aire y focos auxiliares.
    for(const side of [-1,1]){
      driftAddBox(body,base,side*.96,.67,-1.34,.16,.34,.92,black);
      driftAddBox(body,base,side*.99,.69,1.32,.16,.32,.88,black);
      driftAddBox(body,base,side*.5,1.61,-.3,.1,.1,1.7,black);
    }
    driftAddBox(body,base,0,1.68,-.24,.62,.22,.74,dark);
    driftAddBox(body,base,0,.38,2.24,2.05,.14,.36,secondary);
    for(let lampIndex=-1;lampIndex<=1;lampIndex++)
      driftAddBox(body,base,lampIndex*.36,1.06,2.05,.22,.16,.08,pick([255,246,210]),true);
  }else if(modelIndex===2){
    // Hiperdeportivo: tomas laterales, splitter bajo y difusor trasero.
    for(const side of [-1,1]){
      driftAddBox(body,base,side*.88,.72,-.35,.16,.38,.76,black);
      driftAddBox(body,base,side*.96,.52,.25,.12,.16,1.22,secondary);
    }
    driftAddBox(body,base,0,.4,2.27,2.05,.08,.42,black);
    driftAddBox(body,base,0,.38,-2.22,1.7,.12,.4,black);
    driftAddBox(body,base,0,1.22,-1.28,1.42,.12,.08,secondary);
  }
  if(frontDrive){
    driftAddBox(body,base,0,1.45,-1.78,1.4,.08,.36,black);
    driftAddBox(body,base,0,.4,2.18,1.66,.12,.3,black);
  }else{
    for(const side of [-1,1]){
      driftAddBox(body,base,side*.6,1.08,-1.92,.1,.36,.14,black);
      driftAddBox(body,base,side*.92,1.28,-1.96,.08,.3,.56,dark);
    }
    driftAddBox(body,base,0,1.3,-1.96,1.9,.09,.5,black);
    driftAddBox(body,base,0,.4,2.14,1.65,.1,.24,black);
  }
  // Zócalos pintados y alerón trasero para dar más volumen al perfil.
  for(const side of [-1,1]){
    driftAddBox(body,base,side*.95,.57,0,.1,.1,2.85,secondary);
    driftAddBox(body,base,side*.58,.91,-1.96,.1,.34,.12,black);
  }
  driftAddBox(body,base,0,1.1,-2.02,2.05,.12,.3,secondary);
  driftAddBox(body,base,0,.4,2.2,1.82,.12,.18,[220,222,230]);

  // Ruedas: quedan por completo fuera del plano del costado, así que solo van por delante de la carrocería
  // cuando la cámara está más allá de ese costado; si no, se pintan antes.
  const across=(driftCam.x-car.x)*Math.cos(car.h)-(driftCam.z-car.z)*Math.sin(car.h);
  const far=[];
  const near=[];
  const wheelSteer=(car.steer||0)*.3;
  const cs=Math.cos(wheelSteer),ss=Math.sin(wheelSteer);
  const fast=Math.abs(car.vF||0)>7;
  for(const s of [-1,1])
    for(const axle of [1,-1]){
      const wx=s*(model.width+.17);
      const wz=axle*1.38;
      const xf=axle>0
        ? (lx,ly,lz)=>base(wx+(lx-wx)*cs+(lz-wz)*ss,ly,wz-(lx-wx)*ss+(lz-wz)*cs)
        : base;
      driftAddWheel(across*s>driftBodyHalf?near:far,xf,wx,wz,s,car.wheel||0,fast,pick([204,206,216]));
    }

  // Faros y pilotos: caras planas justo por delante (y por detrás) de la carrocería, dibujadas al final.
  const lights=[];
  if(!ghost){
    const lamp=(x,y,z,w,h,tone)=>lights.push({
      pts:[base(x-w,y-h,z),base(x+w,y-h,z),base(x+w,y+h,z),base(x-w,y+h,z)],
      center:base(x,y,z-Math.sign(z)),color:tone,emissive:true
    });
    for(const s of [-1,1]){
      lamp(s*.55,.63,2.19,.2,.08,[255,252,222]);
      lamp(s*.58,.7,-2.19,.24,.07,car.braking?[255,70,60]:[170,22,22]);
    }
  }
  return {far,body,near,lights};
}

function driftDrawCar(car,color,ghost,alpha){
  const parts=driftCarParts(car,color,ghost);
  for(const layer of [parts.far,parts.body,parts.near,parts.lights])
    driftDrawFaces(layer,alpha);
}

// Haces de los faros sobre el asfalto: nacen en el morro, hacia delante. Se pintan antes que los coches
// y los objetos para que nunca tapen la carrocería.
function driftDrawHeadlights(car){
  const cam=driftCam;
  const dx=car.x-cam.x;
  const dz=car.z-cam.z;
  if(dx*dx+dz*dz>130*130)
    return;
  const fx=Math.sin(car.h),fz=Math.cos(car.h),rx=Math.cos(car.h),rz=-Math.sin(car.h);
  const at=(side,forward)=>[car.x+fx*forward+rx*side,.05,car.z+fz*forward+rz*side];
  ctx.save();
  ctx.globalCompositeOperation="lighter";
  const screen=(side,forward)=>{
    const v=driftView(...at(side,forward),[0,0,0]);
    return v[2]<driftNearPlane?null:[cam.cx+v[0]/v[2]*cam.F,cam.cy-v[1]/v[2]*cam.F];
  };
  const start=screen(0,2.35);
  const end=screen(0,22);
  if(start&&end&&Math.hypot(end[0]-start[0],end[1]-start[1])>2){
    const fade=ctx.createLinearGradient(start[0],start[1],end[0],end[1]);
    fade.addColorStop(0,"rgba(255,240,185,.17)");
    fade.addColorStop(.55,"rgba(255,240,185,.08)");
    fade.addColorStop(1,"rgba(255,240,185,0)");
    for(const lamp of [-.55,.55])
      for(const spread of [2.3,1.2]){
        const beam=driftProjectPoly([
          at(lamp-.16,2.35),at(lamp+.16,2.35),at(lamp*1.8+spread,22),at(lamp*1.8-spread,22)
        ]);
        if(beam)
          driftFillProjected(beam,fade);
      }
  }
  for(const lamp of [-.55,.55]){
    const view=driftView(...at(lamp,2.6),[0,0,0]);
    if(view[2]<1)
      continue;
    const sx=cam.cx+view[0]/view[2]*cam.F;
    const sy=cam.cy-view[1]/view[2]*cam.F;
    const radius=Math.min(driftVH()*.09,1.1*cam.F/view[2]);
    const gradient=ctx.createRadialGradient(sx,sy,0,sx,sy,radius);
    gradient.addColorStop(0,"rgba(255,250,215,.75)");
    gradient.addColorStop(1,"rgba(255,240,180,0)");
    ctx.fillStyle=gradient;
    ctx.fillRect(sx-radius,sy-radius,radius*2,radius*2);
  }
  ctx.restore();
}

function driftDrawCarShadow(x,z,yaw,alpha){
  const points=[];
  const fx=Math.sin(yaw),fz=Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
  for(let k=0;k<12;k++){
    const angle=k/12*Math.PI*2;
    const a=Math.cos(angle)*1.25;
    const b=Math.sin(angle)*2.5;
    points.push([x+rx*a+fx*b,.035,z+rz*a+fz*b]);
  }
  const projected=driftProjectPoly(points);
  if(projected)
    driftFillProjected(projected,`rgba(0,0,0,${alpha})`);
}

/* ---------- Partículas ---------- */

function driftDrawParticle(p){
  const cam=driftCam;
  const view=driftView(p.x,p.y,p.z,[0,0,0]);
  if(view[2]<driftNearPlane)
    return;
  const sx=cam.cx+view[0]/view[2]*cam.F;
  const sy=cam.cy-view[1]/view[2]*cam.F;
  const life=p.life/p.max;
  if(p.kind==="smoke"){
    const radius=Math.min(driftVH()*.085,p.size*cam.F/view[2]*(1+(1-life)*1.6));
    const night=driftTrack.theme.night;
    ctx.beginPath();
    ctx.arc(sx,sy,Math.max(.5,radius),0,Math.PI*2);
    ctx.fillStyle=p.ghost?`rgba(150,215,255,${life*.2})`
      :night?`rgba(170,160,210,${life*.2})`:`rgba(235,235,238,${life*.19})`;
    ctx.fill();
  }else{
    ctx.beginPath();
    ctx.arc(sx,sy,Math.max(.6,p.size*cam.F/view[2]),0,Math.PI*2);
    ctx.fillStyle=p.color?driftRgb(p.color,life):`rgba(255,${150+Math.round(life*90)},60,${life})`;
    ctx.fill();
  }
}

function driftDrawGlow(glow){
  const cam=driftCam;
  const view=driftView(glow.x,glow.y,glow.z,[0,0,0]);
  if(view[2]<driftNearPlane)
    return;
  const sx=cam.cx+view[0]/view[2]*cam.F;
  const sy=cam.cy-view[1]/view[2]*cam.F;
  const radius=Math.min(driftVH()*.16,Math.max(3,5*cam.F/view[2]*3*(glow.scale||1)));
  const gradient=ctx.createRadialGradient(sx,sy,0,sx,sy,radius);
  gradient.addColorStop(0,driftRgb(glow.color,.7));
  gradient.addColorStop(1,driftRgb(glow.color,0));
  const mode=ctx.globalCompositeOperation;
  ctx.globalCompositeOperation="lighter";
  ctx.fillStyle=gradient;
  ctx.fillRect(sx-radius,sy-radius,radius*2,radius*2);
  ctx.globalCompositeOperation=mode;
}

function driftDrawBillboardTitle(item,track){
  const cam=driftCam;
  const frontX=-Math.sin(item.yaw);
  const frontZ=-Math.cos(item.yaw);
  if((cam.x-item.x)*frontX+(cam.z-item.z)*frontZ<=0)
    return;
  const size=item.size;
  const xf=driftYawTransform(item.x,0,item.z,item.yaw);
  const center=driftView(...xf(0,5.08*size,-.44*size),[0,0,0]);
  const left=driftView(...xf(-3.05*size,5.08*size,-.44*size),[0,0,0]);
  const right=driftView(...xf(3.05*size,5.08*size,-.44*size),[0,0,0]);
  const top=driftView(...xf(0,6.02*size,-.44*size),[0,0,0]);
  const bottom=driftView(...xf(0,4.16*size,-.44*size),[0,0,0]);
  if(center[2]<driftNearPlane)
    return;
  const screen=(point)=>[cam.cx+point[0]/point[2]*cam.F,cam.cy-point[1]/point[2]*cam.F];
  const c=screen(center);
  const l=screen(left);
  const r=screen(right);
  const t=screen(top);
  const b=screen(bottom);
  const width=Math.hypot(r[0]-l[0],r[1]-l[1])*.78;
  const height=Math.hypot(b[0]-t[0],b[1]-t[1]);
  if(width<12||height<7)
    return;
  const angle=Math.atan2(r[1]-l[1],r[0]-l[0]);
  const titleSize=Math.max(7,Math.min(38,height*.42));
  ctx.save();
  ctx.translate(c[0],c[1]);
  ctx.rotate(angle);
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.shadowColor="rgba(0,0,0,.8)";
  ctx.shadowBlur=Math.max(2,titleSize*.12);
  ctx.fillStyle="#fff8ed";
  ctx.font=`900 ${titleSize}px system-ui,sans-serif`;
  const title=(track.name||"DRIFT GP").toUpperCase();
  const textWidth=ctx.measureText(title).width||1;
  ctx.scale(Math.min(1,width/textWidth),1);
  ctx.fillText(title,0,-titleSize*.08);
  ctx.shadowBlur=0;
  ctx.fillStyle=item.glow?driftRgb(track.theme.kerbB):"rgba(255,255,255,.72)";
  ctx.font=`800 ${Math.max(5,titleSize*.3)}px system-ui,sans-serif`;
  ctx.fillText("DRIFT GP | RACE SERIES",0,titleSize*.54);
  ctx.restore();
}

/* ---------- Escena completa ---------- */

function driftRenderWorld(){
  const track=driftTrack;
  const cam=driftCam;
  driftDrawSky();
  driftDrawGround();
  driftDrawDecals();
  driftDrawRoad();
  if(track.theme.night)
    for(const racer of driftTeam?driftTeam.map(p=>p.car):[driftCar])
      driftDrawHeadlights(racer);

  driftGlows.length=0;
  const objects=[];
  const near=(x,z,limit)=>{
    const dx=x-cam.x;
    const dz=z-cam.z;
    return dx*dx+dz*dz<limit*limit;
  };

  for(const item of track.scenery){
    if(!near(item.x,item.z,item.kind==="tower"?420:item.kind==="billboard"?300:210))
      continue;
    const depth=driftDepth(item.x,2,item.z);
    if(depth<-6)
      continue;
    objects.push({depth,draw:()=>{
      const first=driftGlows.length;
      driftDrawFaces(driftSceneryFaces(item,track));
      if(item.kind==="billboard")
        driftDrawBillboardTitle(item,track);
      if(track.theme.ceiling)
        for(const glow of driftGlows.splice(first))
          driftDrawGlow(glow);
    }});
  }
  const wallLimit=track.theme.night?140:170;
  for(let j=0;j<track.n;j++){
    if(!near(track.x[j],track.z[j],wallLimit))
      continue;
    const depth=driftDepth(track.x[j],.5,track.z[j]);
    if(depth<-8)
      continue;
    for(const side of [-1,1]){
      const wx=track.x[j]+track.rx[j]*side*track.limit;
      const wz=track.z[j]+track.rz[j]*side*track.limit;
      let order=driftDepth(wx,.5,wz);
      const inside=((cam.x-track.x[j])*track.rx[j]+(cam.z-track.z[j])*track.rz[j])*side<track.limit;
      if(inside)
        for(const racer of driftTeam?driftTeam.map(p=>p.car):[driftCar])
          if((racer.x-wx)**2+(racer.z-wz)**2<64)
            order=Math.max(order,driftDepth(racer.x,.5,racer.z)+.1);
      objects.push({depth:order,draw:()=>driftDrawFaces(driftWallFaces(track,j,side))});
    }
  }
  for(const segment of track.cliffs){
    if(!near(segment.x,segment.z,230))
      continue;
    const depth=driftDepth(segment.x,2,segment.z);
    if(depth<-25)
      continue;
    objects.push({depth:depth+6,draw:()=>driftDrawFaces(driftCliffFaces(track,segment))});
  }
  for(const segment of track.roof){
    if(!near(segment.x,segment.z,230))
      continue;
    const depth=driftDepth(segment.x,12,segment.z);
    if(depth<-25)
      continue;
    objects.push({depth:depth+8,draw:()=>driftDrawFaces(driftRoofFaces(segment))});
  }
  if(near(track.x[0],track.z[0],320)){
    objects.push({depth:driftDepth(track.x[0],4,track.z[0]),draw:()=>{
      driftDrawFaces(driftArchFaces(track));
      driftDrawBillboardTitle({x:track.x[0],z:track.z[0],yaw:Math.atan2(track.tx[0],track.tz[0]),size:1,glow:1},track);
    }});
    for(const side of track.cliffs.length?[]:[-1,1])
      objects.push({
        depth:driftDepth(track.x[2]+track.rx[2]*side*(track.limit+16),3,track.z[2]+track.rz[2]*side*(track.limit+16)),
        draw:()=>driftDrawFaces(driftGrandstandFaces(track,side))
      });
  }

  for(const particle of driftParticles){
    const depth=driftDepth(particle.x,particle.y,particle.z);
    if(depth>driftNearPlane)
      objects.push({depth,draw:()=>driftDrawParticle(particle)});
  }

  const ghost=driftGhostState();
  if(ghost){
    const ghostCar={x:ghost.x,z:ghost.z,h:ghost.h,pitch:0,roll:0,steer:0,wheel:0,braking:false};
    objects.push({
      depth:driftDepth(ghost.x,.5,ghost.z),
      draw:()=>driftDrawCar(ghostCar,[120,220,255],true,.4)
    });
  }

  const car=driftCar;
  for(const racer of driftTeam?driftTeam.map(p=>p.car):[car]){
    const body=racer.color||driftCarColor(racer.drive.key);
    objects.push({
      depth:driftDepth(racer.x,.5,racer.z),
      draw:()=>{
        driftDrawCarShadow(racer.x,racer.z,racer.h,.38);
        driftDrawCar(racer,body,false);
      }
    });
  }

  objects.sort((a,b)=>b.depth-a.depth);
  for(const object of objects)
    object.draw();

  // Luces aditivas: farolas y haces de los faros de noche.
  ctx.save();
  ctx.globalCompositeOperation="lighter";
  for(const glow of driftGlows)
    driftDrawGlow(glow);
  ctx.restore();
  if(track.theme.embers)
    driftDrawEmbers();
  if(driftTeam&&driftScreen!=="menu")
    driftDrawNameTags();
}

/* ---------- Interfaz ---------- */

const driftMedalColors=[null,[205,127,50],[206,212,224],[255,206,64]];
const driftMedalNames=["Sin medalla","Bronce","Plata","Oro"];

function driftText(text,x,y,font,color,align,shadow){
  ctx.font=font;
  ctx.fillStyle=color;
  ctx.textAlign=align||"left";
  ctx.textBaseline="middle";
  if(shadow){
    ctx.shadowColor="rgba(0,0,0,.65)";
    ctx.shadowBlur=5;
  }
  ctx.fillText(text,x,y);
  ctx.shadowBlur=0;
}

function driftPanel(x,y,w,h,fill,stroke){
  ctx.beginPath();
  const radius=Math.max(0,Math.min(9*driftUi(),w*.5,h*.5));
  if(ctx.roundRect)
    ctx.roundRect(x,y,w,h,radius);
  else
    ctx.rect(x,y,w,h);
  ctx.fillStyle=fill;
  ctx.fill();
  if(stroke){
    ctx.strokeStyle=stroke;
    ctx.lineWidth=2;
    ctx.stroke();
  }
}

function driftButtonLayout(count){
  const ui=driftUi();
  const width=Math.min(320*ui,driftVW()-40);
  const height=46*ui;
  const gap=12*ui;
  const top=driftVH()*.56;
  const rects=[];
  for(let k=0;k<count;k++)
    rects.push({x:driftVW()*.5-width*.5,y:top+k*(height+gap),w:width,h:height});
  return rects;
}

function driftDrawButton(rect,label,primary){
  driftPanel(
    rect.x,rect.y,rect.w,rect.h,
    primary?"rgba(120,255,190,.22)":"rgba(255,255,255,.1)",
    primary?"rgba(150,255,205,.95)":"rgba(255,255,255,.4)"
  );
  driftText(label,rect.x+rect.w*.5,rect.y+rect.h*.5,driftFont(800,15),primary?"#d8ffe9":"#fff","center");
}

function driftPauseActions(){
  return ["resume","restart","menu"];
}

function driftFinishedActions(){
  if(driftScreen==="champion")
    return ["again","menu"];
  if(driftChamp)
    return [driftChamp.round+1<driftChamp.rounds.length?"nextRound":"final","menu"];
  const next=driftRace.index+1;
  const open=driftSave.mode!=="time"||next<driftSave.unlocked;
  const actions=[];
  if(next<driftCircuits.length&&open)
    actions.push("next");
  actions.push("retry","menu");
  return actions;
}

const driftActionLabels={
  resume:"Continuar",restart:"Reiniciar carrera",menu:"Menú principal",
  next:"Siguiente circuito",retry:"Repetir circuito",
  nextRound:"Siguiente carrera",final:"Resultados finales",again:"Repetir campeonato"
};

function driftMinimap(x,y,size){
  const track=driftTrack;
  const pad=9;
  const spanX=track.maxX-track.minX||1;
  const spanZ=track.maxZ-track.minZ||1;
  const scale=(size-pad*2)/Math.max(spanX,spanZ);
  const offsetX=x+size*.5-(track.minX+spanX*.5)*scale;
  const offsetZ=y+size*.5+(track.minZ+spanZ*.5)*scale;
  // Norte arriba: z crece hacia arriba en pantalla.
  const map=(wx,wz)=>[offsetX+wx*scale,offsetZ-wz*scale];
  driftPanel(x,y,size,size,"rgba(0,0,0,.4)","rgba(255,255,255,.25)");
  ctx.beginPath();
  for(let j=0;j<=track.n;j+=2){
    const p=map(track.x[j%track.n],track.z[j%track.n]);
    if(j===0)
      ctx.moveTo(p[0],p[1]);
    else
      ctx.lineTo(p[0],p[1]);
  }
  ctx.closePath();
  ctx.lineJoin="round";
  ctx.strokeStyle="rgba(255,255,255,.55)";
  ctx.lineWidth=3;
  ctx.stroke();
  const start=map(track.x[0],track.z[0]);
  ctx.fillStyle="#fff";
  ctx.fillRect(start[0]-3,start[1]-3,6,6);
  const ghost=driftGhostState();
  if(ghost){
    const g=map(ghost.x,ghost.z);
    ctx.beginPath();
    ctx.arc(g[0],g[1],3,0,Math.PI*2);
    ctx.fillStyle="rgba(120,220,255,.9)";
    ctx.fill();
  }
  const racers=driftTeam?driftTeam.map(p=>p.car).filter(c=>c!==driftCar).concat([driftCar]):[driftCar];
  for(const racer of racers){
    const car=map(racer.x,racer.z);
    ctx.beginPath();
    ctx.arc(car[0],car[1],racer===driftCar?4:3.2,0,Math.PI*2);
    ctx.fillStyle=driftRgb(racer.color||driftCarColor(racer.drive.key));
    ctx.fill();
    ctx.strokeStyle="#fff";
    ctx.lineWidth=racer===driftCar?1.5:1;
    ctx.stroke();
  }
}

function driftDrawSpeedLines(){
  const speed=driftCar.speed;
  if(speed<34)
    return;
  const amount=driftClamp((speed-34)/(driftMaxSpeed-34),0,1);
  const cx=driftVW()*.5;
  const cy=driftVH()*.52;
  const reach=Math.hypot(cx,cy);
  ctx.save();
  ctx.lineCap="round";
  for(let k=0;k<16;k++){
    const angle=k*2.399+Math.sin(k*5.1)*.3;
    const phase=(k*.137+driftClock*(1.4+amount))%1;
    const from=reach*(.55+phase*.35);
    const to=from+reach*.14*(.5+amount);
    ctx.beginPath();
    ctx.moveTo(cx+Math.cos(angle)*from,cy+Math.sin(angle)*from);
    ctx.lineTo(cx+Math.cos(angle)*to,cy+Math.sin(angle)*to);
    ctx.strokeStyle=`rgba(255,255,255,${.12*amount*(1-phase)})`;
    ctx.lineWidth=1.5+amount*1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function driftDrawTouchControls(){
  const buttons=driftTouchButtons();
  const held=new Set(driftTouches.values());
  for(const [name,rect] of Object.entries(buttons)){
    const active=held.has(name);
    driftPanel(
      rect.x,rect.y,rect.w,rect.h,
      active?"rgba(255,255,255,.34)":"rgba(255,255,255,.14)",
      "rgba(255,255,255,.45)"
    );
    driftText(
      rect.label,rect.x+rect.w*.5,rect.y+rect.h*.5,
      driftFont(800,name==="hand"?12:24),"rgba(255,255,255,.92)","center"
    );
  }
}

function driftPauseButtonRect(){
  const size=36*driftUi();
  return {x:driftVW()*.5-size*.5,y:12*driftUi(),w:size,h:size};
}

function driftDrawHud(){
  const ui=driftUi();
  const race=driftRace;
  const car=driftCar;
  const circuit=driftCircuits[driftCircuitIndex];
  const margin=16;

  driftDrawSpeedLines();

  // Tiempos (arriba a la izquierda).
  driftText(circuit.name.toUpperCase(),margin,22*ui,driftFont(800,12),"rgba(255,255,255,.7)","left",true);
  driftText(driftFormatTime(race.time),margin,46*ui,driftFont(800,24),"#fff","left",true);
  driftText(
    `VUELTA ${Math.min(race.lap,driftLaps)}/${driftLaps}`,margin,70*ui,driftFont(700,14),"#9bffcf","left",true
  );
  if(!driftTeam){
    driftText(
      `Actual ${driftFormatTime(race.time-race.lapStart)}`,margin,90*ui,driftFont(600,12),"rgba(255,255,255,.85)","left",true
    );
    const best=race.bestLap||driftSave.bestLap[driftCircuitIndex];
    driftText(
      `Mejor ${driftFormatTime(best)}`,margin,108*ui,driftFont(600,12),"rgba(255,230,160,.9)","left",true
    );
  }else{
    const player=driftTeam.find(p=>p.car===car);
    const place=player.place;
    driftText(
      driftTeam.length>2?`${place}º / ${driftTeam.length}`:`${place}º`,margin,driftTouchMode&&!driftSplit()?132*ui:driftVH()-34*ui,driftFont(800,40),
      place===1?"#ffd76a":"#cfe8ff","left",true
    );
    driftText(
      player.name,margin,92*ui,driftFont(800,12),driftRgb(player.color),"left",true
    );
    if(driftChamp)
      driftText(
        `CARRERA ${driftChamp.round+1}/${driftChamp.rounds.length}`,margin,110*ui,driftFont(700,11),"rgba(255,255,255,.8)","left",true
      );
    if(driftSave.mode!=="time")
      driftText(
        `CPU ${driftCpuLevels[driftSave.cpuLevel].name}`,margin,(driftChamp?126:110)*ui,driftFont(700,10),
        driftCpuLevels[driftSave.cpuLevel].color,"left",true
      );
  }

  // Minimapa y derrape (arriba a la derecha).
  const mapSize=(driftSplit()?84:108)*ui;
  driftMinimap(driftVW()-margin-mapSize,margin,mapSize);
  const drift=race.drift;
  const panelY=margin+mapSize+16*ui;
  if(drift.pending>0){
    driftText(
      `DERRAPE ×${drift.mult}`,driftVW()-margin,panelY,driftFont(800,14),
      drift.active?"#ffd76a":"rgba(255,215,106,.55)","right",true
    );
    driftText(
      String(Math.round(drift.pending)),driftVW()-margin,panelY+24*ui,driftFont(800,26),
      drift.active?"#fff":"rgba(255,255,255,.6)","right",true
    );
  }
  driftText(
    `PUNTOS ${drift.banked}`,driftVW()-margin,panelY+(drift.pending>0?50:0)*ui,driftFont(700,12),
    "rgba(255,255,255,.8)","right",true
  );

  // Velocímetro (abajo, centrado).
  const kmh=Math.round(car.speed*3.6);
  const baseY=driftVH()-(driftTouchMode&&!driftSplit()?128:50)*ui;
  driftText(String(kmh),driftVW()*.5,baseY,driftFont(800,40),"#fff","center",true);
  driftText("km/h",driftVW()*.5,baseY+26*ui,driftFont(700,12),"rgba(255,255,255,.75)","center",true);
  const barWidth=180*ui;
  const ratio=driftClamp(car.speed/driftMaxSpeed,0,1);
  driftPanel(driftVW()*.5-barWidth*.5,baseY+40*ui,barWidth,6*ui,"rgba(255,255,255,.2)");
  driftPanel(
    driftVW()*.5-barWidth*.5,baseY+40*ui,barWidth*ratio,6*ui,
    car.slip>.25?"#ffd76a":"#9bffcf"
  );
  const turboLevel=car.boost>0?car.boostLevel:car.chargeLevel;
  if(turboLevel>0){
    const color=driftLevelColors[turboLevel];
    const segment=barWidth/3-3*ui;
    for(let k=0;k<3;k++)
      driftPanel(
        driftVW()*.5-barWidth*.5+k*(segment+4.5*ui),baseY-62*ui,segment,6*ui,
        k<turboLevel?driftRgb(color,car.boost>0?1:.9):"rgba(255,255,255,.18)"
      );
    driftText(
      car.boost>0?"TURBO":"SUELTA EL DERRAPE",driftVW()*.5,baseY-48*ui,driftFont(800,11),driftRgb(color),"center",true
    );
  }
  if(car.surface==="grass"&&driftScreen==="racing")
    driftText("¡FUERA DE PISTA!",driftVW()*.5,baseY-34*ui,driftFont(800,13),"#ff9d6a","center",true);

  if(race.wrongWay>1&&Math.sin(driftClock*10)>-.3)
    driftText("¡CONTRAMANO!",driftVW()*.5,driftVH()*.3,driftFont(800,28),"#ff6a6a","center",true);

  // Avisos.
  driftToasts.forEach((toast,index)=>{
    const life=toast.life/toast.max;
    const pop=1+Math.max(0,life-.8)*1.2;
    ctx.globalAlpha=driftClamp(life*2.5,0,1);
    driftText(
      toast.text,driftVW()*.5,driftVH()*.36+index*34*ui,
      driftFont(800,24*toast.size*pop),toast.color,"center",true
    );
    ctx.globalAlpha=1;
  });

  // Cuenta atrás.
  if(driftScreen==="countdown"||(driftScreen==="racing"&&race.time<.9)){
    const shown=Math.ceil(driftCountdown-.6);
    const go=driftScreen==="racing";
    const lit=go?3:Math.max(0,4-shown);
    for(let k=0;k<3;k++){
      ctx.beginPath();
      ctx.arc(driftVW()*.5+(k-1)*44*ui,driftVH()*.2,16*ui,0,Math.PI*2);
      ctx.fillStyle=go?"#3dff8a":k<lit?"#ff3b3b":"rgba(60,10,10,.8)";
      ctx.fill();
      ctx.strokeStyle="rgba(255,255,255,.5)";
      ctx.lineWidth=2;
      ctx.stroke();
    }
    if(!go&&shown>=1)
      driftText(String(shown),driftVW()*.5,driftVH()*.4,driftFont(800,90),"#fff","center",true);
  }

  if(driftSplit()){
    if(driftScreen==="racing"){
      const second=driftTeam[1].car===car;
      driftText(
        second?"↑↓←→ · Shift der.: derrape · Intro reaparece":"WASD · Espacio: derrape · R reaparece",
        driftVW()*.5,16*ui,driftFont(600,10),"rgba(255,255,255,.6)","center",true
      );
    }
  }else if(driftTouchMode&&(driftScreen==="racing"||driftScreen==="countdown")){
    driftDrawTouchControls();
    const pause=driftPauseButtonRect();
    driftPanel(pause.x,pause.y,pause.w,pause.h,"rgba(255,255,255,.14)","rgba(255,255,255,.45)");
    driftText("II",pause.x+pause.w*.5,pause.y+pause.h*.5,driftFont(800,14),"#fff","center");
  }else if(driftScreen==="racing"){
    driftText(
      "↑↓←→ / WASD · Espacio: derrape (suelta = turbo) · R reaparece · C cámara · P pausa"+(driftTeam?"":" · G fantasma")+" · M sonido",
      driftVW()*.5,16*ui,driftFont(600,11),"rgba(255,255,255,.6)","center",true
    );
  }
}

/* ---------- Menú ---------- */

let driftMenuScroll=0;
const driftPreviewCache=[];

// Contorno del circuito (Catmull-Rom cerrada) normalizado a un cuadrado de lado 1, con el norte arriba.
function driftPreviewPath(index){
  if(driftPreviewCache[index])
    return driftPreviewCache[index];
  const points=driftCircuits[index].points;
  const count=points.length;
  const samples=[];
  for(let k=0;k<count;k++){
    const p0=points[(k+count-1)%count];
    const p1=points[k];
    const p2=points[(k+1)%count];
    const p3=points[(k+2)%count];
    for(let step=0;step<8;step++){
      const t=step/8;
      const t2=t*t;
      const t3=t2*t;
      const spline=axis=>.5*(
        2*p1[axis]+(-p0[axis]+p2[axis])*t+
        (2*p0[axis]-5*p1[axis]+4*p2[axis]-p3[axis])*t2+
        (-p0[axis]+3*p1[axis]-3*p2[axis]+p3[axis])*t3
      );
      samples.push([spline(0),spline(1)]);
    }
  }
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(const [x,z] of samples){
    minX=Math.min(minX,x);
    maxX=Math.max(maxX,x);
    minZ=Math.min(minZ,z);
    maxZ=Math.max(maxZ,z);
  }
  const span=Math.max(maxX-minX,maxZ-minZ)||1;
  const path=samples.map(([x,z])=>[
    (x-minX)/span+(1-(maxX-minX)/span)*.5,
    1-((z-minZ)/span+(1-(maxZ-minZ)/span)*.5)
  ]);
  driftPreviewCache[index]=path;
  return path;
}

function driftDrawPreview(index,x,y,size,color,width){
  const path=driftPreviewPath(index);
  const theme=driftThemes[driftCircuits[index].theme];
  const inset=size*.09;
  const px=x+inset;
  const py=y+inset;
  const mapSize=size-inset*2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x,y,size,size,Math.max(3,width*1.4));
  const ground=ctx.createLinearGradient(x,y,x+size,y+size);
  ground.addColorStop(0,driftRgb(theme.grassA));
  ground.addColorStop(1,driftRgb(theme.grassB));
  ctx.fillStyle=ground;
  ctx.fill();
  ctx.beginPath();
  for(let k=0;k<12;k++){
    const seed=driftCellRandom(k,index,450);
    const dotX=x+size*(.08+driftCellRandom(k,index,451)*.84);
    const dotY=y+size*(.08+driftCellRandom(k,index,452)*.84);
    if(seed>.54){
      ctx.moveTo(dotX+1.1,dotY);
      ctx.arc(dotX,dotY,1.1,0,Math.PI*2);
    }
  }
  ctx.fillStyle=driftRgb(theme.grassB);
  ctx.globalAlpha=.72;
  ctx.fill();
  ctx.globalAlpha=1;
  ctx.beginPath();
  path.forEach((point,k)=>{
    const pointX=px+point[0]*mapSize;
    const pointY=py+point[1]*mapSize;
    if(k===0)
      ctx.moveTo(pointX,pointY);
    else
      ctx.lineTo(pointX,pointY);
  });
  ctx.closePath();
  ctx.lineJoin="round";
  ctx.lineCap="round";
  ctx.strokeStyle="rgba(0,0,0,.4)";
  ctx.lineWidth=Math.max(width*4.2,size*.18);
  ctx.stroke();
  ctx.strokeStyle=driftRgb(theme.kerbA);
  ctx.lineWidth=Math.max(width*3.4,size*.14);
  ctx.setLineDash([Math.max(2,size*.08),Math.max(1,size*.035)]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle=driftRgb(theme.roadA);
  ctx.lineWidth=Math.max(width*2.2,size*.095);
  ctx.stroke();
  ctx.strokeStyle="rgba(245,245,238,.74)";
  ctx.lineWidth=Math.max(.7,width*.45);
  ctx.setLineDash([Math.max(2,size*.06),Math.max(1,size*.045)]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  path.forEach((p,k)=>{
    if(k===0)
      ctx.moveTo(px+p[0]*mapSize,py+p[1]*mapSize);
    else
      ctx.lineTo(px+p[0]*mapSize,py+p[1]*mapSize);
  });
  ctx.strokeStyle=color;
  ctx.lineWidth=Math.max(1,width*.75);
  ctx.stroke();
  const start=path[0];
  ctx.beginPath();
  ctx.arc(px+start[0]*mapSize,py+start[1]*mapSize,Math.max(2,width*1.2),0,Math.PI*2);
  ctx.fillStyle="#fff";
  ctx.fill();
  ctx.restore();
}

function driftDrawStar(x,y,radius,fill,extreme){
  ctx.beginPath();
  for(let k=0;k<10;k++){
    const angle=-Math.PI/2+k*Math.PI/5;
    const length=k%2?radius*.45:radius;
    const px=x+Math.cos(angle)*length;
    const py=y+Math.sin(angle)*length;
    if(k===0)
      ctx.moveTo(px,py);
    else
      ctx.lineTo(px,py);
  }
  ctx.closePath();
  ctx.fillStyle=fill?(extreme?"#ff5a4a":"#ffd76a"):"rgba(255,255,255,.2)";
  ctx.fill();
}

function driftDrawLock(x,y,size){
  ctx.fillStyle="#ffb36a";
  ctx.fillRect(x-size*.5,y-size*.1,size,size*.7);
  ctx.beginPath();
  ctx.arc(x,y-size*.1,size*.32,Math.PI,0);
  ctx.strokeStyle="#ffb36a";
  ctx.lineWidth=Math.max(1.5,size*.13);
  ctx.stroke();
}

function driftDrawMedals(x,y,medal,radius){
  for(let k=0;k<3;k++){
    ctx.beginPath();
    ctx.arc(x+k*radius*2.7,y,radius,0,Math.PI*2);
    ctx.fillStyle=k<medal?driftRgb(driftMedalColors[k+1]):"rgba(255,255,255,.14)";
    ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,.45)";
    ctx.lineWidth=1;
    ctx.stroke();
  }
}

// Todas las zonas pulsables y colocables del menú en un solo sitio, para dibujar y para detectar toques.
function driftMenuLayout(){
  const ui=driftUi();
  const titleY=Math.max(34*ui,driftVH()*.08);
  const subtitleY=titleY+34*ui;

  const garageWidth=Math.min(driftVW()-24,500*ui);
  const garageX=driftVW()*.5-garageWidth*.5;
  const garageY=subtitleY+20*ui;
  const previewY=garageY;
  const previewHeight=48*ui;
  const modelY=previewY+50*ui;
  const modelHeight=27*ui;
  const driveY=modelY+29*ui;
  const buttonHeight=64*ui;
  const half=(garageWidth-8*ui)/2;
  const previews={
    p1:{x:garageX,y:previewY,w:half,h:previewHeight},
    p2:{x:garageX+half+8*ui,y:previewY,w:half,h:previewHeight}
  };
  const models={
    p1:{x:garageX,y:modelY,w:half,h:modelHeight},
    p2:{x:garageX+half+8*ui,y:modelY,w:half,h:modelHeight}
  };
  const drives=driftSave.players===2?{
    p1:{x:garageX,y:driveY,w:half,h:buttonHeight},
    p2:{x:garageX+half+8*ui,y:driveY,w:half,h:buttonHeight}
  }:{
    rwd:{x:garageX,y:driveY,w:half,h:buttonHeight},
    fwd:{x:garageX+half+8*ui,y:driveY,w:half,h:buttonHeight}
  };
  const primaryY=driveY+buttonHeight+3*ui;
  const secondaryY=primaryY+24*ui;
  const p2PrimaryY=primaryY;
  const p2SecondaryY=secondaryY;
  const makeSwatches=(rect,y,target)=>{
    const count=driftPalette.length;
    const start=rect.x+50*ui;
    const usable=rect.w-54*ui;
    const step=usable/count;
    const radius=Math.min(7*ui,step*.42);
    return driftPalette.map((_,k)=>({i:k,target,x:start+step*(k+.5),y:y+12*ui,r:radius}));
  };
  const fullRow={x:garageX,w:garageWidth};
  const swatchesPrimary=makeSwatches(driftSave.players===2?previews.p1:fullRow,primaryY,"primary");
  const swatchesSecondary=makeSwatches(driftSave.players===2?previews.p1:fullRow,secondaryY,"secondary");
  const swatchesP2Primary=driftSave.players===2?makeSwatches(previews.p2,p2PrimaryY,"p2primary"):[];
  const swatchesP2Secondary=driftSave.players===2?makeSwatches(previews.p2,p2SecondaryY,"p2secondary"):[];
  const garageBottom=secondaryY+24*ui;
  const garage={x:garageX,y:garageY,w:garageWidth,h:garageBottom-garageY,previewY,modelY,driveY,primaryY,secondaryY,p2PrimaryY,p2SecondaryY};

  const modeY=garage.y+garage.h+8*ui;
  const modeWidth=(garageWidth-8*ui)/3;
  const modes=driftModes.map(([key,label],k)=>({key,label,x:garageX+k*(modeWidth+4*ui),y:modeY,w:modeWidth,h:28*ui}));
  const optionY=modeY+33*ui;
  const options={
    level:{x:garageX,y:optionY,w:half,h:28*ui},
    less:{x:garageX+half+8*ui,y:optionY,w:34*ui,h:28*ui},
    count:{x:garageX+half+8*ui+38*ui,y:optionY,w:half-76*ui,h:28*ui},
    more:{x:garageX+garageWidth-34*ui,y:optionY,w:34*ui,h:28*ui}
  };

  const cardWidth=driftClamp(driftVW()*.3,150*ui,232*ui);
  const cardHeight=150*ui;
  const gap=14*ui;
  const bottom=driftVH()-26*ui;
  const cards=[];
  for(let k=0;k<driftCircuits.length;k++){
    const distance=k-driftMenuScroll;
    const scale=1-.07*Math.min(1,Math.abs(distance));
    const w=cardWidth*scale;
    const h=cardHeight*scale;
    const x=driftVW()*.5+distance*(cardWidth+gap)-w*.5;
    if(x+w<0||x>driftVW())
      continue;
    cards.push({i:k,x,y:bottom-h,w,h,scale});
  }
  const arrowSize=34*ui;
  const arrowY=bottom-cardHeight*.5-arrowSize;
  const arrows={
    left:{x:8*ui,y:arrowY,w:arrowSize,h:arrowSize*2},
    right:{x:driftVW()-8*ui-arrowSize,y:arrowY,w:arrowSize,h:arrowSize*2}
  };
  return {titleY,subtitleY,garage,previews,models,drives,swatchesPrimary,swatchesSecondary,swatchesP2Primary,swatchesP2Secondary,modes,options,cards,arrows,hintY:driftVH()-10*ui};
}

function driftDrawStatPips(x,y,label,value,ui){
  driftText(label,x,y,driftFont(700,8.5),"rgba(255,255,255,.65)","left");
  for(let k=0;k<5;k++){
    ctx.beginPath();
    ctx.arc(x+26*ui+k*7*ui,y,2.3*ui,0,Math.PI*2);
    ctx.fillStyle=k<value?"#9bffcf":"rgba(255,255,255,.2)";
    ctx.fill();
  }
}

function driftDrawGarageCar(cx,cy,width,color,secondary,modelIndex,ui){
  const model=driftCarModels[modelIndex]||driftCarModels[0];
  const length=Math.min(62*ui,width*.34);
  const halfWidth=(model.width/.87)*7.4*ui;
  const left=cx-length*.5;
  const right=cx+length*.5;
  ctx.save();
  ctx.fillStyle="rgba(0,0,0,.4)";
  ctx.beginPath();
  ctx.ellipse(cx,cy+2*ui,length*.54,halfWidth*1.1,0,0,Math.PI*2);
  ctx.fill();
  ctx.fillStyle="#141720";
  for(const x of [cx-length*.31,cx+length*.31])
    for(const side of [-1,1]){
      ctx.beginPath();
      ctx.roundRect(x-4*ui,cy+side*halfWidth*.78,8*ui,5*ui,2*ui);
      ctx.fill();
    }
  const shell=ctx.createLinearGradient(0,cy-halfWidth,0,cy+halfWidth);
  shell.addColorStop(0,driftRgb(color.map(channel=>Math.min(255,channel*1.2))));
  shell.addColorStop(.52,driftRgb(color));
  shell.addColorStop(1,driftRgb(color.map(channel=>channel*.58)));
  ctx.beginPath();
  if(modelIndex===1){
    ctx.moveTo(left,cy-halfWidth*.65);
    ctx.lineTo(left+length*.1,cy-halfWidth);
    ctx.lineTo(right-length*.04,cy-halfWidth*.94);
    ctx.lineTo(right,cy-halfWidth*.52);
    ctx.lineTo(right,cy+halfWidth*.52);
    ctx.lineTo(right-length*.04,cy+halfWidth*.94);
    ctx.lineTo(left+length*.1,cy+halfWidth);
    ctx.lineTo(left,cy+halfWidth*.65);
  }else if(modelIndex===2){
    ctx.moveTo(left,cy-halfWidth*.5);
    ctx.lineTo(left+length*.17,cy-halfWidth*.92);
    ctx.lineTo(right-length*.14,cy-halfWidth*.78);
    ctx.lineTo(right,cy-halfWidth*.28);
    ctx.lineTo(right,cy+halfWidth*.28);
    ctx.lineTo(right-length*.14,cy+halfWidth*.78);
    ctx.lineTo(left+length*.17,cy+halfWidth*.92);
    ctx.lineTo(left,cy+halfWidth*.5);
  }else{
    ctx.moveTo(left,cy-halfWidth*.56);
    ctx.quadraticCurveTo(left+length*.05,cy-halfWidth*.96,left+length*.28,cy-halfWidth*.9);
    ctx.lineTo(right-length*.1,cy-halfWidth*.72);
    ctx.quadraticCurveTo(right,cy-halfWidth*.5,right,cy);
    ctx.quadraticCurveTo(right,cy+halfWidth*.5,right-length*.1,cy+halfWidth*.72);
    ctx.lineTo(left+length*.28,cy+halfWidth*.9);
    ctx.quadraticCurveTo(left+length*.05,cy+halfWidth*.96,left,cy+halfWidth*.56);
  }
  ctx.closePath();
  ctx.fillStyle=shell;
  ctx.fill();
  ctx.strokeStyle="rgba(255,255,255,.55)";
  ctx.lineWidth=.8*ui;
  ctx.stroke();
  ctx.fillStyle=driftRgb(secondary);
  ctx.beginPath();
  ctx.moveTo(left+length*.15,cy-halfWidth*.15);
  ctx.lineTo(right-length*.12,cy-halfWidth*.13);
  ctx.lineTo(right-length*.1,cy+halfWidth*.13);
  ctx.lineTo(left+length*.15,cy+halfWidth*.15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle="#172332";
  ctx.beginPath();
  ctx.moveTo(left+length*.32,cy-halfWidth*.7);
  ctx.lineTo(left+length*.62,cy-halfWidth*.53);
  ctx.lineTo(left+length*.7,cy);
  ctx.lineTo(left+length*.62,cy+halfWidth*.53);
  ctx.lineTo(left+length*.32,cy+halfWidth*.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle="rgba(183,225,255,.7)";
  ctx.fillRect(right-length*.12,cy-halfWidth*.5,length*.08,halfWidth);
  ctx.fillStyle="#ffeed2";
  ctx.fillRect(right-length*.035,cy-halfWidth*.46,length*.035,halfWidth*.3);
  ctx.fillRect(right-length*.035,cy+halfWidth*.16,length*.035,halfWidth*.3);
  ctx.restore();
}

function driftDrawGarage(layout){
  const ui=driftUi();
  for(const player of ["p1","p2"]){
    const rect=layout.previews[player];
    const isP2=player==="p2";
    const enabled=!isP2||driftSave.players===2;
    const color=isP2?driftPalette[driftSave.color2].rgb:driftCarColor(driftSave.drive);
    const secondary=isP2?driftPalette[driftSave.secondaryColor2].rgb:driftSecondaryCarColor(driftSave.drive);
    const modelIndex=isP2?driftSave.model2:driftSave.model;
    driftPanel(rect.x,rect.y,rect.w,rect.h,"rgba(10,14,24,.58)",enabled?driftRgb(color):"rgba(255,255,255,.18)");
    ctx.globalAlpha=enabled?1:.45;
    driftText(`${isP2?"JUGADOR 2":"JUGADOR 1"} · ${driftCarModels[modelIndex].name}`,
      rect.x+rect.w*.5,rect.y+10*ui,driftFont(800,8.5),"rgba(255,255,255,.9)","center");
    if(enabled)
      driftDrawGarageCar(rect.x+rect.w*.5,rect.y+31*ui,rect.w,color,secondary,modelIndex,ui);
    else
      driftText("Activa 2 jugadores para ver este coche",rect.x+rect.w*.5,rect.y+31*ui,
        driftFont(600,7.5),"rgba(255,255,255,.68)","center");
    ctx.globalAlpha=1;
  }

  for(const player of ["p1","p2"]){
    const rect=layout.models[player];
    const isP2=player==="p2";
    const selected=isP2?driftSave.model2:driftSave.model;
    const enabled=!isP2||driftSave.players===2;
    const gap=2*ui;
    driftText(isP2?"MODELO J2":"MODELO J1",rect.x+4*ui,rect.y+rect.h*.5,
      driftFont(800,7),enabled?"rgba(255,255,255,.7)":"rgba(255,255,255,.38)","left");
    const labelWidth=37*ui;
    const start=rect.x+labelWidth;
    const buttonWidth=(rect.x+rect.w-start-gap*(driftCarModels.length-1))/driftCarModels.length;
    driftCarModels.forEach((model,index)=>{
      const button={x:start+index*(buttonWidth+gap),y:rect.y,w:buttonWidth,h:rect.h};
      driftPanel(button.x,button.y,button.w,button.h,
        enabled&&selected===index?"rgba(52,104,86,.88)":"rgba(10,14,24,.55)",
        enabled&&selected===index?"rgba(155,255,207,.9)":"rgba(255,255,255,.18)");
      ctx.globalAlpha=enabled?1:.4;
      driftText(model.short,button.x+button.w*.5,button.y+button.h*.5,
        driftFont(800,8),selected===index&&enabled?"#9bffcf":"rgba(255,255,255,.78)","center");
      ctx.globalAlpha=1;
    });
  }

  const drawDriveCard=(player,key,rect)=>{
    const isP2=player==="p2";
    const activeKey=isP2?driftSave.drive2:driftSave.drive;
    const profile=driftDrives[key];
    const selected=activeKey===key;
    driftPanel(rect.x,rect.y,rect.w,rect.h,
      selected?"rgba(20,30,50,.9)":"rgba(10,14,24,.6)",
      selected?"rgba(155,255,207,.95)":"rgba(255,255,255,.25)");
    ctx.globalAlpha=selected?1:.7;
    driftText(driftSave.players===2?`${isP2?"J2":"J1"} · ${profile.short}  ↻`:profile.short,
      rect.x+rect.w*.5,rect.y+14*ui,driftFont(800,12),"#fff","center");
    driftText(profile.info,rect.x+rect.w*.5,rect.y+29*ui,driftFont(600,9.5),"rgba(255,255,255,.8)","center");
    const columns=[["ACEL",profile.stats.accel],["GIRO",profile.stats.turn],["DERR",profile.stats.drift]];
    const columnWidth=rect.w/3;
    columns.forEach(([label,value],index)=>{
      driftDrawStatPips(rect.x+index*columnWidth+columnWidth*.5-30*ui,rect.y+48*ui,label,value,ui);
    });
    ctx.globalAlpha=1;
  };
  if(driftSave.players===2){
    drawDriveCard("p1",driftSave.drive,layout.drives.p1);
    drawDriveCard("p2",driftSave.drive2,layout.drives.p2);
  }else{
    for(const key of ["rwd","fwd"])
      drawDriveCard("p1",key,layout.drives[key]);
  }

  const drawPaintRow=(target,y,rect,swatches,label,chosen)=>{
    const active=driftPaintTarget===target;
    driftPanel(rect.x,y,rect.w,22*ui,"rgba(10,14,24,.54)",active?"rgba(255,215,106,.9)":"rgba(255,255,255,.18)");
    driftText(label,rect.x+6*ui,y+11*ui,driftFont(800,7),active?"#ffd76a":"rgba(255,255,255,.72)","left");
    for(const swatch of swatches){
      ctx.beginPath();
      ctx.arc(swatch.x,swatch.y,swatch.r,0,Math.PI*2);
      ctx.fillStyle=driftRgb(driftPalette[swatch.i].rgb);
      ctx.fill();
      ctx.strokeStyle=swatch.i===chosen?"#fff":"rgba(255,255,255,.3)";
      ctx.lineWidth=swatch.i===chosen?2:1;
      ctx.stroke();
      if(swatch.i===chosen){
        ctx.beginPath();
        ctx.arc(swatch.x,swatch.y,swatch.r+2*ui,0,Math.PI*2);
        ctx.strokeStyle=active?"#ffd76a":"rgba(255,255,255,.55)";
        ctx.lineWidth=1.2*ui;
        ctx.stroke();
      }
    }
  };
  const left=driftSave.players===2?layout.previews.p1:{x:layout.garage.x,w:layout.garage.w};
  const right=layout.previews.p2;
  drawPaintRow("primary",layout.garage.primaryY,left,layout.swatchesPrimary,
    driftSave.players===2?"J1 PRINCIPAL":"PRINCIPAL",driftSave.colors[driftSave.drive]);
  drawPaintRow("secondary",layout.garage.secondaryY,left,layout.swatchesSecondary,
    driftSave.players===2?"J1 SECUND.":"SECUNDARIO",driftSave.secondaryColors[driftSave.drive]);
  if(driftSave.players===2){
    drawPaintRow("p2primary",layout.garage.p2PrimaryY,right,layout.swatchesP2Primary,
      "J2 PRINCIPAL",driftSave.color2);
    drawPaintRow("p2secondary",layout.garage.p2SecondaryY,right,layout.swatchesP2Secondary,
      "J2 SECUND.",driftSave.secondaryColor2);
  }
}

function driftDrawModes(layout){
  const ui=driftUi();
  const centered=(rect,label,color,size)=>
    driftText(label,rect.x+rect.w*.5,rect.y+rect.h*.5,driftFont(800,size||11),color,"center");
  for(const mode of layout.modes){
    const selected=driftSave.mode===mode.key;
    driftPanel(
      mode.x,mode.y,mode.w,mode.h,
      selected?"rgba(60,48,12,.92)":"rgba(10,14,24,.68)",
      selected?"rgba(255,215,106,.95)":"rgba(255,255,255,.25)"
    );
    centered(mode,mode.label,selected?"#ffd76a":"rgba(255,255,255,.8)");
  }
  if(driftSave.mode==="time")
    return;
  const o=layout.options;
  const level=driftCpuLevels[driftSave.cpuLevel];
  driftPanel(o.level.x,o.level.y,o.level.w,o.level.h,"rgba(10,14,24,.75)",level.color);
  centered(o.level,`CPU: ${level.name}`,level.color);
  if(driftSave.mode==="cpu"){
    for(const [rect,label] of [[o.less,"−"],[o.more,"+"]]){
      driftPanel(rect.x,rect.y,rect.w,rect.h,"rgba(10,14,24,.75)","rgba(255,255,255,.45)");
      centered(rect,label,"#fff",18);
    }
    driftPanel(o.count.x,o.count.y,o.count.w,o.count.h,"rgba(10,14,24,.6)");
    centered(o.count,`${driftSave.cpuCount} RIVALES CPU`,"#fff");
    return;
  }
  if(driftSave.mode!=="champ"){
    return;
  }
  for(const [rect,label] of [[o.less,"−"],[o.more,"+"]]){
    driftPanel(rect.x,rect.y,rect.w,rect.h,"rgba(10,14,24,.75)","rgba(255,255,255,.45)");
    centered(rect,label,"#fff",18);
  }
  driftPanel(o.count.x,o.count.y,o.count.w,o.count.h,"rgba(10,14,24,.6)");
  centered(o.count,`${driftSave.champRaces} CARRERAS`,"#fff");
}

function driftDrawCard(card){
  const ui=driftUi();
  const selected=card.i===driftSelected;
  const locked=driftLocked(card.i);
  const circuit=driftCircuits[card.i];
  const pad=12*ui;
  driftPanel(
    card.x,card.y,card.w,card.h,
    selected?"rgba(20,30,50,.92)":"rgba(10,14,24,.72)",
    selected?"rgba(155,255,207,.95)":"rgba(255,255,255,.22)"
  );
  ctx.globalAlpha=locked?.55:selected?1:.8;
  driftText(`${card.i+1} · ${circuit.name}`,card.x+pad,card.y+19*ui,driftFont(800,14),"#fff","left");
  driftText(circuit.tag,card.x+pad,card.y+37*ui,driftFont(600,10),"rgba(255,255,255,.7)","left");

  const previewSize=Math.min(52*ui,card.w*.34);
  const previewY=card.y+50*ui;
  driftPanel(card.x+pad,previewY,previewSize+8*ui,previewSize+8*ui,"rgba(0,0,0,.28)");
  driftDrawPreview(
    card.i,card.x+pad+4*ui,previewY+4*ui,previewSize,
    selected?"rgba(155,255,207,.95)":"rgba(255,255,255,.7)",2.2*ui
  );
  const textX=card.x+pad+previewSize+8*ui+10*ui;
  for(let k=0;k<5;k++)
    driftDrawStar(textX+6*ui+k*13*ui,previewY+8*ui,5.5*ui,k<circuit.difficulty,circuit.difficulty>5);
  if(locked){
    driftDrawLock(textX+8*ui,previewY+36*ui,14*ui);
    driftText("Gana el anterior",textX+20*ui,previewY+37*ui,driftFont(600,10),"rgba(255,255,255,.75)","left");
  }else{
    driftText(
      driftFormatTime(driftSave.best[card.i]),textX,previewY+28*ui,driftFont(700,12),
      "rgba(255,230,160,.95)","left"
    );
    driftText(
      `Derrape ${Math.round(driftSave.drift[card.i])}`,textX,previewY+45*ui,driftFont(600,10),
      "rgba(255,255,255,.75)","left"
    );
  }

  // En campeonato, marca en qué orden se corre cada circuito.
  const count=driftCircuits.length;
  const round=(card.i-driftSelected+count)%count;
  // Franja inferior: botón de correr en la tarjeta elegida y medallas en las demás.
  const stripHeight=24*ui;
  const stripY=card.y+card.h-stripHeight-8*ui;
  if(selected){
    const pulse=.65+.35*Math.sin(driftClock*4);
    driftPanel(
      card.x+pad,stripY,card.w-pad*2,stripHeight,
      locked?"rgba(255,255,255,.08)":`rgba(120,255,190,${.14+.14*pulse})`,
      locked?"rgba(255,255,255,.25)":"rgba(150,255,205,.9)"
    );
    driftText(
      locked?"BLOQUEADO":driftSave.mode==="champ"?"▶  EMPEZAR AQUÍ":"▶  CORRER",card.x+card.w*.5,stripY+stripHeight*.5,driftFont(800,12),
      locked?"#ffb36a":"#d8ffe9","center"
    );
  }else if(driftSave.mode==="champ"){
    if(round<driftSave.champRaces)
      driftText(`Carrera ${round+1}`,card.x+pad,stripY+stripHeight*.5,driftFont(800,11),"#ffd76a","left");
  }else if(!locked&&driftSave.mode==="time")
    driftDrawMedals(card.x+pad+6*ui,stripY+stripHeight*.5,driftSave.medal[card.i],6*ui);
  ctx.globalAlpha=1;
}

function driftDrawArrow(rect,direction){
  const ui=driftUi();
  driftPanel(rect.x,rect.y,rect.w,rect.h,"rgba(10,14,24,.6)","rgba(255,255,255,.35)");
  const cx=rect.x+rect.w*.5;
  const cy=rect.y+rect.h*.5;
  ctx.beginPath();
  ctx.moveTo(cx+direction*-5*ui,cy-9*ui);
  ctx.lineTo(cx+direction*5*ui,cy);
  ctx.lineTo(cx+direction*-5*ui,cy+9*ui);
  ctx.strokeStyle="#fff";
  ctx.lineWidth=3*ui;
  ctx.lineJoin="round";
  ctx.stroke();
}

// Botón para mostrar u ocultar el fantasma (esquina superior derecha del menú y de la pausa).
function driftGhostButtonRect(){
  const ui=driftUi();
  const width=128*ui;
  return {x:driftVW()-width-12*ui,y:12*ui,w:width,h:30*ui};
}

function driftDrawGhostButton(){
  const rect=driftGhostButtonRect();
  const ui=driftUi();
  const on=driftSave.ghost;
  driftPanel(rect.x,rect.y,rect.w,rect.h,"rgba(10,14,24,.72)",on?"rgba(120,220,255,.9)":"rgba(255,255,255,.3)");
  driftText(
    `Fantasma: ${on?"SÍ":"NO"}`,rect.x+rect.w*.5,rect.y+rect.h*.5,driftFont(700,11),
    on?"#9fe4ff":"rgba(255,255,255,.65)","center"
  );
}

function driftPlayersButtonRect(){
  const ui=driftUi();
  return {x:12*ui,y:12*ui,w:128*ui,h:30*ui};
}

function driftDrawPlayersButtons(){
  const rect=driftPlayersButtonRect();
  const two=driftSave.players===2;
  driftPanel(rect.x,rect.y,rect.w,rect.h,"rgba(10,14,24,.72)",two?"rgba(255,215,106,.9)":"rgba(255,255,255,.3)");
  driftText(
    two?"2 JUGADORES":"1 JUGADOR",rect.x+rect.w*.5,rect.y+rect.h*.5,driftFont(700,11),
    two?"#ffd76a":"rgba(255,255,255,.8)","center"
  );
}

function driftDrawMenu(){
  const ui=driftUi();
  const layout=driftMenuLayout();
  const accent=driftRgb(driftCarColor());

  const shadeEnd=layout.options.level.y+layout.options.level.h+16*ui;
  const top=ctx.createLinearGradient(0,0,0,shadeEnd);
  top.addColorStop(0,"rgba(0,0,0,.62)");
  top.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=top;
  ctx.fillRect(0,0,driftVW(),shadeEnd);
  const bottom=ctx.createLinearGradient(0,driftVH()*.6,0,driftVH());
  bottom.addColorStop(0,"rgba(0,0,0,0)");
  bottom.addColorStop(1,"rgba(0,0,0,.7)");
  ctx.fillStyle=bottom;
  ctx.fillRect(0,driftVH()*.6,driftVW(),driftVH()*.4);

  driftText("DRIFT GP",driftVW()*.5,layout.titleY,driftFont(800,44),"#fff","center",true);
  ctx.fillStyle=accent;
  ctx.fillRect(driftVW()*.5-60*ui,layout.titleY+26*ui,120*ui,4*ui);
  driftText(
    driftSave.mode==="time"?`${driftLaps} vueltas · derrapa para sumar puntos · medallas por tiempo`
      :driftSave.mode==="cpu"?`${driftLaps} vueltas · gana a los rivales`
      :`${driftLaps} vueltas por carrera · sales donde llegaste en la anterior`,
    driftVW()*.5,layout.subtitleY+4*ui,driftFont(600,12),"rgba(255,255,255,.85)","center",true
  );

  driftDrawGarage(layout);
  driftDrawModes(layout);
  const ordered=layout.cards.slice().sort((a,b)=>
    Math.abs(b.i-driftMenuScroll)-Math.abs(a.i-driftMenuScroll)
  );
  for(const card of ordered)
    driftDrawCard(card);
  if(driftSelected>0)
    driftDrawArrow(layout.arrows.left,-1);
  if(driftSelected<driftCircuits.length-1)
    driftDrawArrow(layout.arrows.right,1);

  const colorName=driftPalette[driftSave.colors[driftSave.drive]].name;
  driftText(
    `${colorName} · ←→ circuito · Enter correr · V modo · F CPU · C coche · ↑↓ color · N jugadores · J2: garaje · M sonido`,
    driftVW()*.5,layout.hintY,driftFont(600,10),"rgba(255,255,255,.7)","center",true
  );
  if(driftSave.players!==2&&driftSave.mode==="time")
    driftDrawGhostButton();
  driftDrawPlayersButtons();
}

function driftDrawWelcome(){
  const width=driftVW();
  const height=driftVH();
  const ui=driftUi();
  const cx=width*.5;
  const accent=driftRgb(driftCarColor());
  const shade=ctx.createLinearGradient(0,0,0,height);
  shade.addColorStop(0,"rgba(4,8,18,.54)");
  shade.addColorStop(.52,"rgba(4,8,18,.78)");
  shade.addColorStop(1,"rgba(4,8,18,.88)");
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,width,height);
  ctx.save();
  ctx.globalAlpha=.42;
  ctx.fillStyle=accent;
  ctx.transform(1,0,-.18,1,0,0);
  ctx.fillRect(-width*.2,height*.21,width*.34,5*ui);
  ctx.fillRect(width*.86,height*.7,width*.42,4*ui);
  ctx.restore();
  driftText("ARKAS RACING SERIES",cx,height*.29,driftFont(800,11),"rgba(255,255,255,.72)","center",true);
  driftText("TE DAMOS LA BIENVENIDA",cx,height*.37,driftFont(700,14),"#fff","center",true);
  driftText("DRIFT GP",cx,height*.49,driftFont(900,62),"#fff","center",true);
  ctx.fillStyle=accent;
  ctx.shadowColor=accent;
  ctx.shadowBlur=18*ui;
  ctx.fillRect(cx-76*ui,height*.49+18*ui,152*ui,4*ui);
  ctx.shadowBlur=0;
  driftText("Ocho circuitos · derrapes · velocidad",cx,height*.57,driftFont(600,13),"rgba(255,255,255,.82)","center",true);
  const buttonWidth=Math.min(300*ui,width-40*ui);
  const button={x:cx-buttonWidth*.5,y:height*.69,w:buttonWidth,h:46*ui};
  driftPanel(button.x,button.y,button.w,button.h,"rgba(11,20,34,.88)",accent);
  driftText("PULSA ENTER O TOCA PARA CONTINUAR",cx,button.y+button.h*.5,driftFont(800,11),"#fff","center",true);
  driftText("PREPARA TU COCHE Y SAL A LA PISTA",cx,height*.83,driftFont(700,9),"rgba(255,255,255,.55)","center",true);
}

// Etiquetas con el puesto y el nombre sobre los demás coches.
function driftDrawNameTags(){
  if(driftScreen!=="racing"&&driftScreen!=="countdown")
    return;
  const cam=driftCam;
  for(const p of driftTeam){
    if(p.car===driftCar)
      continue;
    const view=driftView(p.car.x,2.35,p.car.z,[0,0,0]);
    if(view[2]<6||view[2]>(driftTrack.theme.ceiling?35:90))
      continue;
    const sx=cam.cx+view[0]/view[2]*cam.F;
    const sy=cam.cy-view[1]/view[2]*cam.F;
    ctx.globalAlpha=driftClamp((90-view[2])/30,0,1);
    driftText(`${p.place}º ${p.name}`,sx,sy,driftFont(800,10),driftRgb(p.color),"center",true);
    ctx.globalAlpha=1;
  }
}

/* ---------- Resultados con rivales ---------- */

function driftResultButtons(count){
  const ui=driftUi();
  const gap=10*ui;
  const width=Math.min(220*ui,(driftVW()-24-gap*(count-1))/count);
  const height=42*ui;
  const left=driftVW()*.5-(width*count+gap*(count-1))*.5;
  return Array.from({length:count},(_,k)=>({x:left+k*(width+gap),y:driftVH()-height-18*ui,w:width,h:height}));
}

function driftDrawResultButtons(){
  const actions=driftFinishedActions();
  const rects=driftResultButtons(actions.length);
  actions.forEach((action,k)=>driftDrawButton(rects[k],driftActionLabels[action],k===0));
}

// Tabla genérica: columns = [{title,at (0..1),align,text(row),color(row)}].
function driftDrawTable(rows,columns,top){
  const ui=driftUi();
  const width=Math.min(driftVW()-20,600*ui);
  const left=driftVW()*.5-width*.5;
  const bottom=driftVH()-72*ui;
  const height=Math.min(42*ui,(bottom-top)/(rows.length+.8));
  const font=(weight,size)=>driftFont(weight,Math.min(size,height/ui*.42));
  for(const column of columns)
    driftText(column.title,left+width*column.at,top+height*.35,font(700,10),"rgba(255,255,255,.6)",column.align);
  rows.forEach((row,k)=>{
    const y=top+height*(.8+k);
    driftPanel(
      left,y,width,height-4*ui,
      row.human?"rgba(120,255,190,.17)":"rgba(255,255,255,.07)",
      row.human?"rgba(150,255,205,.8)":null
    );
    const middle=y+(height-4*ui)*.5;
    ctx.beginPath();
    ctx.arc(left+width*.115,middle,Math.min(6*ui,height*.18),0,Math.PI*2);
    ctx.fillStyle=driftRgb(row.color);
    ctx.fill();
    for(const column of columns)
      driftText(column.text(row,k),left+width*column.at,middle,font(800,14),column.color?column.color(row,k):"#fff",column.align);
  });
}

const driftPlaceColor=(row,k)=>k<3?driftRgb(driftMedalColors[3-k]):"rgba(255,255,255,.85)";

function driftDrawFieldResults(){
  const ui=driftUi();
  ctx.fillStyle="rgba(5,8,18,.8)";
  ctx.fillRect(0,0,driftVW(),driftVH());
  const winner=driftResults[0];
  const title=driftChamp?`CARRERA ${driftChamp.round+1} DE ${driftChamp.rounds.length}`:"¡META!";
  const titleY=Math.max(28*ui,driftVH()*.07);
  driftText(title,driftVW()*.5,titleY,driftFont(800,28),"#fff","center",true);
  driftText(driftCircuits[driftRace.index].name,driftVW()*.5,titleY+27*ui,driftFont(700,13),"rgba(255,255,255,.75)","center");
  driftText(
    winner.name==="TÚ"?"¡Has ganado!":`¡Gana ${winner.name}!`,
    driftVW()*.5,titleY+50*ui,driftFont(800,17),driftRgb(winner.color),"center",true
  );
  const columns=[
    {title:"PUESTO",at:.05,align:"center",text:row=>`${row.place}º`,color:driftPlaceColor},
    {title:"PILOTO",at:.15,align:"left",text:row=>row.name},
    {title:"TIEMPO",at:driftChamp?.62:.97,align:"right",text:row=>
      row.finished?driftFormatTime(row.time):row.human?"No terminó":`≈ ${driftFormatTime(row.time)}`}
  ];
  if(driftChamp)
    columns.push(
      {title:"PUNTOS",at:.76,align:"right",text:row=>`+${row.points}`,color:()=>"#9bffcf"},
      {title:"TOTAL",at:.95,align:"right",text:row=>String(driftChamp.standings[row.id].points),color:()=>"#ffd76a"}
    );
  driftDrawTable(driftResults,columns,titleY+66*ui);
  driftDrawResultButtons();
}

function driftDrawChampion(){
  const ui=driftUi();
  ctx.fillStyle="rgba(5,8,18,.86)";
  ctx.fillRect(0,0,driftVW(),driftVH());
  const rows=driftChampOrder();
  const winner=rows[0];
  const titleY=Math.max(28*ui,driftVH()*.07);
  driftText("RESULTADOS FINALES",driftVW()*.5,titleY,driftFont(800,26),"#fff","center",true);
  driftText(
    winner.name==="TÚ"?"¡Eres el campeón!":`¡${winner.name} gana el campeonato!`,
    driftVW()*.5,titleY+30*ui,driftFont(800,17),driftRgb(winner.color),"center",true
  );
  driftText(
    `${driftChamp.rounds.length} carreras · CPU ${driftCpuLevels[driftSave.cpuLevel].name.toLowerCase()}`,
    driftVW()*.5,titleY+52*ui,driftFont(600,11),"rgba(255,255,255,.7)","center"
  );
  driftDrawTable(rows,[
    {title:"PUESTO",at:.05,align:"center",text:(row,k)=>`${k+1}º`,color:driftPlaceColor},
    {title:"PILOTO",at:.15,align:"left",text:row=>row.name},
    // Puesto en cada carrera, en orden.
    {title:"CARRERAS",at:.52,align:"center",text:row=>row.places.join(" · "),color:()=>"rgba(255,255,255,.75)"},
    {title:"TIEMPO",at:.84,align:"right",text:row=>driftFormatTime(row.time).replace(/\.\d+$/,"")},
    {title:"PTS",at:.95,align:"right",text:row=>String(row.points),color:()=>"#ffd76a"}
  ],titleY+68*ui);
  driftDrawResultButtons();
}

function driftDrawPause(){
  ctx.fillStyle="rgba(5,8,18,.62)";
  ctx.fillRect(0,0,driftVW(),driftVH());
  driftText("PAUSA",driftVW()*.5,driftVH()*.3,driftFont(800,40),"#fff","center",true);
  driftText(driftTeam?"P / Esc continuar · R reiniciar · Q menú · M sonido":"P / Esc continuar · R reiniciar · Q menú · G fantasma · M sonido",driftVW()*.5,driftVH()*.3+40*driftUi(),driftFont(600,12),"rgba(255,255,255,.75)","center");
  const rects=driftButtonLayout(3);
  driftPauseActions().forEach((action,index)=>driftDrawButton(rects[index],driftActionLabels[action],index===0));
  if(!driftTeam)
    driftDrawGhostButton();
}

function driftDrawFinished(){
  const ui=driftUi();
  const race=driftRace;
  const index=race.index;
  ctx.fillStyle="rgba(5,8,18,.7)";
  ctx.fillRect(0,0,driftVW(),driftVH());
  driftText("¡META!",driftVW()*.5,driftVH()*.12,driftFont(800,40),"#fff","center",true);
  driftText(driftCircuits[index].name,driftVW()*.5,driftVH()*.12+34*ui,driftFont(700,14),"rgba(255,255,255,.8)","center");
  driftText(driftFormatTime(race.finishTime),driftVW()*.5,driftVH()*.27,driftFont(800,38),"#ffd76a","center",true);
  if(race.newRecord)
    driftText("¡NUEVO RÉCORD!",driftVW()*.5,driftVH()*.27+34*ui,driftFont(800,14),"#9bffcf","center",true);
  driftDrawMedals(driftVW()*.5-6*ui*2.6,driftVH()*.27+62*ui,race.medal,10*ui);
  driftText(
    race.medal?`Medalla de ${driftMedalNames[race.medal]}`:"Sin medalla: mejora el tiempo",
    driftVW()*.5,driftVH()*.27+90*ui,driftFont(700,13),
    race.medal?driftRgb(driftMedalColors[race.medal]):"rgba(255,255,255,.75)","center"
  );
  const par=driftCircuits[index].par;
  driftText(
    `Oro ${driftFormatTime(par[0])} · Plata ${driftFormatTime(par[1])} · Bronce ${driftFormatTime(par[2])}`,
    driftVW()*.5,driftVH()*.27+110*ui,driftFont(600,11),"rgba(255,255,255,.65)","center"
  );
  driftText(
    `Mejor vuelta ${driftFormatTime(race.bestLap)}${race.newLapRecord?" · ¡récord!":""}   ·   Derrape ${race.drift.banked} pts`,
    driftVW()*.5,driftVH()*.27+130*ui,driftFont(600,12),"rgba(255,255,255,.85)","center"
  );
  if(index+1===driftCircuits.length&&race.medal>0)
    driftText("¡Has completado todos los circuitos!",driftVW()*.5,driftVH()*.27+152*ui,driftFont(800,14),"#9bffcf","center",true);
  const actions=driftFinishedActions();
  const rects=driftButtonLayout(actions.length);
  actions.forEach((action,k)=>driftDrawButton(rects[k],driftActionLabels[action],k===0));
}

/* ---------- Puntero ---------- */

function startDriftPointer(x,y,pointerId,pointerType){
  driftEnsureAudio();
  if(pointerType==="touch")
    driftTouchMode=true;
  if(driftScreen==="welcome"){
    driftScreen="menu";
    driftBeep(620,.08,"triangle",.045);
    return;
  }
  if((driftScreen==="menu"||driftScreen==="paused")&&!driftTeam&&driftSave.players!==2&&(driftScreen==="paused"||driftSave.mode==="time")&&driftHit(driftGhostButtonRect(),x,y)){
    driftToggleGhost();
    return;
  }
  if(driftScreen==="menu"){
    if(driftHit(driftPlayersButtonRect(),x,y)){
      driftTogglePlayers();
      return;
    }
    const layout=driftMenuLayout();
    for(const player of ["p1","p2"]){
      if(player==="p2"&&driftSave.players!==2)
        continue;
      const rect=layout.models[player];
      const gap=2*driftUi();
      const start=rect.x+37*driftUi();
      const buttonWidth=(rect.x+rect.w-start-gap*(driftCarModels.length-1))/driftCarModels.length;
      for(let index=0;index<driftCarModels.length;index++){
        const button={x:start+index*(buttonWidth+gap),y:rect.y,w:buttonWidth,h:rect.h};
        if(driftHit(button,x,y)){
          driftSetModel(index,player);
          return;
        }
      }
    }
    if(driftSave.players===2){
      if(driftHit(layout.drives.p1,x,y)){
        driftSetDrive(driftSave.drive==="rwd"?"fwd":"rwd");
        return;
      }
      if(driftHit(layout.drives.p2,x,y)){
        driftSetDrive2();
        return;
      }
    }else{
      for(const key of ["rwd","fwd"])
        if(driftHit(layout.drives[key],x,y)){
          driftSetDrive(key);
          return;
        }
    }
    for(const mode of layout.modes)
      if(driftHit(mode,x,y)){
        driftSetMode(mode.key);
        return;
      }
    if(driftSave.mode!=="time"){
      if(driftHit(layout.options.level,x,y)){
        driftCycleCpuLevel();
        return;
      }
      if(driftSave.mode==="cpu")
        for(const [name,delta] of [["less",-1],["more",1]])
          if(driftHit(layout.options[name],x,y)){
            driftChangeCpuCount(delta);
            return;
          }
      if(driftSave.mode==="champ")
        for(const [name,delta] of [["less",-1],["more",1]])
          if(driftHit(layout.options[name],x,y)){
            driftChangeRaces(delta);
            return;
          }
      if(y>=layout.options.level.y&&y<=layout.options.level.y+layout.options.level.h&&x>=layout.garage.x&&x<=layout.garage.x+layout.garage.w)
        return;
    }
    for(const swatch of [
      ...layout.swatchesPrimary,...layout.swatchesSecondary,
      ...layout.swatchesP2Primary,...layout.swatchesP2Secondary
    ])
      if(Math.hypot(x-swatch.x,y-swatch.y)<=swatch.r+6){
        if(swatch.target==="secondary")
          driftSetSecondaryColor(swatch.i);
        else if(swatch.target==="p2primary")
          driftSetColor2(swatch.i);
        else if(swatch.target==="p2secondary")
          driftSetSecondaryColor2(swatch.i);
        else{
          driftPaintTarget="primary";
          driftSetColor(swatch.i);
        }
        return;
      }
    if(driftSelected>0&&driftHit(layout.arrows.left,x,y)){
      driftChooseCircuit(-1);
      return;
    }
    if(driftSelected<driftCircuits.length-1&&driftHit(layout.arrows.right,x,y)){
      driftChooseCircuit(1);
      return;
    }
    for(const card of layout.cards){
      if(!driftHit(card,x,y))
        continue;
      if(card.i===driftSelected)
        driftActivateSelection();
      else{
        driftSelected=card.i;
        driftStartDemo(card.i);
        driftBeep(440,.05,"triangle",.04);
      }
      return;
    }
    if(!driftHit(layout.garage,x,y)&&y<driftVH()*.6)
      driftChooseCircuit(x<driftVW()*.5?-1:1);
  }else if(driftScreen==="paused"){
    const rects=driftButtonLayout(3);
    driftPauseActions().forEach((action,index)=>{
      if(!driftHit(rects[index],x,y))
        return;
      if(action==="resume")
        driftSetPause();
      else if(action==="restart")
        driftStartRace(driftRace.index);
      else
        resetDriftGame();
    });
  }else if(driftScreen==="finished"||driftScreen==="champion"){
    if(performance.now()-driftScreenTime<500)
      return;
    const actions=driftFinishedActions();
    const rects=driftTeam?driftResultButtons(actions.length):driftButtonLayout(actions.length);
    const index=rects.findIndex(rect=>driftHit(rect,x,y));
    if(index>=0)
      driftFinishedAction(actions[index]);
  }else if(driftScreen==="racing"||driftScreen==="countdown"){
    if(!driftTouchMode&&pointerType!=="touch")
      return;
    if(driftHit(driftPauseButtonRect(),x,y)){
      driftSetPause();
      return;
    }
    for(const [name,rect] of Object.entries(driftTouchButtons())){
      if(driftHit(rect,x,y)){
        driftTouches.set(pointerId,name);
        break;
      }
    }
  }
}

function moveDriftPointer(x,y,pointerId){
  if(!driftTouches.has(pointerId))
    return;
  let found=null;
  for(const [name,rect] of Object.entries(driftTouchButtons()))
    if(driftHit(rect,x,y))
      found=name;
  if(found)
    driftTouches.set(pointerId,found);
  else
    driftTouches.delete(pointerId);
}

function stopDriftPointer(pointerId){
  driftTouches.delete(pointerId);
}

function driftEnsureListeners(){
  if(driftListenersReady||!driftOwnPointerEvents)
    return;
  if(typeof stage==="undefined"||!stage||!stage.addEventListener)
    return;
  driftListenersReady=true;
  const local=event=>{
    const rect=stage.getBoundingClientRect();
    return [
      (event.clientX-rect.left)*(driftVW()/(rect.width||1)),
      (event.clientY-rect.top)*(driftVH()/(rect.height||1))
    ];
  };
  stage.addEventListener("pointerdown",event=>{
    if(!driftIsActive())
      return;
    const [x,y]=local(event);
    startDriftPointer(x,y,event.pointerId,event.pointerType);
    try{
      stage.setPointerCapture(event.pointerId);
    }catch(error){
      // Algunos navegadores no permiten capturar este puntero.
    }
  });
  stage.addEventListener("pointermove",event=>{
    if(!driftIsActive())
      return;
    const [x,y]=local(event);
    moveDriftPointer(x,y,event.pointerId);
  });
  for(const name of ["pointerup","pointercancel"])
    stage.addEventListener(name,event=>stopDriftPointer(event.pointerId));
}

/* ---------- Dibujo principal ---------- */

// Pantalla dividida: vertical en horizontal, horizontal en vertical.
function driftVersusViews(){
  const w=W();
  const h=H();
  if(w>=h){
    const half=Math.floor(w/2);
    return [{x:0,y:0,w:half-1,h},{x:half+1,y:0,w:w-half-1,h}];
  }
  const half=Math.floor(h/2);
  return [{x:0,y:0,w,h:half-1},{x:0,y:half+1,w,h:h-half-1}];
}

function driftDrawVersus(seconds){
  const views=driftVersusViews();
  clear();
  for(let i=0;i<2;i++){
    driftBindPlayer(i);
    driftViewport=views[i];
    ctx.save();
    ctx.beginPath();
    ctx.rect(views[i].x,views[i].y,views[i].w,views[i].h);
    ctx.clip();
    ctx.translate(views[i].x,views[i].y);
    driftUpdateCamera(seconds);
    driftRenderWorld();
    driftDrawHud();
    ctx.restore();
  }
  driftViewport=null;
  driftBindPlayer(0);
  ctx.fillStyle="rgba(0,0,0,.85)";
  if(W()>=H())
    ctx.fillRect(views[0].w,0,views[1].x-views[0].w,H());
  else
    ctx.fillRect(0,views[0].h,W(),views[1].y-views[0].h);
  if(driftScreen==="paused")
    driftDrawPause();
  else if(driftScreen==="finished")
    driftDrawFieldResults();
  else if(driftScreen==="champion")
    driftDrawChampion();
}

function driftPollPause(){
  let pads=[];
  try{
    pads=navigator.getGamepads?Array.from(navigator.getGamepads()).filter(pad=>pad&&pad.connected):[];
  }catch(error){
    pads=[];
  }
  const pressed=pads.some(pad=>pad.buttons[9]&&pad.buttons[9].pressed);
  if(pressed&&!driftPadStart&&driftIsActive()&&(driftScreen==="racing"||driftScreen==="paused"))
    driftSetPause();
  driftPadStart=pressed;
}
let driftPadStart=false;

function drawDriftGame(dt){
  driftEnsureListeners();
  if(!driftCar||!driftTrack)
    resetDriftGame();
  driftLastDraw=performance.now();
  const seconds=Math.min(dt/60,.05);
  if(seconds>0)
    driftUpdate(seconds);
  driftPollPause();
  if(driftSplit()&&driftScreen!=="menu"){
    driftDrawVersus(seconds>0?seconds:.016);
    driftUpdateAudio(true);
    return;
  }
  driftUpdateCamera(seconds>0?seconds:.016);
  clear();
  driftRenderWorld();
  if(driftScreen==="welcome")
    driftDrawWelcome();
  else if(driftScreen==="menu")
    driftDrawMenu();
  else if(driftScreen==="champion")
    driftDrawChampion();
  else if(driftRace){
    if(!driftTeam||driftScreen!=="finished")
      driftDrawHud();
    if(driftScreen==="paused")
      driftDrawPause();
    else if(driftScreen==="finished")
      driftTeam?driftDrawFieldResults():driftDrawFinished();
  }
  driftUpdateAudio(true);
}
