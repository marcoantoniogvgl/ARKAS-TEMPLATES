/* ===== mundos y niveles: símbolos =====
 . vacío  # suelo  W bloque (se puede rodar por encima)  G bloque con diamante encima
 S salida  H hoyo  * diamante  I hielo  A arena movediza (3 s)  M miel
 < > ^ v cintas eléctricas  B rebotador  C suelo agrietado (2 s)  P Q portales (de dos en dos)
 J muelle  T turbo  X pinchos  F lava  K botón  D puerta
 1 2 3 4 rampas que suben hacia el este, oeste, norte, sur (llevan a un bloque) */
const MUNDOS=[
 {n:'Pradera',gem:['#c9ffd8','#3de06a','#168a3e']},
 {n:'Playa',gem:['#ffd6e8','#ff7ab0','#b83a73']},
 {n:'Glaciar',gem:['#dcfdff','#7af7ff','#2a9ab8']},
 {n:'Desierto',gem:['#ffe6a8','#ffb02e','#b86a10']},
 {n:'Selva',gem:['#e6d2ff','#b57cff','#6a35b8']},
 {n:'Volcán',gem:['#ffc0c6','#ff4757','#a01426']},
 {n:'Fábrica',gem:['#cfe0ff','#4d8dff','#1f4bb8']},
 {n:'Cosmos',gem:['#ffffff','#e6e6ff','#8a8ad0']},
 {n:'Cielo',gem:['#fff6b8','#ffe14d','#c79a10']}
];
const MAPAS=MUNDOS.map(m=>({...m,niveles:[]}));
function L(mp,n,m,v){const f=m.split('/');while(f.length<9)f.push('');
  MAPAS[mp].niveles.push({n,par:3,C:13,F:9,v:v||[0,0],m:f.map(r=>r.padEnd(13,'.'))})}
let MACRO=null;const MACROS=[];
function LM(n,m,v){const f=m.split('/'),C=Math.max(...f.map(r=>r.length));
  const o={n,par:8,C,F:f.length,v:v||[0,0],m:f.map(r=>r.padEnd(C,'.'))};MACROS.push(o);MACRO=MACROS[0]}

// ---- Pradera ----
L(0,"Primer vuelo","/.####.*.####/.#S#######H#/.###########/.####...####");
L(0,"La pasarela","///.###.....###/.#S#1WGWWXH#/.###.....X##////");
L(0,"Brisa","//.###########/.#S####W##H#/.#####*W####/.######W####////",[0,1]);
L(0,"Pinball",".WWWWWWWWWWW/.W####*####W/.W##B###B##W/.W####B####W/.WS#B###B#HW/.W####B####W/.W##B###B##W/.W#########W/.WWWW...WWWW");
L(0,"La torre","/.###########/.#########H#/.####WWW####/.####WGW####/.####W3W####/.#S#########/.###########");
L(0,"Zigzag",".WWWWWWWWWWW/.S###W#####W/.####W##*##W/.####W##W##W/.##W####W##W/.##W####W###/.##WWWWWW###/.#########H#/.###########",[.6,0]);
L(0,"Doble loma","/////.###.....###/.#S#1WWGW2###/.###.....#WH////",[0,-.8]);
L(0,"Prado de gomas","//.###########/.#S####BW###/.####1WGW####/.#######W###/.####B##W#H#/.#######W###//");
L(0,"Cañada ventosa","//.####/.#S##/...####/....#*W#/.....#W###/......W###H#//",[.8,.5]);
L(0,"Gran loma","/.###########/.#S#########/.#####WWWW###/.####1WGWW2##/.#####WWWW###/.####B####H#/.###########",[-.6,.4]);
// ---- Playa ----
L(1,"Bañistas","/.###########/.#S###AAA#H#/.#####A*A####/.###########");
L(1,"Muelle","///.#####...##*#/.#S#WJ...##H#/.###W#...####////");
L(1,"Marea","/.###########/.#S#########/.AAAA*AAAAAA/.#########H#/.###########",[0,.7]);
L(1,"Salto doble","///.###..#*#..##/.#SJ..##J..XH/.###..###..X#////");
L(1,"Castillo de arena","///.###########/.#S#1WGW2#WH#/.AAAAXAAAAWA/.####X####W#////",[0,.6]);
L(1,"Boya","//.###########/.#S###W#####/.#####WAA####/.####AWHAA#*#/.#####WAA####/.#####W#####//");
L(1,"Trampolín","///.##W....WWW##/.#SWJ...WGW#H/.###....WWW##////");
L(1,"Islas de arena","//.###A###A####/.#S#A#*#A##H#/.###A###A####",[.8,0]);
L(1,"Laberinto de conchas",".WWWWWWWWWWW/.WS##AAA###W/.W####WWW##W/.W##*##W####W/.WWWW##W##AAW/.W#####W####W/.W##AA##W##HW/.W#########W/.WWWWWWWWWWW",[0,-.6]);
L(1,"El gran chapuzón","///.###...WWW#WH/.###...WWW#W#/.#SJ...WGW2##/.###...WWW#W#////",[-.6,0]);

