/* Aventura contra la máquina: 10 niveles + un duelo final de capitanes. En el nivel N cada bando lleva N piratas (1 … 10).
   weapons: munición inicial de ambos bandos (Infinity = ilimitada); un 0 significa «solo aparece en cofres».
   skill 0..1 = puntería de la máquina (sube cada nivel).
   enemy.skins = [aspecto del capitán, aspecto de la tripulación]; enemy.captain = ajustes extra del capitán. */
MT.LEVELS = [
  { name: 'Motín en el puerto', map: 'port', skill: 0.15,
    story: 'Un grumete borracho te ha robado el botín. Dale una lección.',
    weapons: { urchin: Infinity, sable: Infinity, pearls: 1, shell: 0, rum: 0 },
    enemy: { skins: ['rookie', 'rookie'], captain: null } },
  { name: 'La isla de los huesos', map: 'island', skill: 0.27,
    story: 'Los muertos custodian la playa. Y no piensan descansar.',
    weapons: { urchin: Infinity, sable: Infinity, crab: 1, balloon: 1, shell: 0, bone: 0 },
    enemy: { skins: ['skeleton', 'skeleton'], captain: null } },
  { name: 'Casacas del rey', map: 'warship', skill: 0.38,
    story: 'La marina te ha encontrado. Su pólvora está a la vista: aprovéchala.',
    weapons: { urchin: Infinity, sable: Infinity, blunderbuss: 2, cannon: 1, thunder: 1, shell: 0, anvil: 0, broadside: 0 },
    enemy: { skins: ['navy', 'navy'], captain: null } },
  { name: 'Las profundidades', map: 'cave', skill: 0.5,
    story: 'En la cueva viven los ahogados. Cuidado con el fuego fatuo.',
    weapons: { urchin: Infinity, sable: Infinity, jelly: 2, lantern: 2, crab: 1, balloon: 1, rum: 0, shell: 0 },
    enemy: { skins: ['ghost', 'ghost'], captain: null } },
  { name: 'Furia volcánica', map: 'volcano', skill: 0.6,
    story: 'Los hombres de ceniza no fallan fácilmente.',
    weapons: { urchin: Infinity, sable: Infinity, lantern: 2, dynamite: 2, balloon: 1, rum: 0, bolt: 0, anvil: 0, lavabomb: 0 },
    enemy: { skins: ['ember', 'ember'], captain: null } },
  { name: 'El pantano maldito', map: 'swamp', skill: 0.69,
    story: 'Los brujos del pantano lanzan maleficios y arpones envenenados.',
    weapons: { urchin: Infinity, sable: Infinity, harpoon: 2, jelly: 2, crab: 1, rum: 1, shell: 0, bolt: 0 },
    enemy: { skins: ['voodoo', 'voodoo'], captain: null } },
  { name: 'El faro de los contrabandistas', map: 'lighthouse', skill: 0.77,
    story: 'Su faro atrae barcos a las rocas. Hoy atraerá algo peor.',
    weapons: { urchin: Infinity, sable: Infinity, cannon: 2, dynamite: 2, pearls: 2, thunder: 1, balloon: 1, anvil: 0, bolt: 0, rum: 0 },
    enemy: { skins: ['smuggler', 'smuggler'], captain: null } },
  { name: 'Cementerio de barcos', map: 'graveyard', skill: 0.84,
    story: 'Cascos hundidos y tripulaciones malditas que no olvidan.',
    weapons: { urchin: Infinity, lantern: 2, harpoon: 2, crab: 1, sable: Infinity, skull: 0, bolt: 0, rum: 0, shell: 0 },
    ally: ['bones', 'bones'], enemy: { skins: ['skeleton', 'skeleton'], captain: null } },
  { name: 'Fortaleza del almirante', map: 'fortress', skill: 0.91,
    story: 'El almirante dorado y su guardia. Aquí no se perdona un fallo.',
    weapons: { urchin: Infinity, sable: Infinity, cannon: 2, dynamite: 2, thunder: 1, blunderbuss: 2, balloon: 1, rum: 1, anvil: 0, bolt: 0 },
    enemy: { skins: ['admiral', 'navy'], captain: { hp: 220 } } },
  { name: 'El señor del Kraken', map: 'kraken', skill: 0.97,
    story: 'El jefe final: Barbanegra del Abismo, enorme, pesado y casi imparable.',
    weapons: { urchin: Infinity, sable: Infinity, cannon: 2, harpoon: 2, dynamite: 2, thunder: 1, jelly: 1, balloon: 1, rum: 1, tentacle: 0, anvil: 0, bolt: 0 },
    enemy: { skins: ['boss', 'ghost'], captain: { hp: 360, scale: 1.55 } } },
  // Se desbloquea al superar los diez niveles: tu capitán solo contra los diez capitanes enemigos.
  { name: 'Duelo de capitanes', map: 'arena', skill: 0.8, special: 'captains',
    story: 'Tu capitán, solo, contra los diez capitanes de los siete mares. Llevas una de cada arma y erizos infinitos; cada capitán enemigo solo tiene un arma, la típica de su isla.',
    // cada capitán enemigo solo usa un arma, típica de su isla (nunca el tentáculo, el rayo ni el yunque)
    captainWeapons: ['pearls', 'bone', 'broadside', 'jelly', 'lavabomb', 'harpoon', 'cannon', 'skull', 'blunderbuss', 'dynamite'],
    enemy: { skins: ['rookie', 'rookie'], captain: null } },
];

/* Armas del modo para dos jugadores */
MT.VERSUS_WEAPONS = { urchin: Infinity, sable: Infinity, blunderbuss: 2, shell: 1, pearls: 2, jelly: 1, thunder: 1, crab: 1, lantern: 1,
  cannon: 1, dynamite: 1, harpoon: 1, balloon: 1, rum: 1, anvil: 0, bolt: 0 };
