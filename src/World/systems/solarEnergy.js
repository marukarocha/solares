import { getPosition } from 'suncalc'

const SOLAR_CONSTANT = 1361 // W/m², irradiância extraterrestre média
const DEG_TO_RAD = Math.PI / 180
const RAD_TO_DEG = 180 / Math.PI
const TEMP_COEFFICIENT = -0.0035 // perda por °C acima de 25 °C
const NOCT_RISE = 25 // °C acima da ambiente em 800 W/m²

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export const WEATHER_CONDITIONS = {
  sunny: { label: 'Dia de sol', factor: 1 },
  cloudy: { label: 'Dia nublado', factor: 0.45 },
  rainy: { label: 'Dia de chuva', factor: 0.14 }
}
const normalizeDegrees = (value) => ((value % 360) + 360) % 360

/**
 * Estima a irradiância no plano dos painéis e a potência instantânea.
 * O modelo considera céu limpo, ângulo de incidência, difusa, albedo e temperatura da célula.
 */
export function calculateSolarSnapshot(date, config) {
  const sun = getPosition(date, config.latitude, config.longitude)
  const altitudeDeg = sun.altitude * RAD_TO_DEG
  const altitude = Math.max(0, sun.altitude)
  const tilt = clamp(config.tiltDeg, 0, 90) * DEG_TO_RAD
  const panelAzimuth = normalizeDegrees(config.azimuthDeg)
  // SunCalc mede o azimute a partir do sul, no sentido oeste. Convertemos para 0° = norte.
  const sunAzimuth = normalizeDegrees(sun.azimuth * RAD_TO_DEG + 180)
  const cosAoi = Math.sin(altitude) * Math.cos(tilt)
    + Math.cos(altitude) * Math.sin(tilt) * Math.cos((sunAzimuth - panelAzimuth) * DEG_TO_RAD)

  const capacityKw = Math.max(0, config.panelCount) * Math.max(0, config.panelWattage) / 1000

  if (sun.altitude <= 0 || capacityKw <= 0) {
    return {
      powerKw: 0,
      capacityKw,
      irradiance: 0,
      dni: 0,
      ghi: 0,
      cosAoi: Math.max(0, cosAoi),
      altitudeDeg,
      sunAzimuth,
      cellTemperature: config.ambientTemperature,
      temperatureFactor: 1,
      efficiencyPercent: 0
    }
  }

  // Modelo de céu limpo de Meinel com massa de ar de Kasten-Young.
  const airMass = 1 / (Math.sin(altitude) + 0.50572 * Math.pow(altitudeDeg + 6.07995, -1.6364))
  const dni = SOLAR_CONSTANT * Math.pow(0.7, Math.pow(airMass, 0.678))
  const diffuseHorizontal = 0.1 * dni * Math.sin(altitude)
  const ghi = dni * Math.sin(altitude) + diffuseHorizontal

  const directOnPlane = dni * Math.max(0, cosAoi)
  const diffuseOnPlane = diffuseHorizontal * (1 + Math.cos(tilt)) / 2
  const reflectedOnPlane = ghi * clamp(config.albedo, 0, 1) * (1 - Math.cos(tilt)) / 2
  const weatherFactor = clamp(config.weatherFactor ?? 1, 0, 1)
  const irradiance = Math.max(0, (directOnPlane + diffuseOnPlane + reflectedOnPlane) * weatherFactor)

  const cellTemperature = config.ambientTemperature + (irradiance / 800) * NOCT_RISE
  const temperatureFactor = Math.max(0, 1 + TEMP_COEFFICIENT * (cellTemperature - 25))
  const idealPower = capacityKw * (irradiance / 1000) * clamp(config.systemEfficiency, 0, 1) * temperatureFactor
  const powerKw = clamp(idealPower, 0, capacityKw)
  const efficiencyPercent = clamp(config.systemEfficiency * temperatureFactor * 100, 0, 100)

  return {
    powerKw,
    capacityKw,
    irradiance,
    dni,
    ghi,
    cosAoi: Math.max(0, cosAoi),
    altitudeDeg,
    sunAzimuth,
    cellTemperature,
    temperatureFactor,
    efficiencyPercent
  }
}

/**
 * Gera um perfil de potência para um dia inteiro. O resultado também alimenta
 * o gráfico compacto do painel de geração.
 */
export function calculateDayProfile(date, config, steps = 96) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
  const stepMinutes = 1440 / steps
  const stepHours = stepMinutes / 60
  const samples = []
  let totalEnergyKwh = 0
  let peakPowerKw = 0
  let peakMinute = 0

  for (let index = 0; index < steps; index += 1) {
    const sampleMinute = index * stepMinutes
    const sampleDate = new Date(start.getTime() + sampleMinute * 60000)
    const snapshot = calculateSolarSnapshot(sampleDate, config)
    totalEnergyKwh += snapshot.powerKw * stepHours
    if (snapshot.powerKw > peakPowerKw) {
      peakPowerKw = snapshot.powerKw
      peakMinute = sampleMinute
    }
    samples.push({ minute: sampleMinute, powerKw: snapshot.powerKw, efficiencyPercent: snapshot.efficiencyPercent })
  }

  return {
    samples,
    totalEnergyKwh,
    peakPowerKw,
    peakMinute
  }
}
