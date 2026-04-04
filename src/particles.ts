import * as THREE from 'three'

class Particle {
  mesh: THREE.Mesh
  velocity: THREE.Vector3
  life: number
  maxLife: number
  isDead = false

  constructor(pos: THREE.Vector3, vel: THREE.Vector3, life: number, size: number, color: number) {
    this.velocity = vel
    this.life = life
    this.maxLife = life
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6 })
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 4, 4), mat)
    this.mesh.position.copy(pos)
  }

  update(dt: number) {
    this.life -= dt
    if (this.life <= 0) {
      this.isDead = true
      return
    }
    this.mesh.position.addScaledVector(this.velocity, dt)
    this.velocity.multiplyScalar(0.98)
    const t = this.life / this.maxLife
    ;(this.mesh.material as THREE.MeshBasicMaterial).opacity = t * 0.6
    this.mesh.scale.setScalar(1 + (1 - t) * 2)
  }
}

export class ParticleSystem {
  private particles: Particle[] = []
  private scene: THREE.Scene

  constructor(scene: THREE.Scene) {
    this.scene = scene
  }

  createExhaust(position: THREE.Vector3, direction: THREE.Vector3) {
    for (let i = 0; i < 2; i++) {
      const offset = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        Math.random() - 0.5,
        (Math.random() - 0.5) * 2
      )
      const vel = direction
        .clone()
        .multiplyScalar(-0.3)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.3,
            Math.random() * 0.3,
            (Math.random() - 0.5) * 0.3
          )
        )
      const p = new Particle(
        position.clone().add(offset),
        vel,
        0.4 + Math.random() * 0.3,
        0.3,
        0xaaaaaa
      )
      this.particles.push(p)
      this.scene.add(p.mesh)
    }
  }

  createLandingSmoke(position: THREE.Vector3) {
    for (let i = 0; i < 20; i++) {
      const offset = new THREE.Vector3(
        (Math.random() - 0.5) * 5,
        Math.random() * 2,
        (Math.random() - 0.5) * 5
      )
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        Math.random() * 5,
        (Math.random() - 0.5) * 10
      )
      const p = new Particle(
        position.clone().add(offset),
        vel,
        0.8 + Math.random() * 0.8,
        0.5 + Math.random() * 0.5,
        0xcccccc
      )
      this.particles.push(p)
      this.scene.add(p.mesh)
    }
  }

  update(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.update(dt)
      if (p.isDead) {
        this.scene.remove(p.mesh)
        p.mesh.geometry.dispose()
        ;(p.mesh.material as THREE.Material).dispose()
        this.particles.splice(i, 1)
      }
    }
  }
}
