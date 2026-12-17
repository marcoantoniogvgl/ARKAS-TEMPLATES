# Pirate King — versión 13

Abre `index.html` en un navegador moderno. Necesita internet (Phaser 3.80.1 desde jsDelivr).

## Controles
| Acción | Control |
|---|---|
| Elegir pirata y abrir su menú | clic sobre él |
| Saltar / atacar | elegir en el menú, arrastrar y soltar (yunque y pelícano: clic en el objetivo; escudo: clic en tu pirata) |
| Cancelar | soltar sobre el pirata, clic derecho, Esc o botón «Cancelar» |
| Mirar / zoom / ver todo | arrastrar el fondo o WASD / rueda / V |
| Globo bomba | se arrastra como un lanzamiento (más arrastre = más altura); luego cae despacio y A/D o ← → lo desvían; Espacio o «Soltar» lanza el barril |
| Rayo | clic en el punto donde caerá (daño en área) |
| Recentrar cámara | C (la cámara respeta tu zoom y posición) |
| Fin de turno / pausa y menú | botón o Intro / P o Esc |

No hay límite de tiempo por turno. Un salto por turno (sin límite de saltos en la partida). Cada bando: un capitán (grande, pesado, casi no se mueve) y tripulación. Aventura: 10 niveles, 10 bandas, de 1 a 10 piratas por bando según el nivel (se puede borrar el progreso desde la pantalla de aventura); dos jugadores: 1–10 (5 por defecto). El mapa del mundo elige destino y el barco navega hasta él.

## Dónde tocar
`js/data/maps.js` mapas · `js/data/levels.js` niveles y armas permitidas ·
`js/weapons/registry.js` armas · `js/config.js` equilibrio, salto y zoom · `js/ai/AI.js` máquina ·
`js/entities/Pirate.js` anclaje al suelo · `js/systems/art.js` y `scenery.js` gráficos.

## Pendiente
Sonido y música, más clases (ingeniero, tramposo), supervivencia, inventario individual,
personalización, logros, animaciones más ricas y control táctil completo.

## Pruebas
`node tests/smoke.js` usa `tests/fake-phaser.js`, un sustituto simplificado: valida las reglas,
no la física real de Matter.js. Tarda alrededor de minuto y medio.


## Novedades v7
- Menos armas (sin cometa ni racimo). Yunque y rayo solo salen de cofres; cada nivel con arma única de cofre (hueso, andanada, bomba de lava, calavera, tentáculo del Kraken).
- El menú de armas muestra en gris las que aún no tienes.
- Duelo de capitanes al superar los 10 niveles.
- Mapas de los últimos niveles más amplios; mapa del mundo renovado; «Cómo se juega» lista todas las armas.

## Novedades v8
- Fondo del volcán nuevo (volcán grande con ríos de lava, columna de ceniza, basalto con grietas incandescentes, agujas de obsidiana).
- Bomba de lava: estallido rojo y charco de lava en el suelo.
- Cascada de la isla: nace bajo la cresta de la montaña.
- Tentáculo del Kraken: emerge del agua, golpea y vuelve a sumergirse.

## Novedades v9
- Volcán sin aro en el cráter. Tentáculo con aviso (agua hirviendo y marca), sube hasta lo alto, daña a quien toca y empuja arriba.
- Kraken con brazos animados y manto que respira; medusas nadando en el mar.
- Duelo de capitanes con más cofres; los capitanes se empujan algo más.

## Novedades v10
- Nombre actual: Pirate King.
- Cascada difuminada y del color del agua del mapa.
- Pantano, faro, cementerio, fortaleza e isla de los capitanes tienen fondo propio y animaciones propias (luciérnagas, haz del faro, fuegos fatuos, banderas, antorchas).
- Andanada: tres bolas de cañón sueltas (antes cada una se veía como un trío).
- El capitán salta un poco más.

## Novedades v13
- Fondos: puerto y faro con haces de luz que se desvanecen sin corte; sin rayos sueltos; cueva nueva con calavera gigante de piedra en ruinas; volcán sin aros; banderas en las puntas de las torres de la fortaleza; Kraken sin medusas ni tentáculos oscuros, mar opaco y brazos más bajos; coliseo de la isla de los capitanes rehecho.
- Cementerio de barcos: los piratas (ambos bandos) son esqueletos vivientes.
- Armas: sables infinitos (menos daño, casi sin empuje); el tentáculo pega más y es más ancho; los capitanes se empujan algo más.

## Novedades v12
- Animación de derrota nueva: destello rojo, barco que se hunde entre humo y restos, burbujas, mar que sube y bandera pirata que cae.
- Mapas: cada isla tiene su propio tipo de suelo (barro, acantilado, hueso, castillo, mármol, cristal, basalto, arrecife) y más adornos; el agua tiene espuma y reflejos.
- Duelo de capitanes: el cofre de arriba a la izquierda ya se alcanza, y cada capitán enemigo solo usa un arma típica de su isla (sin tentáculo, rayo ni yunque).

## Novedades v11
- Sonido sintetizado (efectos y música) con botón de silencio y ajustes (sonido, música, calidad).
- Muerte súbita desde el turno 44: la marea hiere a todos, así que toda partida termina.
- Consejos en la primera partida; viento con flechas; turno más claro.
- Interfaz renovada con hover propio en cada tipo de botón.
