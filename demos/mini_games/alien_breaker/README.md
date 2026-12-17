# Alien Breaker

Primera versión jugable de un juego 2D de rescate alienígena, inspirado en la mecánica de cortar hielo.

## Archivos

- `index.html`: estructura de la página y la interfaz.
- `styles.css`: diseño adaptable, paneles, menús y botones.
- `game.js`: niveles, motor físico, cortes, objetivos, animaciones y efectos.

## Cómo jugar

1. Abre `index.html` en Chrome, Edge o Firefox.
2. Pulsa **Iniciar rescate**.
3. Mantén pulsado el ratón o el dedo y arrastra atravesando un bloque de hielo.
4. Cada corte divide el bloque en dos fragmentos dinámicos. Los fragmentos caen, giran y chocan con el escenario.
5. Al cortar la plataforma de un objetivo, el alienígena o el núcleo de la nave queda libre.
6. Haz que todos los objetivos lleguen a la plataforma luminosa de rescate.

## Controles

- Ratón o dedo: deslizar para cortar el hielo.
- Botón de pausa: pausar o reanudar.
- Botón de reinicio: reiniciar el nivel actual.
- Botones 01, 02 y 03: cambiar de sector.
- Escape: pausar o reanudar.
- R: reiniciar el nivel.

## Niveles

- Sector 01 — El accidente: 2 alienígenas y 1 pieza de nave.
- Sector 02 — La caverna: 3 alienígenas y 1 pieza de nave.
- Sector 03 — El último rescate: 4 alienígenas y 1 pieza de nave.

Si un objetivo cae fuera del escenario, aparece una pantalla para repetir el sector.

## Dependencias

El motor físico Matter.js 0.20.0 se carga desde jsDelivr y las fuentes tipográficas desde Google Fonts. Es necesaria una conexión a Internet para cargar estas dependencias al abrir el juego. La lógica, la interfaz y los estilos permanecen en los tres archivos locales.

## Servir localmente (opcional)

Desde esta carpeta puedes ejecutar:

```bash
python -m http.server 8000
```

Después abre `http://localhost:8000`.
