import { Vector3 } from 'three'
import { Sky } from 'three/examples/jsm/objects/Sky'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const smoothstep = (value) => {
  const t = clamp(value, 0, 1)
  return t * t * (3 - 2 * t)
}

class DynamicSky {
  constructor(skyControl, sphereLight, renderer) {
    this.skyControl = skyControl
    this.sky = new Sky()
    this.renderer = renderer
    this.sphereLight = sphereLight
    this.sky.scale.setScalar(450000)
  }
  tick() {
    let sunPosition = new Vector3().setFromMatrixPosition(this.sphereLight.matrixWorld)
    if (sunPosition.y < 0) {
      this.sphereLight.children[1].visible = false
    } else {
      this.sphereLight.children[1].visible = true
    }
    const uniforms = this.sky.material.uniforms
    uniforms[ 'turbidity' ].value = this.skyControl.turbidity;
    uniforms[ 'rayleigh' ].value = this.skyControl.rayleigh;
    uniforms[ 'mieCoefficient' ].value = this.skyControl.mieCoefficient;
    uniforms[ 'mieDirectionalG' ].value = this.skyControl.mieDirectionalG;
    uniforms['sunPosition'].value.copy(sunPosition)

    // Escurece o conjunto à noite, mantendo as luzes artificiais evidentes.
    const sunLength = Math.max(0.0001, sunPosition.length())
    const sunHeight = sunPosition.y / sunLength
    const daylight = smoothstep((sunHeight + 0.08) / 0.18)
    this.renderer.toneMappingExposure = this.skyControl.exposure * (0.42 + 0.58 * daylight)
    // console.log(this.sphereLight.position)
  }
}

export { DynamicSky }