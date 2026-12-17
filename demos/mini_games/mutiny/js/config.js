/* Configuración global. Velocidades en píxeles por paso físico (1/60 s). */
window.MT = window.MT || {};

MT.CONFIG = {
  viewW: 1280, viewH: 680,     // tamaño del lienzo
  width: 1600, height: 900,    // tamaño del mundo
  waterY: 840,
  stepMs: 1000 / 60,
  gravity: 0.001 * (1000 / 60) * (1000 / 60), // igual que Matter con gravity.y = 1
  suddenTurn: 44,              // desde aquí cada turno la marea de la muerte súbita hiere a todos
  settleSteps: 30,
  settleTimeoutSteps: 480,     // el turno siempre termina
  maxBodySpeed: 18,            // evita atravesar plataformas
  minThrow: 3, maxThrow: 15.5,
  dragForMaxPower: 130,        // píxeles del mundo
  previewSteps: 40,
  fallDamageSpeed: 12,         // por encima del salto más potente
  fallDamagePerUnit: 6,
  zoom: 2, minZoom: 0.8, maxZoom: 3,
  cancelRadius: 22,            // soltar el arrastre aquí cancela
  aiTurnLimit: 900,            // la máquina nunca tarda más (pasos)
};

/* jump: velocidad del salto (un salto por turno, infinitos turnos) · size: escala del cuerpo · mass: peso
   (el capitán, más grande, casi no se mueve) · strength: multiplica lanzamientos */
MT.CLASSES = {
  captain: { label: 'Capitán',     hp: 160, jump: 9.0, jumps: 1, strength: 1.10, resistance: 0.15, mass: 14, size: 1.3, perk: 'Grande, duro y pesado' },
  crew:    { label: 'Tripulación', hp: 80,  jump: 9.4, jumps: 1, strength: 1.00, resistance: 0.00, mass: 3,  size: 1,   perk: 'Ágil y ligero' },
};

MT.TEAM_COLORS = ['#e63946', '#3a86ff'];
