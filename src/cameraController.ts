import * as THREE from 'three'

export class CameraController {
  orthoCamera: THREE.OrthographicCamera
  perspCamera: THREE.PerspectiveCamera
  activeCamera: THREE.Camera
  isTopDown = true

  private keys = new Set<string>()
  private perspYaw = Math.PI
  private perspPitch = -0.3
  private orthoZoom = 1
  private orthoOffset = new THREE.Vector2(0, 0)
  private isRightDragging = false
  private lastMouseX = 0
  private lastMouseY = 0

  constructor(canvas: HTMLCanvasElement) {
    const aspect = window.innerWidth / window.innerHeight
    const frustum = 250

    this.orthoCamera = new THREE.OrthographicCamera(
      -frustum * aspect,
      frustum * aspect,
      frustum,
      -frustum,
      0.1,
      1000
    )
    this.orthoCamera.position.set(0, 500, 0)
    this.orthoCamera.lookAt(0, 0, 0)

    this.perspCamera = new THREE.PerspectiveCamera(60, aspect, 0.1, 2000)
    this.perspCamera.position.set(0, 100, 200)

    this.activeCamera = this.orthoCamera

    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return
      this.keys.add(e.key.toLowerCase())
      if (e.key.toLowerCase() === 'v') this.toggleCamera()
    })

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase())
    })

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 2) {
        this.isRightDragging = true
        this.lastMouseX = e.clientX
        this.lastMouseY = e.clientY
      }
    })

    canvas.addEventListener('mousemove', (e) => {
      if (!this.isRightDragging) return
      const dx = e.clientX - this.lastMouseX
      const dy = e.clientY - this.lastMouseY
      this.lastMouseX = e.clientX
      this.lastMouseY = e.clientY

      if (this.isTopDown) {
        this.orthoOffset.x -= dx * this.orthoZoom * 0.8
        this.orthoOffset.y -= dy * this.orthoZoom * 0.8
        this.updateOrthoPosition()
      } else {
        this.perspYaw -= dx * 0.003
        this.perspPitch = Math.max(
          -1.5,
          Math.min(1.5, this.perspPitch - dy * 0.003)
        )
      }
    })

    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) this.isRightDragging = false
    })

    canvas.addEventListener('contextmenu', (e) => e.preventDefault())

    canvas.addEventListener('wheel', (e) => {
      if (this.isTopDown) {
        this.orthoZoom = Math.max(
          0.2,
          Math.min(4, this.orthoZoom + e.deltaY * 0.001)
        )
        this.updateOrthoZoom()
      }
    })

    window.addEventListener('resize', () => this.onResize())
  }

  private updateOrthoZoom() {
    const aspect = window.innerWidth / window.innerHeight
    const frustum = 250 * this.orthoZoom
    this.orthoCamera.left = -frustum * aspect
    this.orthoCamera.right = frustum * aspect
    this.orthoCamera.top = frustum
    this.orthoCamera.bottom = -frustum
    this.orthoCamera.updateProjectionMatrix()
  }

  private updateOrthoPosition() {
    this.orthoCamera.position.x = this.orthoOffset.x
    this.orthoCamera.position.z = this.orthoOffset.y
    this.orthoCamera.lookAt(this.orthoOffset.x, 0, this.orthoOffset.y)
  }

  toggleCamera() {
    this.isTopDown = !this.isTopDown
    this.activeCamera = this.isTopDown ? this.orthoCamera : this.perspCamera
  }

  onResize() {
    const aspect = window.innerWidth / window.innerHeight
    this.perspCamera.aspect = aspect
    this.perspCamera.updateProjectionMatrix()
    this.updateOrthoZoom()
  }

  update(dt: number) {
    if (this.isTopDown) return

    const speed = 150 * dt
    const forward = new THREE.Vector3(
      Math.sin(this.perspYaw),
      0,
      Math.cos(this.perspYaw)
    )
    const right = new THREE.Vector3(
      Math.cos(this.perspYaw),
      0,
      -Math.sin(this.perspYaw)
    )

    if (this.keys.has('w'))
      this.perspCamera.position.addScaledVector(forward, speed)
    if (this.keys.has('s'))
      this.perspCamera.position.addScaledVector(forward, -speed)
    if (this.keys.has('a'))
      this.perspCamera.position.addScaledVector(right, -speed)
    if (this.keys.has('d'))
      this.perspCamera.position.addScaledVector(right, speed)

    this.perspCamera.position.y = Math.max(5, this.perspCamera.position.y)

    const lookTarget = new THREE.Vector3(
      this.perspCamera.position.x +
        Math.sin(this.perspYaw) * Math.cos(this.perspPitch),
      this.perspCamera.position.y + Math.sin(this.perspPitch),
      this.perspCamera.position.z +
        Math.cos(this.perspYaw) * Math.cos(this.perspPitch)
    )
    this.perspCamera.lookAt(lookTarget)
  }

  getCamera(): THREE.Camera {
    return this.activeCamera
  }
}
