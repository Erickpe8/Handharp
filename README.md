# Handharp

Arpa virtual que se toca en el aire con las manos frente a la cámara.

**Versión en vivo:** [https://erickpe8.github.io/Handharp/](https://erickpe8.github.io/Handharp/)

## Cómo se toca

1. Pulsa **Empezar** y permite la cámara.
2. Junta el pulgar con otro dedo y ábrelos para crear una cuerda. Si las dos manos pellizcan con el mismo dedo, la cuerda va de un pellizco al otro.
3. Quédate quieto 1,5 s para fijar la cuerda. La longitud elige la nota: más larga es más grave.
4. Toca una cuerda fija con el pulgar o cualquier dedo para hacerla sonar.
5. Mantén la palma abierta 1,5 s para borrarlas todas.

## Controles

- **Empezar:** activa cámara y audio
- **M:** silencio
- **Flechas arriba y abajo:** volumen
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
- Tailwind CSS y Flowbite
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

Handharp is a browser harp played in the air. Join the thumb with another finger and open them to create a string, then pluck it by touching it. Camera video stays on the device. Run `npm install` and `npm run dev`, then open `/Handharp/`.
