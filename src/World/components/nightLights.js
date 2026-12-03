import {
  AdditiveBlending,
  Box3,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PointLight,
  SphereGeometry,
  Vector3
} from 'three'
import { getPosition } from 'suncalc'

const RAD_TO_DEG = 180 / Math.PI
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

function smoothstep(value) {
  const t = clamp(value, 0, 1)
  return t * t * (3 - 2 * t)
}

export function createNightLights(house, params, sunPath) {
  const group = new Group()
  group.name = 'nightLights'
  const fixtures = []
  const windowMaterials = new Set()
  const postMaterials = new Set()
  const glowGeometry = new SphereGeometry(1, 12, 8)
  const warmColor = new Color('#ffc477')

  function addFixture(name, position, options = {}) {
    const {
      intensity = 24,
      distance = 14,
      glowScale = 0.17,
      pulse = false
    } = options

    const light = new PointLight(warmColor, 0, distance, 2)
    light.name = `Luz_${name}`
    light.position.copy(position)
    light.castShadow = false

    const glow = new Mesh(
      glowGeometry,
      new MeshBasicMaterial({
        color: warmColor,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: AdditiveBlending
      })
    )
    glow.name = `Brilho_${name}`
    glow.position.copy(position)
    glow.scale.setScalar(glowScale)
    glow.visible = false
    group.add(light, glow)
    fixtures.push({ light, glow, baseIntensity: intensity, glowScale, pulse })
  }

  house.updateWorldMatrix(true, true)
  const buildingBox = new Box3()
  house.traverse((node) => {
    if (node.isMesh && /^(parede|porta|esq|platibanda|piso|laje)/i.test(node.name)) {
      buildingBox.expandByObject(node)
    }
  })
  if (buildingBox.isEmpty()) buildingBox.setFromObject(house)

  const buildingCenter = buildingBox.getCenter(new Vector3())

  // Se o GLB tiver nós de luz nomeados, eles são usados automaticamente.
  const usedNames = new Set()
  house.traverse((node) => {
    if (/^Luz_|^Light/i.test(node.name) && node !== house) {
      node.updateWorldMatrix(true, false)
      const position = new Vector3()
      node.getWorldPosition(position)
      addFixture(node.name.replace(/^Luz_/i, ''), position)
      usedNames.add(node.name)
    }

    if (node.isMesh) {
      const materials = Array.isArray(node.material) ? node.material : [node.material]
      materials.forEach((material) => {
        if (material?.name === 'esq.vidro') {
          material.emissive?.set('#ffb15f')
          material.emissiveIntensity = 0
          material.needsUpdate = true
          windowMaterials.add(material)
        }
      })
    }
  })

  // Fallback para os postes existentes no modelo.
  const postNames = ['poste1', 'post_2', 'post 2']
  const addedPosts = new Set()
  postNames.forEach((name, index) => {
    const post = house.getObjectByName(name)
    if (!post || addedPosts.has(post.uuid)) return
    addedPosts.add(post.uuid)
    post.updateWorldMatrix(true, true)
    const box = new Box3().setFromObject(post)
    const center = box.getCenter(new Vector3())
    const position = new Vector3(center.x, box.max.y + 0.12, center.z)
    addFixture(`poste_${index + 1}`, position, { intensity: 34, distance: 16, glowScale: 0.2, pulse: true })

    // Clona os materiais do poste para pulsar apenas o modelo do poste.
    post.traverse((node) => {
      if (!node.isMesh) return
      const materials = Array.isArray(node.material) ? node.material : [node.material]
      const clonedMaterials = materials.map((material) => {
        const cloned = material.clone()
        cloned.emissive?.set('#ffbd6f')
        cloned.emissiveIntensity = 0
        cloned.needsUpdate = true
        postMaterials.add(cloned)
        return cloned
      })
      node.material = Array.isArray(node.material) ? clonedMaterials : clonedMaterials[0]
    })
  })

  // Luzes internas aproximadas: criam um brilho quente nas fachadas à noite.
  const interiorY = buildingBox.min.y + 3.0
  const fallbackInteriorLights = [
    {
      name: 'sala',
      position: new Vector3(buildingBox.max.x - 2.0, interiorY, buildingBox.max.z + 0.18)
    },
    {
      name: 'quarto',
      position: new Vector3(buildingBox.min.x - 0.18, interiorY, buildingCenter.z + 0.8)
    },
    {
      name: 'garagem',
      position: new Vector3(buildingBox.max.x + 0.18, interiorY, buildingBox.min.z + 2.0)
    }
  ]

  fallbackInteriorLights.forEach(({ name, position }) => {
    if (!usedNames.has(`Luz_${name}`)) {
      addFixture(name, position, { intensity: 42, distance: 13, glowScale: 0.14 })
    }
  })

  function tick() {
    const date = new Date(sunPath.date)
    const sun = getPosition(date, params.latitude, params.longitude)
    const altitude = sun.altitude * RAD_TO_DEG
    const nightFactor = smoothstep((3 - altitude) / 11)
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.0032)

    fixtures.forEach(({ light, glow, baseIntensity, glowScale, pulse: shouldPulse }) => {
      const pulseFactor = shouldPulse ? 0.45 + pulse * 0.55 : 1
      light.intensity = baseIntensity * nightFactor * pulseFactor
      glow.visible = nightFactor > 0.015
      glow.material.opacity = Math.min(0.96, nightFactor * (shouldPulse ? 0.48 + pulse * 0.46 : 0.88))
      const scale = glowScale * (0.75 + nightFactor * 0.35) * (shouldPulse ? 0.82 + pulse * 0.28 : 1)
      glow.scale.setScalar(scale)
    })

    windowMaterials.forEach((material) => {
      material.emissiveIntensity = nightFactor * 1.35
    })

    postMaterials.forEach((material) => {
      material.emissiveIntensity = nightFactor * (0.08 + pulse * 1.2)
    })
  }

  tick()

  return {
    group,
    tick,
    getNightFactor() {
      const sun = getPosition(new Date(sunPath.date), params.latitude, params.longitude)
      return smoothstep((3 - sun.altitude * RAD_TO_DEG) / 11)
    }
  }
}
