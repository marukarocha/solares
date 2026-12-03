import {
  BoxGeometry,
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  SRGBColorSpace,
  Vector3
} from 'three'

const MAX_PANELS = 120
const PANEL_THICKNESS = 0.06
const PANEL_GAP = 0.04
const DEFAULT_REFERENCE_SIZE = 2

function createPanelTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 220
  canvas.height = 220
  const context = canvas.getContext('2d')

  context.fillStyle = '#102d4a'
  context.fillRect(0, 0, canvas.width, canvas.height)

  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height)
  gradient.addColorStop(0, 'rgba(82, 166, 224, 0.30)')
  gradient.addColorStop(0.48, 'rgba(19, 57, 92, 0.12)')
  gradient.addColorStop(1, 'rgba(8, 31, 55, 0.35)')
  context.fillStyle = gradient
  context.fillRect(0, 0, canvas.width, canvas.height)

  context.strokeStyle = 'rgba(151, 198, 226, 0.38)'
  context.lineWidth = 1.5
  const cells = 5
  for (let index = 1; index < cells; index += 1) {
    const offset = (index / cells) * canvas.width
    context.beginPath()
    context.moveTo(offset, 0)
    context.lineTo(offset, canvas.height)
    context.stroke()
    context.beginPath()
    context.moveTo(0, offset)
    context.lineTo(canvas.width, offset)
    context.stroke()
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function createSolarArray(params) {
  const group = new Group()
  group.name = 'solarArray'

  const panelGeometry = new BoxGeometry(1, PANEL_THICKNESS, 1)
  const frameGeometry = new BoxGeometry(1.018, PANEL_THICKNESS * 0.65, 1.018)
  const panelMaterial = new MeshStandardMaterial({
    map: createPanelTexture(),
    color: new Color('#ffffff'),
    metalness: 0.25,
    roughness: 0.32
  })
  const frameMaterial = new MeshStandardMaterial({
    color: '#c7d0d4',
    metalness: 0.72,
    roughness: 0.3
  })

  const panels = new InstancedMesh(panelGeometry, panelMaterial, MAX_PANELS)
  const frames = new InstancedMesh(frameGeometry, frameMaterial, MAX_PANELS)
  panels.instanceMatrix.setUsage(DynamicDrawUsage)
  frames.instanceMatrix.setUsage(DynamicDrawUsage)
  panels.castShadow = true
  panels.receiveShadow = true
  frames.castShadow = true
  frames.receiveShadow = true
  panels.frustumCulled = false
  frames.frustumCulled = false
  group.add(frames, panels)

  const panelDummy = new Object3D()
  const frameDummy = new Object3D()
  panelDummy.rotation.order = 'YXZ'
  frameDummy.rotation.order = 'YXZ'

  let roofAreas = []
  let panelReference = { width: DEFAULT_REFERENCE_SIZE, depth: DEFAULT_REFERENCE_SIZE, surfaceY: 0 }
  let layout = { slots: [], panelSize: DEFAULT_REFERENCE_SIZE }
  let instanceCount = 0

  function buildRoofLayout() {
    if (roofAreas.length === 0) {
      layout = { slots: [], panelSize: DEFAULT_REFERENCE_SIZE }
      return
    }

    // Usa o tamanho do cubo de referência como dimensão padrão da placa.
    const panelSize = Math.max(0.5, Math.min(panelReference.width, panelReference.depth))
    const step = panelSize + PANEL_GAP
    const origin = roofAreas[0].center
    const axisX = roofAreas[0].xAxis
    const axisZ = roofAreas[0].zAxis

    let minX = Infinity
    let maxX = -Infinity
    let minZ = Infinity
    let maxZ = -Infinity

    roofAreas.forEach((area) => {
      for (const signX of [-1, 1]) {
        for (const signZ of [-1, 1]) {
          const corner = area.center.clone()
            .addScaledVector(area.xAxis, signX * area.width / 2)
            .addScaledVector(area.zAxis, signZ * area.depth / 2)
          const relative = corner.clone().sub(origin)
          const projectedX = relative.dot(axisX)
          const projectedZ = relative.dot(axisZ)
          minX = Math.min(minX, projectedX)
          maxX = Math.max(maxX, projectedX)
          minZ = Math.min(minZ, projectedZ)
          maxZ = Math.max(maxZ, projectedZ)
        }
      }
    })

    const columns = Math.max(1, Math.floor((maxX - minX + PANEL_GAP) / step))
    const rows = Math.max(1, Math.floor((maxZ - minZ + PANEL_GAP) / step))
    const startX = (minX + maxX) / 2 - ((columns - 1) * step) / 2
    const startZ = (minZ + maxZ) / 2 - ((rows - 1) * step) / 2

    const slots = []
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const x = startX + column * step
        const z = startZ + row * step
        const center = origin.clone()
          .addScaledVector(axisX, x)
          .addScaledVector(axisZ, z)

        const centerIsInsideRoof = roofAreas.some((area) => {
          const relative = center.clone().sub(area.center)
          return Math.abs(relative.dot(area.xAxis)) <= area.width / 2
            && Math.abs(relative.dot(area.zAxis)) <= area.depth / 2
        })

        if (centerIsInsideRoof) {
          slots.push({ x: center.x, z: center.z, row, column })
        }
      }
    }

    layout = { slots, panelSize }
  }

  function updateVisual() {
    const capacity = layout.slots.length
    const panelCount = Math.min(capacity, Math.max(0, Math.round(params.panelCount)))
    if (panelCount === 0 || capacity === 0) {
      instanceCount = 0
      panels.count = 0
      frames.count = 0
      panels.visible = false
      frames.visible = false
      return
    }

    const tilt = Math.max(0, Math.min(60, params.panelTilt)) * (Math.PI / 180)
    const yaw = (params.northOffset - params.panelAzimuth) * (Math.PI / 180)
    const panelSize = layout.panelSize
    const rotation = new Quaternion().setFromEuler(new Euler(0, yaw, tilt, 'YXZ'))
    const normal = new Vector3(0, 1, 0).applyQuaternion(rotation)
    const panelCenterY = panelReference.surfaceY
      + (panelSize / 2) * Math.sin(tilt)
      + (PANEL_THICKNESS / 2) * Math.cos(tilt)

    // Mantém as linhas e colunas alinhadas em uma única malha sobre o telhado.
    const selectedSlots = layout.slots.slice(0, panelCount)

    selectedSlots.forEach((slot, index) => {
      panelDummy.position.set(slot.x, panelCenterY, slot.z).addScaledVector(normal, 0.012)
      panelDummy.quaternion.copy(rotation)
      panelDummy.scale.set(panelSize, 1, panelSize)
      panelDummy.updateMatrix()
      panels.setMatrixAt(index, panelDummy.matrix)

      frameDummy.position.set(slot.x, panelCenterY, slot.z).addScaledVector(normal, -0.014)
      frameDummy.quaternion.copy(rotation)
      frameDummy.scale.set(panelSize, 1, panelSize)
      frameDummy.updateMatrix()
      frames.setMatrixAt(index, frameDummy.matrix)
    })

    instanceCount = selectedSlots.length
    panels.count = instanceCount
    frames.count = instanceCount
    panels.visible = true
    frames.visible = true
    panels.instanceMatrix.needsUpdate = true
    frames.instanceMatrix.needsUpdate = true
    panels.computeBoundingSphere()
    frames.computeBoundingSphere()
  }

  panels.visible = false
  frames.visible = false

  return {
    group,
    setRoofAreas(areas, reference) {
      roofAreas = Array.isArray(areas) ? areas : []
      if (reference) {
        panelReference = {
          width: reference.width || DEFAULT_REFERENCE_SIZE,
          depth: reference.depth || DEFAULT_REFERENCE_SIZE,
          surfaceY: Number.isFinite(reference.surfaceY) ? reference.surfaceY : 0
        }
      }
      buildRoofLayout()
      updateVisual()
    },
    setConfig() {
      updateVisual()
    },
    getRoofCapacity() {
      return layout.slots.length
    },
    getInstanceCount() {
      return instanceCount
    }
  }
}

export { createSolarArray }
