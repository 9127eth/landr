import * as THREE from 'three'
import { Aircraft } from './aircraft'

export class PathDrawing {
  private raycaster = new THREE.Raycaster()
  private mouse = new THREE.Vector2()
  private isDrawing = false
  private points: THREE.Vector3[] = []
  private previewLine: THREE.Line | null = null
  private selectedAircraft: Aircraft | null = null
  private ground: THREE.Mesh
  private scene: THREE.Scene
  private enabled = true

  onPathComplete: ((aircraft: Aircraft) => void) | null = null

  constructor(scene: THREE.Scene, ground: THREE.Mesh) {
    this.scene = scene
    this.ground = ground
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled
    if (!enabled && this.isDrawing) this.cancelDrawing()
  }

  selectAircraft(aircraft: Aircraft | null) {
    this.selectedAircraft = aircraft
    if (!aircraft && this.isDrawing) this.cancelDrawing()
  }

  handleMouseDown(
    e: MouseEvent,
    camera: THREE.Camera,
    aircraft: Aircraft[]
  ) {
    if (!this.enabled || e.button !== 0) return
    this.updateMouse(e)
    this.raycaster.setFromCamera(this.mouse, camera)

    if (!this.selectedAircraft) {
      let closest: Aircraft | null = null
      let closestDist = 0.08
      for (const ac of aircraft) {
        if (!ac.needsPath) continue
        const screenPos = ac.mesh.position.clone().project(camera)
        if (screenPos.z < -1 || screenPos.z > 1) continue
        const dx = this.mouse.x - screenPos.x
        const dy = this.mouse.y - screenPos.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < closestDist) {
          closest = ac
          closestDist = dist
        }
      }
      if (closest) {
        this.selectedAircraft = closest
        return
      }
      return
    }

    this.isDrawing = true
    this.points = []
    const point = this.getGroundPoint()
    if (point) this.points.push(point)
  }

  handleMouseMove(e: MouseEvent, camera: THREE.Camera) {
    this.updateMouse(e)
    this.raycaster.setFromCamera(this.mouse, camera)

    if (!this.isDrawing || !this.enabled) return

    const point = this.getGroundPoint()
    if (point) {
      const last = this.points[this.points.length - 1]
      if (!last || last.distanceTo(point) > 3) {
        this.points.push(point)
        this.updatePreviewLine()
      }
    }
  }

  handleMouseUp() {
    if (!this.isDrawing || !this.selectedAircraft) return
    this.isDrawing = false

    if (this.points.length >= 3) {
      this.completePath()
    } else {
      this.cancelDrawing()
    }
  }

  private updateMouse(e: MouseEvent) {
    this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1
    this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1
  }

  private getGroundPoint(): THREE.Vector3 | null {
    const hits = this.raycaster.intersectObject(this.ground)
    if (hits.length > 0) {
      const p = hits[0].point.clone()
      p.y = 0.5
      return p
    }
    return null
  }

  private completePath() {
    const ac = this.selectedAircraft!
    const flightPoints: THREE.Vector3[] = [ac.mesh.position.clone()]

    // Lead-in point ahead of current heading for a smooth turn onto the path
    const heading = ac.velocity.clone().normalize()
    const leadDist = Math.min(40, ac.speed * 0.8)
    const leadIn = ac.mesh.position
      .clone()
      .addScaledVector(heading, leadDist)
    leadIn.y = ac.mesh.position.y
    flightPoints.push(leadIn)

    // Gentle transition toward the drawn ground path
    const midPoint = leadIn.clone().lerp(this.points[0], 0.5)
    midPoint.y = ac.mesh.position.y * 0.5
    flightPoints.push(midPoint)

    for (let i = 0; i < this.points.length; i++) {
      const p = this.points[i].clone()
      const t = i / (this.points.length - 1)
      p.y = Math.max(2, ac.mesh.position.y * 0.15 * (1 - t))
      flightPoints.push(p)
    }

    const last = this.points[this.points.length - 1].clone()
    last.y = 2
    flightPoints.push(last)

    ac.assignPath(new THREE.CatmullRomCurve3(flightPoints), this.scene)
    this.selectedAircraft = null
    this.removePreviewLine()
    this.onPathComplete?.(ac)
  }

  private cancelDrawing() {
    this.isDrawing = false
    this.points = []
    this.selectedAircraft = null
    this.removePreviewLine()
  }

  private updatePreviewLine() {
    this.removePreviewLine()
    if (this.points.length < 2) return

    const geo = new THREE.BufferGeometry().setFromPoints(this.points)
    const mat = new THREE.LineBasicMaterial({ color: 0xffff00 })
    this.previewLine = new THREE.Line(geo, mat)
    this.scene.add(this.previewLine)
  }

  private removePreviewLine() {
    if (this.previewLine) {
      this.scene.remove(this.previewLine)
      this.previewLine.geometry.dispose()
      ;(this.previewLine.material as THREE.Material).dispose()
      this.previewLine = null
    }
  }
}
