import * as THREE from 'three'

export type AircraftType = 'plane' | 'helicopter'
export type AircraftState =
  | 'flying'
  | 'following_path'
  | 'landing'
  | 'landed'
  | 'removed'

export class Aircraft {
  mesh: THREE.Group
  type: AircraftType
  state: AircraftState = 'flying'
  speed: number
  path: THREE.CatmullRomCurve3 | null = null
  pathProgress = 0
  pathLine: THREE.Mesh | null = null
  velocity: THREE.Vector3
  landingTimer = 0
  removedReason: 'flew_away' | 'landed' | 'crashed' | null = null

  private rotor: THREE.Mesh | null = null
  private beacon: THREE.Mesh
  private pathLength = 0
  private landingDir = new THREE.Vector3()
  private landingSpeed = 0
  private touchedDown = false
  justTouchedDown = false
  private currentYaw = 0
  private targetYaw = 0
  private loiterTimer = 0

  constructor(
    type: AircraftType,
    position: THREE.Vector3,
    direction: THREE.Vector3,
    speed: number
  ) {
    this.type = type
    this.speed = speed
    this.velocity = direction.clone().normalize().multiplyScalar(speed)
    this.mesh = new THREE.Group()
    this.mesh.position.copy(position)

    if (type === 'plane') this.buildPlane()
    else this.buildHelicopter()

    const beaconGeo = new THREE.SphereGeometry(2, 8, 8)
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff4444 })
    this.beacon = new THREE.Mesh(beaconGeo, beaconMat)
    this.beacon.position.y = 6
    this.mesh.add(this.beacon)

    this.mesh.scale.setScalar(2)

    this.currentYaw = Math.atan2(-this.velocity.z, this.velocity.x)
    this.targetYaw = this.currentYaw
    this.loiterTimer = 2 + Math.random() * 3
    this.mesh.rotation.y = this.currentYaw
  }

  private buildPlane() {
    const body = new THREE.MeshLambertMaterial({ color: 0xdddddd })
    const accent = new THREE.MeshLambertMaterial({ color: 0xcc3333 })

    this.mesh.add(new THREE.Mesh(new THREE.BoxGeometry(8, 2, 2), body))

    this.mesh.add(new THREE.Mesh(new THREE.BoxGeometry(2, 0.3, 14), body))

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 1.5), accent)
    tail.position.set(-3.5, 1.5, 0)
    this.mesh.add(tail)

    const tailH = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 5), accent)
    tailH.position.set(-3.5, 0.5, 0)
    this.mesh.add(tailH)

    const nose = new THREE.Mesh(new THREE.ConeGeometry(1, 2, 4), body)
    nose.rotation.z = -Math.PI / 2
    nose.position.set(5, 0, 0)
    this.mesh.add(nose)

    const engineMat = new THREE.MeshLambertMaterial({ color: 0x555555 })
    for (const s of [-1, 1]) {
      const eng = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 2, 8),
        engineMat
      )
      eng.rotation.z = Math.PI / 2
      eng.position.set(1, -0.5, s * 3)
      this.mesh.add(eng)
    }
  }

  private buildHelicopter() {
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x2266aa })
    const white = new THREE.MeshLambertMaterial({ color: 0xeeeeee })

    this.mesh.add(new THREE.Mesh(new THREE.BoxGeometry(5, 3, 3), bodyMat))

    const cockpit = new THREE.Mesh(
      new THREE.SphereGeometry(1.8, 8, 6, 0, Math.PI),
      new THREE.MeshLambertMaterial({
        color: 0x88ccff,
        transparent: true,
        opacity: 0.5,
      })
    )
    cockpit.rotation.y = Math.PI / 2
    cockpit.position.set(2, 0.5, 0)
    this.mesh.add(cockpit)

    const boom = new THREE.Mesh(new THREE.BoxGeometry(6, 0.8, 0.8), bodyMat)
    boom.position.set(-5, 0.5, 0)
    this.mesh.add(boom)

    this.rotor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.1, 0.8), white)
    this.rotor.position.set(0, 2.5, 0)
    this.mesh.add(this.rotor)

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 1, 6),
      white
    )
    mast.position.set(0, 2, 0)
    this.mesh.add(mast)

    const tailRotor = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 3, 0.3),
      white
    )
    tailRotor.position.set(-8, 1.5, 0.5)
    this.mesh.add(tailRotor)

    const skidMat = new THREE.MeshLambertMaterial({ color: 0x333333 })
    for (const s of [-1, 1]) {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(5, 0.2, 0.2), skidMat)
      skid.position.set(0, -1.8, s * 1.5)
      this.mesh.add(skid)
      for (const sx of [-1, 1]) {
        const strut = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.8, 0.2),
          skidMat
        )
        strut.position.set(sx, -1.4, s * 1.2)
        this.mesh.add(strut)
      }
    }
  }

  assignPath(curve: THREE.CatmullRomCurve3, scene: THREE.Scene) {
    this.path = curve
    this.pathProgress = 0
    this.pathLength = curve.getLength()
    this.state = 'following_path'

    if (this.pathLine) {
      scene.remove(this.pathLine)
      this.pathLine = null
    }

    const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.5, 8, false)
    const tubeMat = new THREE.MeshBasicMaterial({
      color: this.type === 'plane' ? 0x00ff88 : 0x00aaff,
      transparent: true,
      opacity: 0.6,
    })
    this.pathLine = new THREE.Mesh(tubeGeo, tubeMat)
    scene.add(this.pathLine)
  }

  private setOpacity(opacity: number) {
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.Material
        mat.transparent = true
        mat.opacity = opacity
      }
    })
  }

  update(dt: number, scene: THREE.Scene) {
    this.justTouchedDown = false
    if (this.state === 'removed') return

    if (this.rotor && this.state !== 'landed') {
      this.rotor.rotation.y += dt * 20
    }

    this.beacon.visible = this.needsPath && Math.sin(Date.now() * 0.008) > 0

    if (this.state === 'flying') {
      this.loiterTimer -= dt
      if (this.loiterTimer <= 0) {
        this.loiterTimer = 3 + Math.random() * 4
        const toCenter = new THREE.Vector3(
          -this.mesh.position.x,
          0,
          -this.mesh.position.z
        )
        if (toCenter.length() > 300) {
          this.targetYaw =
            Math.atan2(-toCenter.z, toCenter.x) +
            (Math.random() - 0.5) * 0.5
        } else {
          this.targetYaw += (Math.random() - 0.5) * Math.PI * 0.8
        }
      }

      const yawDiff = Math.atan2(
        Math.sin(this.targetYaw - this.currentYaw),
        Math.cos(this.targetYaw - this.currentYaw)
      )
      this.currentYaw += yawDiff * Math.min(dt * 1.5, 1)

      this.velocity.set(
        Math.cos(this.currentYaw) * this.speed,
        0,
        -Math.sin(this.currentYaw) * this.speed
      )
      this.mesh.position.addScaledVector(this.velocity, dt)
      this.mesh.rotation.y = this.currentYaw

      const targetBank = -yawDiff * 0.4
      this.mesh.rotation.z +=
        (targetBank - this.mesh.rotation.z) * Math.min(dt * 3, 1)

      if (this.mesh.position.length() > 800) {
        this.state = 'removed'
        this.removedReason = 'flew_away'
      }
    } else if (this.state === 'following_path' && this.path) {
      const progressDelta =
        (this.speed * dt) / Math.max(this.pathLength, 1)
      this.pathProgress = Math.min(this.pathProgress + progressDelta, 1)

      if (this.pathProgress >= 1) {
        this.state = 'landing'
        this.landingTimer = 0
        this.touchedDown = false
        this.landingDir
          .copy(this.path.getTangentAt(0.999))
          .normalize()
        this.landingDir.y = 0
        this.landingDir.normalize()
        this.landingSpeed = this.speed * 0.4
      }

      const pos = this.path.getPointAt(this.pathProgress)
      const tangent = this.path.getTangentAt(
        Math.min(this.pathProgress, 0.999)
      )
      this.mesh.position.copy(pos)

      const targetYaw = Math.atan2(-tangent.z, tangent.x)
      const yawDiff = Math.atan2(
        Math.sin(targetYaw - this.currentYaw),
        Math.cos(targetYaw - this.currentYaw)
      )
      this.currentYaw += yawDiff * Math.min(dt * 5, 1)
      this.mesh.rotation.y = this.currentYaw

      const targetBank = -yawDiff * 2
      const clampedBank = Math.max(-0.5, Math.min(0.5, targetBank))
      this.mesh.rotation.z +=
        (clampedBank - this.mesh.rotation.z) * Math.min(dt * 3, 1)
    } else if (this.state === 'landing') {
      if (this.type === 'plane') {
        const landYaw = Math.atan2(-this.landingDir.z, this.landingDir.x)
        const landDiff = Math.atan2(
          Math.sin(landYaw - this.currentYaw),
          Math.cos(landYaw - this.currentYaw)
        )
        this.currentYaw += landDiff * Math.min(dt * 3, 1)
        this.mesh.rotation.y = this.currentYaw
        this.mesh.rotation.z +=
          (0 - this.mesh.rotation.z) * Math.min(dt * 3, 1)

        this.mesh.position.addScaledVector(
          this.landingDir,
          this.landingSpeed * dt
        )

        if (!this.touchedDown) {
          this.mesh.position.y = Math.max(0, this.mesh.position.y - dt * 10)
          if (this.mesh.position.y <= 0.1) {
            this.touchedDown = true
            this.justTouchedDown = true
            this.mesh.position.y = 0
            this.landingTimer = 0
          }
        } else {
          this.landingTimer += dt
          this.mesh.position.y = 0
          this.landingSpeed = Math.max(0, this.landingSpeed - dt * 10)

          if (this.landingTimer > 1.5) {
            const fadeT = Math.min((this.landingTimer - 1.5) / 2.5, 1)
            this.setOpacity(1 - fadeT)
            if (fadeT >= 1) {
              this.state = 'removed'
              this.removedReason = 'landed'
            }
          }
        }

        if (this.pathLine && this.touchedDown) {
          scene.remove(this.pathLine)
          this.pathLine = null
        }
      } else {
        this.landingTimer += dt
        this.mesh.position.y = Math.max(0, this.mesh.position.y - dt * 5)
        if (this.landingTimer > 3) {
          this.state = 'landed'
          this.landingTimer = 0
          if (this.pathLine) {
            scene.remove(this.pathLine)
            this.pathLine = null
          }
        }
      }
    } else if (this.state === 'landed') {
      this.landingTimer += dt
      if (this.landingTimer > 2) {
        this.state = 'removed'
        this.removedReason = 'landed'
      }
    }
  }

  cleanup(scene: THREE.Scene) {
    scene.remove(this.mesh)
    if (this.pathLine) scene.remove(this.pathLine)
  }

  get needsPath(): boolean {
    return this.state === 'flying'
  }

  get isActive(): boolean {
    return this.state !== 'removed'
  }
}
