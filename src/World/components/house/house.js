import { Box3, Quaternion, Vector3 } from 'three'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'
import { setupModel } from './setupModel'

const PANEL_AREA_NAMES = ['areapainel', 'areapainel2']

async function loadHouse() {
  const dracoLoader = new DRACOLoader()
  dracoLoader.setDecoderPath('/draco/1.5.6/')
  const gltfLoader = new GLTFLoader()
  gltfLoader.setDRACOLoader(dracoLoader)
  const houseData = await gltfLoader.loadAsync('/assets/models/House-a.glb')
  const house = setupModel(houseData)

  const reference = house.getObjectByName('referencia2x2metros')
  let panelReference = { width: 2, depth: 2, surfaceY: 0 }

  if (reference) {
    reference.updateWorldMatrix(true, true)
    const referenceBox = new Box3().setFromObject(reference)
    panelReference = {
      width: referenceBox.max.x - referenceBox.min.x,
      depth: referenceBox.max.z - referenceBox.min.z,
      surfaceY: referenceBox.min.y + 0.05
    }
    // O cubo serve apenas como referência de escala e não deve aparecer na cena.
    reference.removeFromParent()
  }

  house.traverse((node) => {
    if (node.isMesh) {
      if (node.material?.name === 'esquadria.vidro') {
        node.castShadow = false
      } else {
        node.castShadow = true
        node.receiveShadow = true
      }
    }
  })

  const box = new Box3().setFromObject(house)
  const center = box.getCenter(new Vector3())
  house.position.x -= center.x
  house.position.z -= center.z
  house.updateWorldMatrix(true, true)

  const panelAreas = PANEL_AREA_NAMES.flatMap((name) => {
    const empty = house.getObjectByName(name)
    if (!empty) return []

    empty.updateWorldMatrix(true, false)
    const center = new Vector3()
    const quaternion = new Quaternion()
    const scale = new Vector3()
    empty.getWorldPosition(center)
    empty.getWorldQuaternion(quaternion)
    empty.getWorldScale(scale)

    return [{
      name,
      center,
      xAxis: new Vector3(1, 0, 0).applyQuaternion(quaternion).normalize(),
      zAxis: new Vector3(0, 0, 1).applyQuaternion(quaternion).normalize(),
      width: Math.abs(scale.x * 2),
      depth: Math.abs(scale.z * 2)
    }]
  })

  if (!reference && panelAreas.length > 0) {
    panelReference.surfaceY = panelAreas[0].center.y - 0.36
  }

  return { house, panelAreas, panelReference }
}

export { loadHouse }
