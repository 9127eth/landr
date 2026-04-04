import * as THREE from 'three'
import {
  buildAirport,
  RUNWAY_POS,
  HELIPAD_POS,
  RUNWAY_LENGTH,
  HELIPAD_RADIUS,
} from './airport'
import { Aircraft } from './aircraft'
import { CameraController } from './cameraController'
import { PathDrawing } from './pathDrawing'
import { ParticleSystem } from './particles'
import { Spawner } from './spawner'
import { Radar } from './radar'
import { UI, type GameMode } from './ui'
import { saveScore } from './leaderboard'

type GameState = 'menu' | 'playing' | 'gameover'

export class Game {
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private cam: CameraController
  private pathDraw: PathDrawing
  private particles: ParticleSystem
  private spawner!: Spawner
  private radar: Radar
  private ui: UI
  private aircraft: Aircraft[] = []
  private ground!: THREE.Mesh
  private clock = new THREE.Clock()
  private state: GameState = 'menu'
  private mode: GameMode = 'practice'
  private score = 0
  private crashes = 0
  private exhaustTimer = 0

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true

    this.scene = new THREE.Scene()
    const { ground } = buildAirport(this.scene)
    this.ground = ground

    this.cam = new CameraController(canvas)
    this.pathDraw = new PathDrawing(this.scene, this.ground)
    this.particles = new ParticleSystem(this.scene)
    this.radar = new Radar()
    this.ui = new UI()

    this.ui.onStartGame = (m) => this.startGame(m)
    this.ui.onReturnToMenu = () => this.stopGame()
    this.ui.onSpawnPlane = () => this.manualSpawn('plane')
    this.ui.onSpawnHelicopter = () => this.manualSpawn('helicopter')

    canvas.addEventListener('mousedown', (e) => {
      if (this.state !== 'playing' || !this.cam.isTopDown) return
      this.pathDraw.handleMouseDown(
        e,
        this.cam.getCamera(),
        this.aircraft
      )
    })

    canvas.addEventListener('mousemove', (e) => {
      if (this.state !== 'playing' || !this.cam.isTopDown) return
      this.pathDraw.handleMouseMove(e, this.cam.getCamera())
    })

