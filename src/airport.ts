import * as THREE from 'three'

export const RUNWAY_POS = new THREE.Vector3(0, 0, 0)
export const RUNWAY_LENGTH = 200
export const HELIPAD_POS = new THREE.Vector3(80, 0, 80)
export const HELIPAD_RADIUS = 15

export function buildAirport(scene: THREE.Scene): { ground: THREE.Mesh } {
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff })

  // Ground
  const groundGeo = new THREE.PlaneGeometry(1000, 1000)
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x3a7d44 })
  const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  ground.name = 'ground'
  scene.add(ground)

  // Runway
  const runwayGeo = new THREE.PlaneGeometry(RUNWAY_LENGTH, 20)
  const runwayMat = new THREE.MeshLambertMaterial({ color: 0x333333 })
  const runway = new THREE.Mesh(runwayGeo, runwayMat)
  runway.rotation.x = -Math.PI / 2
  runway.position.set(0, 0.01, 0)
  scene.add(runway)

  // Center dashes
  const dashGeo = new THREE.PlaneGeometry(6, 1)
  for (let x = -90; x <= 90; x += 12) {
    const dash = new THREE.Mesh(dashGeo, whiteMat)
    dash.rotation.x = -Math.PI / 2
    dash.position.set(x, 0.02, 0)
    scene.add(dash)
  }

  // Edge lines
  const edgeGeo = new THREE.PlaneGeometry(RUNWAY_LENGTH, 0.5)
  for (const z of [-9.5, 9.5]) {
    const edge = new THREE.Mesh(edgeGeo, whiteMat)
    edge.rotation.x = -Math.PI / 2
    edge.position.set(0, 0.02, z)
    scene.add(edge)
  }

  // Threshold markings
  const threshGeo = new THREE.PlaneGeometry(1, 8)
  for (const xEnd of [-95, 95]) {
    for (let z = -3; z <= 3; z += 2) {
      const t = new THREE.Mesh(threshGeo, whiteMat)
      t.rotation.x = -Math.PI / 2
      t.position.set(xEnd, 0.02, z)
      scene.add(t)
    }
  }

  // Helipad circle
  const padGeo = new THREE.CircleGeometry(HELIPAD_RADIUS, 32)
  const padMat = new THREE.MeshLambertMaterial({ color: 0x444444 })
  const pad = new THREE.Mesh(padGeo, padMat)
  pad.rotation.x = -Math.PI / 2
  pad.position.set(HELIPAD_POS.x, 0.01, HELIPAD_POS.z)
  scene.add(pad)

  // Helipad ring
  const ringGeo = new THREE.RingGeometry(13, 14, 32)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  const ring = new THREE.Mesh(ringGeo, ringMat)
  ring.rotation.x = -Math.PI / 2
  ring.position.set(HELIPAD_POS.x, 0.02, HELIPAD_POS.z)
  scene.add(ring)

  // "H" letter
  const hLeft = new THREE.Mesh(new THREE.PlaneGeometry(2, 10), whiteMat)
  hLeft.rotation.x = -Math.PI / 2
  hLeft.position.set(HELIPAD_POS.x - 3, 0.03, HELIPAD_POS.z)
  scene.add(hLeft)

  const hRight = new THREE.Mesh(new THREE.PlaneGeometry(2, 10), whiteMat)
  hRight.rotation.x = -Math.PI / 2
  hRight.position.set(HELIPAD_POS.x + 3, 0.03, HELIPAD_POS.z)
  scene.add(hRight)

  const hMid = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), whiteMat)
  hMid.rotation.x = -Math.PI / 2
  hMid.position.set(HELIPAD_POS.x, 0.03, HELIPAD_POS.z)
  scene.add(hMid)

  // Terminal buildings
  const buildings = [
    { w: 40, h: 15, d: 20, x: -60, z: -60, color: 0x888888 },
    { w: 30, h: 20, d: 15, x: -30, z: -70, color: 0x777777 },
    { w: 50, h: 10, d: 25, x: 20, z: -55, color: 0x999999 },
    { w: 20, h: 25, d: 20, x: 70, z: -65, color: 0x666688 },
    { w: 15, h: 12, d: 15, x: -80, z: -50, color: 0x886666 },
  ]
  for (const b of buildings) {
    const geo = new THREE.BoxGeometry(b.w, b.h, b.d)
    const mat = new THREE.MeshLambertMaterial({ color: b.color })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(b.x, b.h / 2, b.z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)
  }

  // Lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.6))

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.0)
  dirLight.position.set(100, 200, 100)
  dirLight.castShadow = true
  dirLight.shadow.camera.left = -200
  dirLight.shadow.camera.right = 200
  dirLight.shadow.camera.top = 200
  dirLight.shadow.camera.bottom = -200
  dirLight.shadow.mapSize.setScalar(2048)
  scene.add(dirLight)

  // Sky and fog
  scene.fog = new THREE.Fog(0x87ceeb, 300, 600)
  scene.background = new THREE.Color(0x87ceeb)

  return { ground }
}
