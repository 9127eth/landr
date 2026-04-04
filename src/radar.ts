import { Aircraft } from './aircraft'

export class Radar {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private size = 200
  private scale = 0.2
  private sweepAngle = 0

  constructor() {
    this.canvas = document.createElement('canvas')
    this.canvas.width = this.size
    this.canvas.height = this.size
    this.canvas.id = 'radar'
    this.ctx = this.canvas.getContext('2d')!
    document.body.appendChild(this.canvas)
    this.canvas.style.display = 'none'
  }

  show() {
    this.canvas.style.display = 'block'
  }

  hide() {
    this.canvas.style.display = 'none'
  }

  update(dt: number, aircraft: Aircraft[]) {
    const ctx = this.ctx
    const c = this.size / 2
    this.sweepAngle += dt * 2

    ctx.fillStyle = 'rgba(0, 20, 0, 0.9)'
    ctx.beginPath()
    ctx.arc(c, c, c, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = 'rgba(0, 100, 0, 0.5)'
    ctx.lineWidth = 1
    for (const r of [25, 50, 75]) {
      ctx.beginPath()
      ctx.arc(c, c, r, 0, Math.PI * 2)
      ctx.stroke()
    }

    ctx.beginPath()
    ctx.moveTo(c, 0)
    ctx.lineTo(c, this.size)
    ctx.moveTo(0, c)
    ctx.lineTo(this.size, c)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(0, 255, 0, 0.4)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(c, c)
    ctx.lineTo(
      c + Math.cos(this.sweepAngle) * c,
      c + Math.sin(this.sweepAngle) * c
    )
    ctx.stroke()

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
    ctx.fillRect(c - 20, c - 2, 40, 4)

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
    ctx.beginPath()
    ctx.arc(c + 80 * this.scale, c + 80 * this.scale, 3, 0, Math.PI * 2)
    ctx.stroke()

    for (const ac of aircraft) {
      if (!ac.isActive) continue
      const rx = c + ac.mesh.position.x * this.scale
      const ry = c + ac.mesh.position.z * this.scale
      if (rx < 0 || rx > this.size || ry < 0 || ry > this.size) continue

      ctx.fillStyle = ac.needsPath
        ? Math.sin(Date.now() * 0.01) > 0
          ? '#ff4444'
          : '#ff8888'
        : '#00ff00'
      ctx.beginPath()
      ctx.arc(rx, ry, 3, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.strokeStyle = '#00ff00'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(c, c, c - 1, 0, Math.PI * 2)
    ctx.stroke()
  }
}
