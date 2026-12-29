# Handharp

Arpa virtual que se toca en el aire con las manos frente a la cámara.

**Versión en vivo:** [https://erickpe8.github.io/Handharp/](https://erickpe8.github.io/Handharp/)

## Cómo se toca en v0.1.0

1. Pulsa **Empezar** y permite la cámara.
2. Junta el pulgar y el índice de cada mano.
3. Cuando ambas manos pellizcan, aparece una cuerda entre los dos pellizcos. Se estira al mover las manos y desaparece al soltar.
4. Pulsa **D** para abrir el panel de depuración.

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
- Tone.js (audio a partir de v0.2.0)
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

- **v0.1.0**: cámara, seguimiento de manos, pellizco y cuerda visual.
- **v0.2.0**: sonido, notas según la distancia, varias cuerdas, acordes y partículas.
- **v1.0.0**: interfaz pulida, ajustes, diseño responsive, accesibilidad y demo pública.

## Licencia

MIT. El instrumento base es gratis para siempre.

## Créditos

- [MediaPipe Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker)
- [Tone.js](https://tonejs.github.io/)

## English

Handharp is a browser harp played in the air with both hands. Pinch with both hands to create a visual string. Camera video stays on the device. Run `npm install` and `npm run dev`, then open `/Handharp/`.
