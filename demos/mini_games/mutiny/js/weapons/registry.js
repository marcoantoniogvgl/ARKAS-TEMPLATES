/* Armas como datos. Para añadir una, registra aquí otra definición y su dibujo en art.weapon(id).
   aim:  'drag' (arrastrar y soltar) · 'target' (clic en un punto) · 'self' (clic en el propio pirata)
   mode: 'fuse' mecha · 'impact' al tocar · 'contact' rebota hasta tocar a alguien · 'pellet' corto alcance
         'mine' trampa · 'fire' deja llamas · 'melee' golpe cuerpo a cuerpo · 'shield' protección · 'heal' cura · 'fly' globo · unique: arma exclusiva de un nivel (solo en cofres) */
MT.BARREL = { damage: 38, radius: 85, force: 11 };

MT.weapons = {
  list: {},
  register(def) { this.list[def.id] = def; },
  get(id) { return this.list[id]; },
  ids() { return Object.keys(this.list); },
};
[
  { id:'urchin', name:'Erizo de pólvora', aim:'drag', mode:'fuse', fuseSteps:180, damage:46, radius:90, force:11,
    size:8, bounce:0.35, speedMul:1, frictionAir:0.004, loot:0, help:'Rebota y estalla a los 3 s' },
  { id:'sable', name:'Sable de abordaje', aim:'drag', mode:'melee', damage:30, range:56, force:3, loot:0,
    help:'Infinita. Corto alcance: tajo flojo, casi sin empuje' },
  { id:'blunderbuss', name:'Trabuco de sal', aim:'drag', mode:'pellet', count:7, spread:0.09, damage:9, radius:24, force:4,
    size:3, bounce:0, speed:13, life:18, speedMul:1, frictionAir:0.004, loot:2, help:'Corto alcance: abanico de perdigones' },
  { id:'shell', name:'Escudo de nácar', aim:'self', mode:'shield', absorb:70, loot:2, help:'Absorbe daño hasta tu próximo turno' },
  { id:'pearls', name:'Metralla de perlas', aim:'drag', mode:'impact', count:6, spread:0.07, damage:12, radius:34, force:4,
    size:4, bounce:0, speedMul:1.05, frictionAir:0.004, loot:3, help:'Ráfaga de seis perlas' },
  { id:'jelly', name:'Medusa saltarina', aim:'drag', mode:'contact', damage:44, radius:68, force:10,
    size:8, bounce:0.85, life:300, speedMul:0.8, frictionAir:0.004, loot:2, help:'Bota hasta tocar a alguien' },
  { id:'thunder', name:'Trueno rojo', aim:'drag', mode:'fuse', fuseSteps:240, damage:75, radius:145, force:15,
    size:8, bounce:0.12, speedMul:0.78, frictionAir:0.006, loot:2, help:'Explosión enorme tras 4 s' },
  { id:'crab', name:'Cangrejo trampa', aim:'drag', mode:'mine', damage:48, radius:75, force:12,
    size:8, bounce:0.05, speedMul:0.7, frictionAir:0.01, loot:2, help:'Espera a que alguien se acerque' },
  { id:'lantern', name:'Farol maldito', aim:'drag', mode:'fire', damage:16, radius:60, force:3, burn:14, burnTurns:3,
    size:7, bounce:0, speedMul:0.95, frictionAir:0.004, loot:2, help:'Deja un fuego que quema' },
  { id:'balloon', name:'Globo de pólvora', aim:'drag', mode:'fly', damage:58, radius:92, force:12, fuel:700,
    size:10, bounce:0, speedMul:1, frictionAir:0.002, loot:1, speedMul:1, help:'Arrastra para elegir altura y dirección del lanzamiento; luego cae despacio y lo desvías con A / D' },
  { id:'anvil', name:'Yunque del cielo', aim:'target', mode:'impact', kind:'drop', damage:110, radius:72, force:12,
    size:11, bounce:0, speedMul:1, frictionAir:0.002, loot:2, help:'Cae donde hagas clic: golpea muy fuerte' },
  { id:'bolt', name:'Rayo de tormenta', aim:'target', mode:'impact', kind:'bolt', damage:70, radius:115, force:13,
    size:5, bounce:0, speedMul:1, frictionAir:0.002, loot:1, help:'Un rayo cae donde hagas clic y daña en área' },
  { id:'cannon', name:'Bala de cañón', aim:'drag', mode:'impact', damage:58, radius:62, force:14,
    size:8, bounce:0, speedMul:1.4, frictionAir:0.0004, loot:2, help:'Tiro tenso y potente, estalla al tocar' },
  { id:'dynamite', name:'Dinamita', aim:'drag', mode:'fuse', fuseSteps:110, damage:58, radius:105, force:13,
    size:7, bounce:0.25, speedMul:0.95, frictionAir:0.004, loot:2, help:'Mecha corta: estalla a los 2 s' },
  { id:'harpoon', name:'Arpón', aim:'drag', mode:'impact', damage:26, radius:34, force:22,
    size:4, bounce:0, speedMul:1.3, frictionAir:0.0006, loot:2, help:'Poco daño pero empuja muchísimo' },
  { id:'bone', name:'Hueso rebotón', aim:'drag', mode:'fuse', fuseSteps:150, damage:44, radius:72, force:10, unique:true,
    size:6, bounce:0.8, speedMul:1, frictionAir:0.003, loot:2, help:'Único de la isla: rebota como loco y estalla' },
  { id:'broadside', name:'Andanada', aim:'drag', mode:'impact', count:3, spread:0.11, damage:30, radius:50, force:10, unique:true,
    size:6, bounce:0, speedMul:1.4, frictionAir:0.0005, loot:1, help:'Único del barco de guerra: tres cañonazos en fila' },
  { id:'lavabomb', name:'Bomba de lava', aim:'drag', mode:'fire', lava:true, damage:30, radius:92, force:6, burn:18, burnTurns:4, unique:true,
    size:8, bounce:0, speedMul:0.95, frictionAir:0.004, loot:1, help:'Único del volcán: charco de lava que quema mucho' },
  { id:'skull', name:'Calavera rodante', aim:'drag', mode:'fuse', fuseSteps:140, damage:58, radius:98, force:13, unique:true,
    size:8, bounce:0.88, speedMul:0.95, frictionAir:0.003, loot:1, help:'Único del cementerio: rebota mucho y estalla' },
  { id:'tentacle', name:'Tentáculo del Kraken', aim:'target', mode:'impact', kind:'tentacle', damage:46, radius:125, force:27, unique:true,
    size:5, bounce:0, speedMul:1, frictionAir:0.002, loot:1, help:'Único del Kraken: un tentáculo emerge, golpea y empuja' },
  { id:'rum', name:'Ron curativo', aim:'self', mode:'heal', heal:45, loot:2, help:'Recupera 45 de vida a un pirata' },
].forEach((d) => MT.weapons.register(d));
