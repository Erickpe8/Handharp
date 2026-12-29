export async function startCamera(video: HTMLVideoElement): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Este navegador no permite usar la cámara.')
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: 'user',
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
  })

  video.srcObject = stream
  await video.play()
  return stream
}

export function cameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') {
      return 'Necesito permiso de cámara para empezar.'
    }
    if (error.name === 'NotFoundError') {
      return 'No encontré ninguna cámara disponible.'
    }
    if (error.name === 'NotReadableError') {
      return 'La cámara está ocupada o no se pudo abrir.'
    }
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'No pude iniciar la cámara.'
}