    canvas.addEventListener('mouseup', () => {
      if (this.state !== 'playing') return
      this.pathDraw.handleMouseUp()
    })

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.pathDraw.selectAircraft(null)
    })

    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight)
    })

    this.ui.init()
  }

  private startGame(mode: GameMode) {
    this.mode = mode
    this.state = 'playing'
    this.score = 0
    this.crashes = 0

    for (const ac of this.aircraft) ac.cleanup(this.scene)
    this.aircraft = []

    this.spawner = new Spawner(mode === 'practice')
    this.clock.start()
    this.ui.updateScore(0)
    this.ui.showInstructions()

    if (!this.cam.isTopDown) this.cam.toggleCamera()
  }

  private stopGame() {
    this.state = 'menu'
    for (const ac of this.aircraft) ac.cleanup(this.scene)
    this.aircraft = []
    this.radar.hide()
    if (!this.cam.isTopDown) this.cam.toggleCamera()
  }

  private manualSpawn(type: 'plane' | 'helicopter') {
    if (this.state !== 'playing') return
    const ac = this.spawner.manualSpawn(type)
    this.aircraft.push(ac)
    this.scene.add(ac.mesh)
  }

  private checkLanding(ac: Aircraft) {
    const pos = ac.mesh.position
    let landed = false
    let bonus = 0

    if (ac.type === 'plane') {
      const onRunway =
        Math.abs(pos.z - RUNWAY_POS.z) < 15 &&
        Math.abs(pos.x) < RUNWAY_LENGTH / 2
      if (onRunway) {
        landed = true
        bonus = Math.abs(pos.z) < 5 ? 50 : 0
      }
    } else {
      const dist = new THREE.Vector2(
        pos.x - HELIPAD_POS.x,
        pos.z - HELIPAD_POS.z
      ).length()
      if (dist < HELIPAD_RADIUS) {
        landed = true
        bonus = dist < 5 ? 50 : 0
      }
    }

    if (landed) {
      const pts = 100 + bonus
      if (this.mode === 'normal') {
        this.score += pts
        this.ui.updateScore(this.score)
      }
      this.ui.showFeedback(`+${pts} Safe Landing!`, 'success')
    } else {
      if (this.mode === 'normal') {
        this.score = Math.max(0, this.score - 50)
        this.ui.updateScore(this.score)
      }
      this.ui.showFeedback('Missed landing zone!', 'warning')
    }
  }

  private checkCollisions() {
    for (let i = 0; i < this.aircraft.length; i++) {
      for (let j = i + 1; j < this.aircraft.length; j++) {
        const a = this.aircraft[i]
        const b = this.aircraft[j]
        if (
          !a.isActive ||
          !b.isActive ||
          a.state === 'landed' ||
          b.state === 'landed'
        )
          continue

        const dist = a.mesh.position.distanceTo(b.mesh.position)
        if (dist < 10) {
          this.handleCrash(a, b)
        } else if (dist < 25) {
          this.ui.showFeedback('Near miss!', 'warning')
        }
      }
    }
  }

  private handleCrash(a: Aircraft, b: Aircraft) {
    this.particles.createLandingSmoke(a.mesh.position.clone())
    this.particles.createLandingSmoke(b.mesh.position.clone())

    if (this.mode === 'practice') {
      this.ui.showFeedback('Collision! (Practice - no penalty)', 'error')
    } else {
      this.crashes++
      this.score = Math.max(0, this.score - 200)
      this.ui.updateScore(this.score)
      a.state = 'removed'
      a.removedReason = 'crashed'
      b.state = 'removed'
      b.removedReason = 'crashed'
      this.ui.showFeedback(`Crash! -200 (${this.crashes}/3)`, 'error')
      if (this.crashes >= 3) this.gameOver()
    }
  }

  private gameOver() {
    this.state = 'gameover'
    saveScore(this.score)
    this.ui.showGameOver(this.score)
    this.radar.hide()
  }

  update() {
    const dt = Math.min(this.clock.getDelta(), 0.05)

    if (this.state === 'playing') {
      const spawned = this.spawner.update(dt)
      if (spawned) {
        this.aircraft.push(spawned)
        this.scene.add(spawned.mesh)
      }

      for (const ac of this.aircraft) {
        const prev = ac.state
        ac.update(dt, this.scene)
        if (ac.state === 'landing' && prev !== 'landing')
          this.checkLanding(ac)
        if (ac.justTouchedDown && ac.type === 'plane')
          this.particles.createLandingSmoke(ac.mesh.position.clone())
      }

      this.exhaustTimer += dt
      if (this.exhaustTimer > 0.15) {
        this.exhaustTimer = 0
        for (const ac of this.aircraft) {
          if (ac.isActive && ac.state !== 'landed') {
            const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(
              ac.mesh.quaternion
            )
            this.particles.createExhaust(ac.mesh.position.clone(), dir)
          }
        }
      }

      this.checkCollisions()

      for (let i = this.aircraft.length - 1; i >= 0; i--) {
        const ac = this.aircraft[i]
        if (!ac.isActive) {
          if (
            ac.removedReason === 'flew_away' &&
            this.mode === 'normal'
          ) {
            this.score = Math.max(0, this.score - 50)
            this.ui.updateScore(this.score)
            this.ui.showFeedback(
              'Aircraft left without landing! -50',
              'warning'
            )
          }
          ac.cleanup(this.scene)
          this.aircraft.splice(i, 1)
        }
      }

      if (!this.cam.isTopDown) {
        this.radar.show()
        this.radar.update(dt, this.aircraft)
        this.pathDraw.setEnabled(false)
      } else {
        this.radar.hide()
        this.pathDraw.setEnabled(true)
      }
    }

    this.cam.update(dt)
    this.particles.update(dt)
    this.renderer.render(this.scene, this.cam.getCamera())
  }
}