// ---- Glaciar ----
L(2,"Primer hielo","//.WWWWWWWWWWW/.W#S#IIWIWWW/.W###IIWIIIW/.WIIIIWIII*W/.WIIIIIIWIHW/.WWWWWWWWWWW//");
L(2,"Puente de cristal","///.###.....###/.#S#CC*CCWH#/.###.....W##////");
L(2,"Deshielo","//.WWWWWWWWWWW/.W#S###IIIIW/.WIIIIIIWIXW/.W#*IXIWWIIW/.WIIIIWWIH#W/.WWWWWWWWWWW//",[-1,.4]);
L(2,"Rampa de hielo","////.###.....IIII/.#S#1WGWW2#WH/.###.....IWWI////",[-.5,0]);
L(2,"Doble puente","//.III.....III/.ISICCC*CXIHI/.III.....XII/.III.....XII////".replace("/.ISI.....IHI","/.ISICCC*CCIHI"),[0,.6]);
L(2,"Cueva helada",".WWWWWWWWWWW/.WS#IIWIIIIW/.W#IIIWIIWIW/.WIIWIIIIWIW/.WIIWWWWIIIW/.W*IIIIIIIWW/.WWWWWWWIIHW/.WIIIIIIIIIW/.WWWWWWWWWWW");
L(2,"Resbalón","///.#SIIIWIIIIH#/.##IIIII*III#/////",[0,.8]);
L(2,"Pista de grietas","/.###########/.#S#CCCCCCC#/.###.......C/.WWW......*C/.#H#CCCCCCC#/.###########");
L(2,"Mirador helado","/.IIIIIIIIIII/.I#S#IIIIIII/.IIIIIWWWIII/.IIII1WGWIHI/.IIIIIWWWIII/.IIIIIIIIIII",[.5,-.4]);
L(2,"Gran glaciar","/.WWWWWWWWWWW/.W#S#IWI#CCCW/.W###IWI#.#IW/.WIII1WGW2IIW/.WIIIIWIIIIHW/.WWWWWWWWWWW///".replace("/.WWWW","/.WWWW"),[-.4,.3]);
// ---- Desierto ----
L(3,"Dunas","/.####AAAA###/.#S##AAAA###/.####AA*A###/.......AAAA/.###AAAAAAA/.#H#AAAA###/.###AAAA###");
L(3,"Cactus","/.###########/.#S##X###X##/.####X#*#X##/.##X###X####/.##X###X##H#/.######X####/.###########");
L(3,"Espejismo","///.###XXX##*##/.#SWJXXX##H#/.##WXXX#####////");
L(3,"Tormenta de arena","/.###########/.#S#####X###/.#####X#####/.####X###*###/.##########H#/.###########",[1.2,.8]);
L(3,"Pirámide","/.###########/.#S#########/.####WWW####/.####WGW####/.####W3W####/.####X######/.###X######H/.###########");
L(3,"El pozo","//.###########/.#S###W#####/.#####WAA####/.####AWHAA*##/.#####WAA####/.#####W#####//",[0,.5]);
L(3,"Cañón de púas","//.###*#######/.#SWJ.XXX.#H#/.##W########/////");
L(3,"Camino de huesos","/.###########/.#S#AAAAAAA#/.###X###X###/.###X*##X###/.#AAAAAAA#H#/.###########",[.5,0]);
L(3,"Dunas altas","/.###########/.#S#########/.####WWWW####/.###1WGWW2###/.####WWWW####/.####A#####H/.###########",[.7,0]);
L(3,"Gran desierto","//.###########/.#SWJXX..####/.##W.XX.##*H/.###1WGW2####/.##W##AAA####/.##W########//".replace("###H/","##*H/"),[.9,-.3]);

