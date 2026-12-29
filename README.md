# Handharp

Arpa virtual que se toca en el aire con las manos frente a la cámara.

**Versión en vivo:** [https://erickpe8.github.io/Handharp/](https://erickpe8.github.io/Handharp/)

## Cómo se toca

1. Pulsa **Empezar** y permite la cámara.
2. Pellizca con el pulgar y otro dedo en ambas manos:
   - pulgar + índice: cuerda 1
   - pulgar + medio: cuerda 2
   - pulgar + anular: cuerda 3
   - pulgar + meñique: cuerda 4
3. La longitud de cada cuerda elige la nota: más larga es más grave y más corta es más aguda.
4. Cruza la cuerda con un dedo que no esté pellizcando para hacerla sonar.
5. Pulsa **Espacio** o **Fijar cuerdas** para dejar las cuerdas en el aire. Otra vez las borra.

## Controles

- **Empezar:** activa cámara y audio
- **Espacio** o **Fijar cuerdas:** congela o borra las cuerdas
- **Volumen** y **Silencio**
- **D:** panel de depuración

## Cómo correrlo en local

```bash
npm install
npm run dev
```

La app queda en `http://localhost:5173/Handharp/`.

Otros comandos: `npm test`, `npm run lint`, `npm run build`, `npm run preview`.

## Requisitos

- Navegador moderno con cámara
- HTTPS o `localhost`

## Privacidad

El video de la cámara se procesa solo en el navegador y nunca sale del equipo.

## Stack

- TypeScript estricto
- Vite
- `@mediapipe/tasks-vision` (HandLandmarker)
- Canvas 2D
- Tone.js
- Vitest, ESLint y Prettier
- GitHub Pages

## Estructura

```
src/
  main.ts
  vision/
  instrument/
  audio/
  render/
  ui/
  lib/
```

## Roadmap

- **v0.1.0:** cámara, seguimiento de manos, pellizco y cuerda visual.
- **v0.2.0:** sonido, notas según la longitud, varias cuerdas, acordes y partículas.
- **v1.0.0:** interfaz pulida, ajustes, diseño responsive, accesibilidad y demo pública.

## Licencia

MIT. El instrumento base es gratis para siempre.

## Créditos

- [MediaPipe Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker)
- [Tone.js](https://tonejs.github.io/)

## English

Handharp is a browser harp played in the air. Pinch with both hands to create strings, then pluck them by crossing with a free finger. Camera video stays on the device. Run `npm install` and `npm run dev`, then open `/Handharp/`.
