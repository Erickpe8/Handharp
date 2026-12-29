export type Particle = {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
  size: number
}

const MAX_PARTICLES = 180

export class ParticlePool {
  private readonly particles: Particle[] = Array.from(
    { length: MAX_PARTICLES },
    () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      color: '#fff',
      size: 2,
    }),
  )

  burst(x: number, y: number, color: string, count = 14): void {
    let spawned = 0
    for (const particle of this.particles) {
      if (particle.active) {
        continue
      }
      const angle = Math.random() * Math.PI * 2
      const speed = 40 + Math.random() * 90
      particle.active = true
      particle.x = x
      particle.y = y
      particle.vx = Math.cos(angle) * speed
      particle.vy = Math.sin(angle) * speed
      particle.life = 0.35 + Math.random() * 0.25
      particle.maxLife = particle.life
      particle.color = color
      particle.size = 1.5 + Math.random() * 2.5
      spawned += 1
      if (spawned >= count) {
        return
      }
    }
  }

  update(dtSeconds: number): void {
    for (const particle of this.particles) {
      if (!particle.active) {
        continue
      }
      particle.life -= dtSeconds
      if (particle.life <= 0) {
        particle.active = false
        continue
      }
      particle.x += particle.vx * dtSeconds
      particle.y += particle.vy * dtSeconds
      particle.vy += 28 * dtSeconds
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const particle of this.particles) {
      if (!particle.active) {
        continue
      }
      const alpha = Math.max(particle.life / particle.maxLife, 0)
      ctx.globalAlpha = alpha
      ctx.fillStyle = particle.color
      ctx.beginPath()
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
}