// ---- Selva ----
L(4,"Sendero","/.###########/.#S###MM####/.####MMMM#H#/.#####MM*###/.###########");
L(4,"Portales","///.####...###*#/.#S#P...PWH#/.####...#W##////");
L(4,"Rebotes con miel","/.###########/.#S#B#MMM###/.####B#MMM#H#/.#####B*####/.###########");
L(4,"Tronco hueco","/.#S#########/.####WWW#####/.###1WGW2MMH#/.####WWW#####/.###########");
L(4,"Dos portales","///.###..#*#..##/.#SP..PQ..QWH/.###..###..W#////");
L(4,"Liana","//.###B###B###/.#S#1WXGW2#H#/.###B#X#B###/////");
L(4,"Selva espesa",".WWWWWWWWWWW/.WS##W#####W/.W####W#MM#W/.W##*#W#MM#W/.W#####W####W/.W#WWWWW##HW/.W###MM####W/.W#########W/.WWWWWWWWWWW");
L(4,"Salto del mono","///.##W....####*/.#SWJ...P#P#H/.###....#####////");
L(4,"Templo","/.#S#MMMM####/.#####B#####/.####WWW##H#/.####WGW####/.####W3W####/.###M#MM####");
L(4,"Gran selva","/.###########/.#S#B###MM###/.####1WGW2###/.###P#####P#H/.###MMMM#####/.###########",[.4,0]);
// ---- Volcán ----
L(5,"Cráter","/.###########/.#S##FFF####/.####FFF#*##/.#########H#/.###########");
L(5,"Puente de ceniza","////.###FFFFF###/.#S#CW*CC#H#/.###FWFFF###////");
L(5,"Turbo","/.###########/.#S#T####FF##/.######FF####/.#####*###H#/.###########",[.5,0]);
L(5,"Géiser","///.###FFF####*/.#SWJFFF##H#/.##WFFF#####////");
L(5,"Corriente de lava","/.###########/.#S#########/.####FFFFF###/.###*#####H##/.###########",[1.2,.5]);
L(5,"Escalera ardiente","///.###FFFFFF###/.#S#1WGXW2#H#/.###FFFXFF###////");
L(5,"Fumarola","/.###########/.#S#CCCCC####/.###F#F#F####/.#*#CCCCC#H##/.###########");
L(5,"Piedras de fuego","///.####FFF##.##/.#SWJFFF#J.*H/.##W#FFF##.##////");
L(5,"Chimenea","/.#S#T#######/.#####WWW####/.####1WGW#H##/.#####WWW####/.###########");
L(5,"Gran volcán","/.###########/.#S#FFFFFFF#./.###CCC*CCC#H/.###FFFFFFF#.",[-.8,.5]);


// ---- Fábrica ----
L(6,"Primera cinta","//.###########/.#S#>>>W>>#H#/.#####*W####/.######W####////");
L(6,"Soldadora","///.###.....###/.#S#1WGW2>WH#/.###.....#W#////");
L(6,"Almacén","///.###.....##*/.#SW>P...P>>H/.##W.....###////");
L(6,"Cintas locas","/.........WWW/.####>>>>###W/.#S##....#v#W/.####....#v#W/.........#v#W/.####....#v#W/.#H#*<X<<<##W/.####<X<<###W/.........WWW");
L(6,"Interruptor",".WWWWWWWWWWW/.W####W####W/.W#S##W##H#W/.W####D####W/.W####W####W/.W####WWWWWW/.W##K##*###/.W#########");
L(6,"Turbo","/.###########/.#S#TAAAAA*#/.####AAAAA##/..........##/.###......##/.#H#AAAAAT##/.###AAAAA###");
L(6,"Prensa","/.###>>>###/.#S#>>>#K#WW/.###...###W/.......vvv/.###...###W/.#H#D<<<*#W/.###D<<<###W/....WWWWWWW");
L(6,"Doble cerrojo",".WWWWWWWWWWW/.WS##W##K##W/.W###W#####W/.W###TT##W#W/.WWWWWWWWW#W/.W#*#D####vW/.W#H#D<<<<<W/.W###D#####W/.WWWWWWWWWWW");
L(6,"Cadena de montaje","/.###>>>>###W/.#S#....#v#W/.###....#v#W/.WWW....#v#/.#*#<<<<<##W/.#v#....####/.##>>>>>>#H#/.###....####");
L(6,"Gran fábrica","/.#S#########/.####>>>>>>##/.####WWW####/.###1WGW2####/.####WWW##H##/.###<<<<<<###");
// ---- Cosmos ----
L(7,"Despegue","///.##W....#####/.#SWJ...#*#H#/.###....#####////");
L(7,"Agujeros de gusano","/###..###/#S#..#P#/#P#..##Q//.....###..###/.....#Q#*##H#/.....###..###");
L(7,"Asteroides","//.###..B..###/.#S#######*#/.WW#..W..WWW/..#.......#/.###..#..###/.#H###B###B#/.###..#..###/");
L(7,"Gravedad cero","WWWWWW.WWWWWW/WIIII..IIIIIW/WSIIJ..IIXIIW/WIIII..II*IIW/WWWWWWWWWIIIW/WIIII..IIIIIW/WHIII..JIIIIW/WIIII..IIIIIW/WWWWWW.WWWWWW");
L(7,"Estación espacial","/.WWWWW.WWWWW/.WS#WW.W#K#W/.W##J..###WW/.W###W.W###W/.WWWWW.WWvWW/.....W.WWvWW/.....W.WWvW/.WH*D<<<<<#W/.W##D#.##WWW");
L(7,"Órbita","//.###########/.#S#T#W###X#/.####*W#####/.#####WT###H/.#####W#####///",[1,0]);
L(7,"Cometa","/.WWWWWWWWWWW/.WS#TIXIIIIXW/.W#IIIIWIIIIW/.WI*IIWIIXIIW/.WIIIIIIXIHIW/.WWWWWWWWWWW///",[-1.2,.6]);
L(7,"Satélite","//.###########/.#SWP#####P#H/.##W#1WGW2###/.##W########////");
L(7,"Nebulosa","/.###########/.#S#B#AAA###/.####C*C#B#H/.###B#AAA###/.###########");
L(7,"Gran final","///.###.......##/.#SWJ..WWW###/.##W...WGW2#H/.##W...WWW###///");

