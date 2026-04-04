import * as THREE from 'three'
import { Aircraft, AircraftType } from './aircraft'

export class Spawner {
  private spawnTimer = 0
  private spawnInterval: number
  private gameTime = 0
  private speedMultiplier = 1
  private isPractice: boolean

  constructor(isPractice: boolean) {
    this.isPractice = isPractice
    this.spawnInterval = isPractice ? 15 : 10
  }

  update(dt: number): Aircraft | null {
    this.gameTime += dt
    this.spawnTimer += dt

    if (!this.isPractice) {
      this.spawnInterval = Math.max(3, 10 - this.gameTime * 0.05)
      this.speedMultiplier = 1 + this.gameTime * 0.01
    }

    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0
      return this.createAircraft(Math.random() > 0.3 ? 'plane' : 'helicopter')
    }
    return null
  }

  manualSpawn(type: AircraftType): Aircraft {
    return this.createAircraft(type)
  }

  private createAircraft(type: AircraftType): Aircraft {
    const angle = Math.random() * Math.PI * 2
    const distance = 400
    const altitude = type === 'plane' ? 60 + Math.random() * 40 : 40 + Math.random() * 20

    const position = new THREE.Vector3(
      Math.cos(angle) * distance,
      altitude,
      Math.sin(angle) * distance
    )
    const target = new THREE.Vector3(
      (Math.random() - 0.5) * 50,
      altitude,
      (Math.random() - 0.5) * 50
    )
    const direction = new THREE.Vector3().subVectors(target, position).normalize()

    const baseSpeed = type === 'plane' ? 40 : 25
    const speed = (this.isPractice ? baseSpeed * 0.6 : baseSpeed) * this.speedMultiplier

    return new Aircraft(type, position, direction, speed)
  }
}