// ---- Cielo ----
L(8,"Nube zigzag","//.#S#########/.WWWWWWWWW#W/.##########*#/.WWW#WWWWWWW/.#########H#///");
L(8,"Hielo de altura","//.#S#########/.####IIIX###/.####IIIX*##/.WW#WWWWWWWW/.#######X#H#///",[-.3,0]);
L(8,"Salto de nube","////.#SWW...####/.##WWJ..###X/.####...##*X/.##WW...###X/.##WW####H#X///");
L(8,"Algodón rebotón","////.#SX##W#####/.##XB#W#BW##/.##X##W##W#*#/.##XB###BW##/.##X##W##WH#///");
L(8,"Portales altos","///.#S#X...##*##/.#XXX...XXXXX/.####P.Q##P##/.###X...Q####/.###X#####H#///");
L(8,"Suelo de papel","//.#S#CCCCCCC#/.####CCCCCCC#/.####CC*CCCC#/.WWW#WWWWWWWW/.#########H#///");
L(8,"Aguijones","//.#S#########/.WWWWWWW#WWW/.####X###X*##/.##X###X####/.#########H#///");
L(8,"Vendaval","//.#S##..######/.####..#W####/.####..#W#*##/.####..#W####/.#######W#H#///",[0,.5]);
L(8,"Torre dorada","//.#SX########/.##X#WWW####/.###1WGW2###/.##X#WWW####/.##X######H#///");
L(8,"Gran cielo","//.#S###...####/.##X#J..P#*##/.##XB...#####/.##X#.....W##/.#WXP######H#///",[.3,.3]);

LM("Macronivel Mini Golf","//.#####......#####...###A######/.#S###1WWGW2####J...###A######/.#####......#####...###A######/...........................###/...#######.....IIIIIIIII######/...#######CC*CCIIIIWIIII######/...#######.....IIIIIIIII######/...###/...#######FFFFFFF####WWW#######X#####/...#######CCCCCCC#T##>>>######PX#P#H#/...#######FFFFFFF####WWW#######X#####////////",[.3,0]);
LM("Macronivel Final","//.#####......#####...####X#####/.#S###1WWGW2####J...##B##B####/.#####......#####...####X#####/...........................###/...#######CCCCCMMMIIIMMM######/...#######CC*CCMMMIIIMMM######/...#######CCCCCMMMIIIMMM######/...###/...#######FFFFFFF####WWW#######X#####/...#######CCCCCCC#T##>>>######PX#P#H#/...#######FFFFFFF####WWW#######X#####////////",[-.2,.1]);

const NIVELES=MAPAS.flatMap(m=>m.niveles);
const TODOS=[...NIVELES,...MACROS];

