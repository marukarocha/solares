import { getPosition } from 'suncalc'
import { calculateDayProfile, calculateSolarSnapshot, WEATHER_CONDITIONS } from './solarEnergy.js'
import { createReport } from '../../ui/report.js'

const LOCATION_PRESETS = [
  { label: 'Manaus, AM', latitude: -3.119, longitude: -60.0217 },
  { label: 'Belém, PA', latitude: -1.4558, longitude: -48.4902 },
  { label: 'Porto Velho, RO', latitude: -8.7619, longitude: -63.9039 },
  { label: 'Rio Branco, AC', latitude: -9.9754, longitude: -67.8249 },
  { label: 'Macapá, AP', latitude: 0.0349, longitude: -51.0694 },
  { label: 'Boa Vista, RR', latitude: 2.8235, longitude: -60.6758 },
  { label: 'Palmas, TO', latitude: -10.1689, longitude: -48.3317 },
  { label: 'Salvador, BA', latitude: -12.9777, longitude: -38.5016 },
  { label: 'Recife, PE', latitude: -8.0476, longitude: -34.877 },
  { label: 'Fortaleza, CE', latitude: -3.7319, longitude: -38.5267 },
  { label: 'São Luís, MA', latitude: -2.5307, longitude: -44.3068 },
  { label: 'Maceió, AL', latitude: -9.6658, longitude: -35.7353 },
  { label: 'João Pessoa, PB', latitude: -7.1195, longitude: -34.845 },
  { label: 'Natal, RN', latitude: -5.7945, longitude: -35.211 },
  { label: 'Teresina, PI', latitude: -5.0892, longitude: -42.8016 },
  { label: 'Aracaju, SE', latitude: -10.9472, longitude: -37.0731 },
  { label: 'Brasília, DF', latitude: -15.7939, longitude: -47.8828 },
  { label: 'Goiânia, GO', latitude: -16.6869, longitude: -49.2648 },
  { label: 'Cuiabá, MT', latitude: -15.6014, longitude: -56.0979 },
  { label: 'Campo Grande, MS', latitude: -20.4697, longitude: -54.6201 },
  { label: 'São Paulo, SP', latitude: -23.5505, longitude: -46.6333 },
  { label: 'Rio de Janeiro, RJ', latitude: -22.9068, longitude: -43.1729 },
  { label: 'Belo Horizonte, MG', latitude: -19.9167, longitude: -43.9345 },
  { label: 'Vitória, ES', latitude: -20.3155, longitude: -40.3128 },
  { label: 'Curitiba, PR', latitude: -25.4284, longitude: -49.2733 },
  { label: 'Florianópolis, SC', latitude: -27.5954, longitude: -48.548 },
  { label: 'Porto Alegre, RS', latitude: -30.0346, longitude: -51.2177 }
]

function createGUI(params, ambientLight, sunLight, sunHelper, shadowCameraHelper, sunPath, controls, skyControl, cameraControl, postProcessing = null, solarArray = null) {
  const $ = (selector) => document.querySelector(selector)
  const $$ = (selector) => Array.from(document.querySelectorAll(selector))

  const ui = {
    play: $('#play-toggle'),
    timeSlider: $('#time-slider'),
    clock: $('#clock'),
    dateLabel: $('#date-label'),
    dateInput: $('#date-input'),
    sunStatus: $('#sun-status'),
    sunStatusText: $('#sun-status-text'),
    speed: $('#speed-select'),
    now: $('#now-button'),
    settingsToggle: $('#settings-toggle'),
    settingsPanel: $('#settings-panel'),
    drawerBackdrop: $('#drawer-backdrop'),
    settingsClose: $('#settings-close'),
    locationPreset: $('#location-preset'),
    useCurrentLocation: $('#use-current-location'),
    locationStatus: $('#location-status'),
    latitude: $('#latitude-input'),
    longitude: $('#longitude-input'),
    northOffset: $('#north-offset'),
    northOffsetValue: $('#north-offset-value'),
    showDayPath: $('#show-day-path'),
    showSunSurface: $('#show-sun-surface'),
    showAnalemmas: $('#show-analemmas'),
    exposure: $('#exposure'),
    exposureValue: $('#exposure-value'),
    sunIntensity: $('#sun-intensity'),
    sunIntensityValue: $('#sun-intensity-value'),
    ambientIntensity: $('#ambient-intensity'),
    ambientIntensityValue: $('#ambient-intensity-value'),
    reset: $('#reset-settings'),
    viewButtons: $$('[data-view]'),
    solarPower: $('#solar-power'),
    solarGaugeFill: $('#solar-gauge-fill'),
    solarLive: $('#solar-live'),
    solarCapacity: $('#solar-capacity'),
    solarCapacitySettings: $('#solar-capacity-settings'),
    solarToday: $('#solar-today'),
    solarIrradiance: $('#solar-irradiance'),
    solarDailySavings: $('#solar-daily-savings'),
    solarMonthlySavings: $('#solar-monthly-savings'),
    solarTariffLabel: $('#solar-tariff-label'),
    energyTariff: $('#energy-tariff'),
    systemCost: $('#system-cost'),
    weatherButtons: $$('[data-weather]'),
    solarForecastLine: $('#solar-forecast-line'),
    solarCurveArea: $('#solar-curve-area'),
    solarCurveLine: $('#solar-curve-line'),
    solarEfficiencyLine: $('#solar-efficiency-line'),
    solarEfficiencyValue: $('#solar-efficiency-value'),
    solarNowLine: $('#solar-now-line'),
    solarNowDot: $('#solar-now-dot'),
    solarNowHalo: $('#solar-now-halo'),
    panelCount: $('#panel-count'),
    panelCountOutput: $('#panel-count-output'),
    panelMinus: $('#panel-minus'),
    panelPlus: $('#panel-plus'),
    panelCountNumber: $('#panel-count-number'),
    panelLimitLabel: $('#panel-limit-label'),
    panelLimitSettings: $('#panel-limit-settings'),
    panelWattage: $('#panel-wattage'),
    panelTilt: $('#panel-tilt'),
    panelTiltValue: $('#panel-tilt-value'),
    panelAzimuth: $('#panel-azimuth'),
    systemEfficiency: $('#system-efficiency'),
    systemEfficiencyValue: $('#system-efficiency-value'),
    openSolarSettings: $('#open-solar-settings')
  }

  // The interface must not break if a control is removed from the markup.
  const on = (element, event, handler) => {
    if (element) element.addEventListener(event, handler)
  }

  const state = {
    scrubbing: false,
    lastSync: 0,
    panelOpen: false,
    energyKey: '',
    dayProfile: null
  }

  const formatNumber = (value, digits = 1) => Number(value).toFixed(digits).replace('.', ',')
  const formatCurrency = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0)

  const pad = (value) => String(value).padStart(2, '0')

  function getDate() {
    return new Date(
      params.year,
      params.month - 1,
      params.day,
      params.hour,
      params.minute,
      0,
      0
    )
  }

  function toDateInputValue(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  }

  function setRangeFill(input) {
    if (!input) return
    const min = Number(input.min || 0)
    const max = Number(input.max || 100)
    const value = Number(input.value || 0)
    input.style.setProperty('--range-progress', `${((value - min) / (max - min)) * 100}%`)
  }

  function setOutput(element, value, suffix = '') {
    if (element) element.textContent = `${value}${suffix}`
  }

  function getSolarConfig() {
    return {
      latitude: Number(params.latitude),
      longitude: Number(params.longitude),
      panelCount: Math.max(0, Math.round(params.panelCount)),
      panelWattage: Math.max(0, Number(params.panelWattage)),
      tiltDeg: Number(params.panelTilt),
      azimuthDeg: Number(params.panelAzimuth),
      systemEfficiency: Number(params.systemEfficiency),
      ambientTemperature: Number(params.ambientTemperature),
      albedo: Number(params.albedo),
      weatherFactor: WEATHER_CONDITIONS[params.weatherCondition]?.factor ?? 1
    }
  }

  function updateSolarChart(profile, currentPower, date, currentEfficiency = 0) {
    if (!ui.solarCurveLine || !ui.solarCurveArea || !profile?.samples?.length) return

    const maxPower = Math.max(0.001, profile.peakPowerKw)
    const currentMinute = date.getHours() * 60 + date.getMinutes()
    const currentX = Math.min(100, (currentMinute / 1440) * 100)
    const powerY = (power) => 32.5 - Math.min(1, Math.max(0, power) / maxPower) * 30
    const elapsedSamples = profile.samples.filter((sample) => sample.minute < currentMinute)
    const elapsedPoint = { minute: currentMinute, powerKw: currentPower, efficiencyPercent: currentEfficiency }
    const liveSamples = [...elapsedSamples, elapsedPoint]
    const forecastSamples = [
      elapsedPoint,
      ...profile.samples.filter((sample) => sample.minute > currentMinute)
    ]

    const livePoints = liveSamples.map((sample) => {
      const x = (sample.minute / 1440) * 100
      return `${x.toFixed(2)},${powerY(sample.powerKw).toFixed(2)}`
    })
    const forecastPoints = forecastSamples.map((sample) => {
      const x = (sample.minute / 1440) * 100
      return `${x.toFixed(2)},${powerY(sample.powerKw).toFixed(2)}`
    })

    ui.solarCurveLine.setAttribute('d', livePoints.length > 1 ? `M ${livePoints.join(' L ')}` : '')
    ui.solarCurveArea.setAttribute('d', livePoints.length > 1
      ? `M ${livePoints[0].split(',')[0]},34 L ${livePoints.join(' L ')} L ${currentX.toFixed(2)},34 Z`
      : '')
    if (ui.solarForecastLine) {
      ui.solarForecastLine.setAttribute('d', forecastPoints.length > 1 ? `M ${forecastPoints.join(' L ')}` : '')
    }

    const efficiencyPoints = liveSamples
      .filter((sample) => sample.efficiencyPercent > 0)
      .map((sample) => {
        const x = (sample.minute / 1440) * 100
        const y = 32.5 - Math.min(1, sample.efficiencyPercent / 100) * 30
        return `${x.toFixed(2)},${y.toFixed(2)}`
      })
    if (ui.solarEfficiencyLine) {
      ui.solarEfficiencyLine.setAttribute('d', efficiencyPoints.length > 1 ? `M ${efficiencyPoints.join(' L ')}` : '')
    }

    const currentY = powerY(currentPower)
    if (ui.solarNowLine) {
      ui.solarNowLine.setAttribute('x1', String(currentX))
      ui.solarNowLine.setAttribute('x2', String(currentX))
      ui.solarNowLine.setAttribute('y1', '1')
      ui.solarNowLine.setAttribute('y2', '34')
    }
    if (ui.solarNowDot) {
      ui.solarNowDot.setAttribute('cx', String(currentX))
      ui.solarNowDot.setAttribute('cy', String(currentY))
    }
    if (ui.solarNowHalo) {
      ui.solarNowHalo.setAttribute('cx', String(currentX))
      ui.solarNowHalo.setAttribute('cy', String(currentY))
    }
  }

  function syncSolarInterface(date) {
    const roofCapacity = solarArray?.getRoofCapacity?.() || 0
    const panelLimit = roofCapacity > 0 ? roofCapacity : 120

    if (roofCapacity > 0 && params.panelCount > roofCapacity) {
      params.panelCount = roofCapacity
      if (solarArray) solarArray.setConfig()
      state.energyKey = ''
    }

    if (ui.panelCount) {
      ui.panelCount.max = String(panelLimit)
      ui.panelPlus.disabled = params.panelCount >= panelLimit
      ui.panelMinus.disabled = params.panelCount <= 0
    }
    if (ui.panelCountNumber) ui.panelCountNumber.max = String(panelLimit)
    if (ui.panelLimitLabel) {
      ui.panelLimitLabel.textContent = roofCapacity > 0
        ? `máx. ${roofCapacity} no telhado`
        : 'calculando área do telhado'
    }
    if (ui.panelLimitSettings) {
      ui.panelLimitSettings.textContent = roofCapacity > 0
        ? `Máximo de ${roofCapacity} placas nesta área de telhado.`
        : 'Calculando a capacidade das áreas do telhado…'
    }

    const config = getSolarConfig()
    const snapshot = calculateSolarSnapshot(date, config)
    const energyKey = [
      date.getFullYear(),
      date.getMonth() + 1,
      date.getDate(),
      config.latitude.toFixed(4),
      config.longitude.toFixed(4),
      config.panelCount,
      config.panelWattage,
      config.tiltDeg,
      config.azimuthDeg,
      config.systemEfficiency,
      params.weatherCondition
    ].join('|')

    if (!state.dayProfile || state.energyKey !== energyKey) {
      state.dayProfile = calculateDayProfile(date, config)
      state.energyKey = energyKey
    }

    if (ui.solarPower) ui.solarPower.textContent = formatNumber(snapshot.powerKw, 2)
    const capacityPercent = snapshot.capacityKw > 0 ? (snapshot.powerKw / snapshot.capacityKw) * 100 : 0
    if (ui.solarGaugeFill) ui.solarGaugeFill.style.width = `${Math.min(100, capacityPercent)}%`

    const isNight = snapshot.altitudeDeg <= 0
    if (ui.solarLive) {
      ui.solarLive.dataset.night = String(isNight)
      ui.solarLive.lastChild.textContent = isNight ? ' Noturno' : ' Ao vivo'
    }
    if (ui.solarCapacity) ui.solarCapacity.textContent = `${formatNumber(snapshot.capacityKw, 1)} kWp`
    if (ui.solarCapacitySettings) ui.solarCapacitySettings.textContent = `${formatNumber(snapshot.capacityKw, 1)} kWp`
    if (ui.solarToday) ui.solarToday.textContent = `${formatNumber(state.dayProfile.totalEnergyKwh, 1)} kWh`
    if (ui.solarIrradiance) ui.solarIrradiance.textContent = `${Math.round(snapshot.irradiance)} W/m²`
    if (ui.solarEfficiencyValue) {
      ui.solarEfficiencyValue.textContent = snapshot.efficiencyPercent > 0
        ? `${Math.round(snapshot.efficiencyPercent)}%`
        : '—'
    }

    const energyTariff = Math.max(0, Number(params.energyTariff) || 0)
    const dailySavings = state.dayProfile.totalEnergyKwh * energyTariff
    if (ui.solarDailySavings) ui.solarDailySavings.textContent = formatCurrency(dailySavings)
    if (ui.solarMonthlySavings) ui.solarMonthlySavings.textContent = `≈ ${formatCurrency(dailySavings * 30)}/mês`
    if (ui.solarTariffLabel) ui.solarTariffLabel.textContent = `${formatCurrency(energyTariff)}/kWh`
    if (ui.energyTariff && document.activeElement !== ui.energyTariff) {
      ui.energyTariff.value = String(energyTariff)
    }

    if (ui.panelCount && document.activeElement !== ui.panelCount) {
      ui.panelCount.value = String(config.panelCount)
    }
    setRangeFill(ui.panelCount)
    setOutput(ui.panelCountOutput, config.panelCount)

    if (ui.panelCountNumber && document.activeElement !== ui.panelCountNumber) {
      ui.panelCountNumber.value = String(config.panelCount)
    }
    if (ui.panelWattage && document.activeElement !== ui.panelWattage) {
      ui.panelWattage.value = String(config.panelWattage)
    }
    if (ui.panelTilt && document.activeElement !== ui.panelTilt) {
      ui.panelTilt.value = String(config.tiltDeg)
    }
    setRangeFill(ui.panelTilt)
    setOutput(ui.panelTiltValue, `${Math.round(config.tiltDeg)}°`)
    if (ui.panelAzimuth) ui.panelAzimuth.value = String(config.azimuthDeg)

    if (ui.systemEfficiency && document.activeElement !== ui.systemEfficiency) {
      ui.systemEfficiency.value = String(Math.round(config.systemEfficiency * 100))
    }
    setRangeFill(ui.systemEfficiency)
    setOutput(ui.systemEfficiencyValue, `${Math.round(config.systemEfficiency * 100)}%`)

    ui.weatherButtons.forEach((button) => {
      const active = button.dataset.weather === params.weatherCondition
      button.classList.toggle('is-active', active)
      button.setAttribute('aria-pressed', String(active))
    })

    if (ui.systemCost && document.activeElement !== ui.systemCost) {
      ui.systemCost.value = String(params.systemCost)
    }

    updateSolarChart(state.dayProfile, snapshot.powerKw, date, snapshot.efficiencyPercent)
    return snapshot
  }

  function syncInterface(force = false) {
    const date = getDate()
    const time = `${pad(params.hour)}:${pad(params.minute)}`
    const formattedDate = new Intl.DateTimeFormat('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short'
    }).format(date).replace('.', '')

    if (ui.clock) ui.clock.textContent = time
    if (ui.dateLabel) ui.dateLabel.textContent = formattedDate

    if (ui.timeSlider) {
      const minutes = params.hour * 60 + params.minute
      if (!state.scrubbing || force) ui.timeSlider.value = String(minutes)
      setRangeFill(ui.timeSlider)
    }

    const sunPosition = getPosition(date, params.latitude, params.longitude)
    const altitude = sunPosition.altitude * (180 / Math.PI)
    const isDay = altitude > -0.833
    const altitudeText = `${altitude >= 0 ? '+' : ''}${altitude.toFixed(1)}°`

    if (ui.sunStatus) {
      ui.sunStatus.dataset.night = String(!isDay)
      ui.sunStatus.title = isDay
        ? `Sol acima do horizonte: ${altitudeText}`
        : `Sol abaixo do horizonte: ${altitudeText}`
    }
    if (ui.sunStatusText) {
      ui.sunStatusText.textContent = isDay ? `Sol ${altitudeText}` : `Noite • ${altitudeText}`
    }

    if (ui.latitude && document.activeElement !== ui.latitude) {
      ui.latitude.value = Number(params.latitude).toFixed(4)
    }
    if (ui.longitude && document.activeElement !== ui.longitude) {
      ui.longitude.value = Number(params.longitude).toFixed(4)
    }
    if (ui.northOffset && document.activeElement !== ui.northOffset) {
      ui.northOffset.value = String(params.northOffset)
    }
    setRangeFill(ui.northOffset)
    setOutput(ui.northOffsetValue, `${Math.round(params.northOffset)}°`)

    if (ui.showDayPath) ui.showDayPath.checked = params.showSunDayPath
    if (ui.showSunSurface) ui.showSunSurface.checked = params.showSunSurface
    if (ui.showAnalemmas) ui.showAnalemmas.checked = params.showAnalemmas

    if (ui.exposure) ui.exposure.value = String(skyControl.exposure)
    setRangeFill(ui.exposure)
    setOutput(ui.exposureValue, Number(skyControl.exposure).toFixed(1))

    if (ui.sunIntensity) ui.sunIntensity.value = String(sunLight.intensity)
    setRangeFill(ui.sunIntensity)
    setOutput(ui.sunIntensityValue, Number(sunLight.intensity).toFixed(1))

    if (ui.ambientIntensity) ui.ambientIntensity.value = String(ambientLight.intensity)
    setRangeFill(ui.ambientIntensity)
    setOutput(ui.ambientIntensityValue, Number(ambientLight.intensity).toFixed(1))

    if (ui.dateInput) ui.dateInput.value = toDateInputValue(date)
    syncSolarInterface(date)
  }

  function updatePlayState() {
    const playing = Boolean(params.animateTime)
    document.body.dataset.playing = String(playing)
    if (ui.play) {
      ui.play.setAttribute('aria-label', playing ? 'Pausar passagem do tempo' : 'Iniciar passagem do tempo')
      ui.play.setAttribute('title', playing ? 'Pausar' : 'Reproduzir')
    }
  }

  function applyDateFromInputs() {
    const time = Number(ui.timeSlider?.value || 0)
    params.hour = Math.floor(time / 60)
    params.minute = time % 60
    sunPath.updateHour()
    syncInterface(true)
  }

  on(ui.play, 'click', () => {
    params.animateTime = !params.animateTime
    updatePlayState()
  })

  on(ui.timeSlider, 'input', () => {
    state.scrubbing = true
    applyDateFromInputs()
  })

  on(ui.timeSlider, 'change', () => {
    state.scrubbing = false
    applyDateFromInputs()
  })

  on(ui.speed, 'change', () => {
    params.timeSpeed = Number(ui.speed.value)
  })

  on(ui.now, 'click', () => {
    const now = new Date()
    params.year = now.getFullYear()
    params.month = now.getMonth() + 1
    params.day = now.getDate()
    params.hour = now.getHours()
    params.minute = now.getMinutes()
    sunPath.updateMonth()
    syncInterface(true)
  })

  on($('#date-input'), 'change', (event) => {
    const [year, month, day] = event.target.value.split('-').map(Number)
    if (!year || !month || !day) return
    params.year = year
    params.month = month
    params.day = day
    sunPath.updateMonth()
    syncInterface(true)
  })

  ui.viewButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const view = button.dataset.view
      if (view === 'first') cameraControl.firstPerson()
      else cameraControl.birdView()

      ui.viewButtons.forEach((item) => {
        const active = item === button
        item.classList.toggle('is-active', active)
        item.setAttribute('aria-pressed', String(active))
      })
    })
  })

  function setPanelOpen(open) {
    state.panelOpen = open
    document.body.classList.toggle('panel-open', open)
    if (ui.settingsPanel) ui.settingsPanel.setAttribute('aria-hidden', String(!open))
    if (ui.drawerBackdrop) ui.drawerBackdrop.hidden = !open
    if (ui.settingsToggle) ui.settingsToggle.setAttribute('aria-expanded', String(open))
    if (open) {
      syncInterface(true)
      requestAnimationFrame(() => ui.settingsClose?.focus())
    } else {
      ui.settingsToggle?.focus()
    }
  }

  on(ui.settingsToggle, 'click', () => setPanelOpen(!state.panelOpen))
  on(ui.settingsClose, 'click', () => setPanelOpen(false))
  on(ui.drawerBackdrop, 'click', () => setPanelOpen(false))

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.panelOpen) setPanelOpen(false)
    if (event.code === 'Space' && event.target === document.body) {
      event.preventDefault()
      params.animateTime = !params.animateTime
      updatePlayState()
    }
  })

  function setLocationStatus(message, status = '') {
    if (!ui.locationStatus) return
    ui.locationStatus.textContent = message
    ui.locationStatus.dataset.status = status
  }

  on(ui.useCurrentLocation, 'click', () => {
    if (!navigator.geolocation) {
      setLocationStatus('Seu navegador não oferece suporte à geolocalização.', 'error')
      return
    }

    ui.useCurrentLocation.disabled = true
    setLocationStatus('Obtendo sua localização…', 'loading')

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude
        const longitude = position.coords.longitude
        const accuracy = Math.round(position.coords.accuracy)
        params.latitude = latitude
        params.longitude = longitude
        const matchingPreset = LOCATION_PRESETS.find(
          (item) => Math.abs(item.latitude - latitude) < 0.05 && Math.abs(item.longitude - longitude) < 0.05
        )
        if (ui.locationPreset) ui.locationPreset.value = matchingPreset?.label || 'custom'
        sunPath.updateLocation()
        state.energyKey = ''
        syncInterface(true)
        setLocationStatus(
          `Localização aplicada: ${latitude.toFixed(4)}, ${longitude.toFixed(4)} · precisão de ${accuracy} m.`,
          'success'
        )
        ui.useCurrentLocation.disabled = false
      },
      (error) => {
        const messages = {
          [error.PERMISSION_DENIED]: 'Permissão de localização negada. Libere o acesso no navegador.',
          [error.POSITION_UNAVAILABLE]: 'Não foi possível obter sua localização agora.',
          [error.TIMEOUT]: 'A localização demorou demais para responder. Tente novamente.'
        }
        setLocationStatus(messages[error.code] || 'Não foi possível obter sua localização.', 'error')
        ui.useCurrentLocation.disabled = false
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    )
  })

  on(ui.locationPreset, 'change', () => {
    const preset = LOCATION_PRESETS.find((item) => item.label === ui.locationPreset.value)
    if (!preset) return
    params.latitude = preset.latitude
    params.longitude = preset.longitude
    sunPath.updateLocation()
    syncInterface(true)
  })

  function applyCoordinate(input, property, min, max) {
    if (!input) return
    input.addEventListener('change', () => {
      const value = Math.min(max, Math.max(min, Number(input.value)))
      if (!Number.isFinite(value)) return
      params[property] = value
      const matchingPreset = LOCATION_PRESETS.find(
        (item) => Math.abs(item.latitude - params.latitude) < 0.001 && Math.abs(item.longitude - params.longitude) < 0.001
      )
      if (ui.locationPreset) ui.locationPreset.value = matchingPreset?.label || 'custom'
      sunPath.updateLocation()
      syncInterface(true)
    })
  }

  applyCoordinate(ui.latitude, 'latitude', -90, 90)
  applyCoordinate(ui.longitude, 'longitude', -180, 180)

  on(ui.northOffset, 'input', () => {
    params.northOffset = Number(ui.northOffset.value)
    sunPath.updateNorth()
    if (solarArray) solarArray.setConfig()
    setRangeFill(ui.northOffset)
    setOutput(ui.northOffsetValue, `${Math.round(params.northOffset)}°`)
  })

  function updateSolarLayers() {
    sunPath.updateLocation()
    syncInterface(true)
  }

  on(ui.showDayPath, 'change', () => {
    params.showSunDayPath = ui.showDayPath.checked
    updateSolarLayers()
  })

  on(ui.showSunSurface, 'change', () => {
    params.showSunSurface = ui.showSunSurface.checked
    updateSolarLayers()
  })

  on(ui.showAnalemmas, 'change', () => {
    params.showAnalemmas = ui.showAnalemmas.checked
    updateSolarLayers()
  })

  function applyPanelCount(value) {
    const roofCapacity = solarArray?.getRoofCapacity?.() || 120
    const nextCount = Math.min(roofCapacity, Math.max(0, Math.round(Number(value) || 0)))
    params.panelCount = nextCount
    if (solarArray) solarArray.setConfig()
    state.energyKey = ''
    syncInterface(true)
  }

  function refreshSolarArray() {
    if (solarArray) solarArray.setConfig()
    state.energyKey = ''
    syncInterface(true)
  }

  on(ui.panelCount, 'input', () => applyPanelCount(ui.panelCount.value))
  on(ui.panelMinus, 'click', () => applyPanelCount(params.panelCount - 1))
  on(ui.panelPlus, 'click', () => applyPanelCount(params.panelCount + 1))

  on(ui.panelCountNumber, 'change', () => {
    applyPanelCount(ui.panelCountNumber.value)
  })

  on(ui.panelWattage, 'change', () => {
    const value = Math.min(1000, Math.max(100, Number(ui.panelWattage.value) || 0))
    params.panelWattage = value
    refreshSolarArray()
  })

  on(ui.panelTilt, 'input', () => {
    params.panelTilt = Number(ui.panelTilt.value)
    refreshSolarArray()
  })

  on(ui.panelAzimuth, 'change', () => {
    params.panelAzimuth = Number(ui.panelAzimuth.value)
    refreshSolarArray()
  })

  on(ui.systemEfficiency, 'input', () => {
    params.systemEfficiency = Number(ui.systemEfficiency.value) / 100
    state.energyKey = ''
    syncInterface(true)
  })

  on(ui.energyTariff, 'input', () => {
    const value = Math.min(10, Math.max(0, Number(ui.energyTariff.value) || 0))
    params.energyTariff = value
    syncInterface(true)
  })

  on(ui.systemCost, 'change', () => {
    params.systemCost = Math.max(0, Number(ui.systemCost.value) || 0)
    syncInterface(true)
  })

  ui.weatherButtons.forEach((button) => {
    button.addEventListener('click', () => {
      params.weatherCondition = button.dataset.weather
      state.energyKey = ''
      syncInterface(true)
    })
  })

  on(ui.openSolarSettings, 'click', () => {
    setPanelOpen(true)
    setTimeout(() => {
      document.querySelector('#solar-settings-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 80)
  })

  on(ui.exposure, 'input', () => {
    skyControl.exposure = Number(ui.exposure.value)
    setRangeFill(ui.exposure)
    setOutput(ui.exposureValue, Number(skyControl.exposure).toFixed(1))
  })

  on(ui.sunIntensity, 'input', () => {
    sunLight.intensity = Number(ui.sunIntensity.value)
    setRangeFill(ui.sunIntensity)
    setOutput(ui.sunIntensityValue, Number(sunLight.intensity).toFixed(1))
  })

  on(ui.ambientIntensity, 'input', () => {
    ambientLight.intensity = Number(ui.ambientIntensity.value)
    setRangeFill(ui.ambientIntensity)
    setOutput(ui.ambientIntensityValue, Number(ambientLight.intensity).toFixed(1))
  })

  on(ui.reset, 'click', () => {
    params.showSunDayPath = true
    params.showSunSurface = true
    params.showAnalemmas = true
    params.northOffset = 303
    skyControl.exposure = 2.3
    sunLight.intensity = 1
    ambientLight.intensity = 1
    params.panelCount = solarArray?.getRoofCapacity?.() || 16
    params.panelWattage = 550
    params.panelTilt = 20
    params.panelAzimuth = 0
    params.systemEfficiency = 0.82
    params.energyTariff = 0.95
    params.systemCost = 30000
    params.weatherCondition = 'sunny'
    if (solarArray) solarArray.setConfig()
    sunPath.updateLocation()
    sunPath.updateNorth()
    state.energyKey = ''
    syncInterface(true)
  })

  // Keep the readouts in sync with the animation without doing unnecessary work every frame.
  const gui = {
    tick() {
      const now = performance.now()
      if (now - state.lastSync < 250) return
      state.lastSync = now
      syncInterface()
    },
    refresh() {
      syncInterface(true)
    }
  }

  // Relatório pronto para impressão/PDF com o estado atual da simulação.
  const report = createReport(() => {
    const date = getDate()
    const config = getSolarConfig()
    const snapshot = calculateSolarSnapshot(date, config)
    const dailyEnergyKwh = state.dayProfile?.totalEnergyKwh || 0
    const tariff = Math.max(0, Number(params.energyTariff) || 0)
    const locationLabel = ui.locationPreset && ui.locationPreset.value !== 'custom'
      ? ui.locationPreset.selectedOptions[0]?.textContent || 'Local personalizado'
      : 'Local personalizado'

    return {
      dailyEnergyKwh,
      dailySavings: dailyEnergyKwh * tariff,
      tariff,
      capacityKw: snapshot.capacityKw,
      locationLabel,
      latitude: params.latitude,
      longitude: params.longitude,
      panelCount: params.panelCount,
      panelWattage: params.panelWattage,
      orientationLabel: ui.panelAzimuth?.selectedOptions[0]?.textContent || `${params.panelAzimuth}°`,
      tilt: params.panelTilt,
      efficiency: params.systemEfficiency,
      currentPowerKw: snapshot.powerKw,
      irradiance: snapshot.irradiance,
      weatherLabel: WEATHER_CONDITIONS[params.weatherCondition]?.label || 'Dia de sol',
      systemCost: Math.max(0, Number(params.systemCost) || 0)
    }
  })

  on($('#generate-report'), 'click', () => setPanelOpen(false))

  // Set the initial state after all listeners are attached.
  if (ui.speed) ui.speed.value = String(params.timeSpeed)
  updatePlayState()
  syncInterface(true)

  // Match the initial location to a preset when possible.
  const initialPreset = LOCATION_PRESETS.find(
    (item) => Math.abs(item.latitude - params.latitude) < 0.001 && Math.abs(item.longitude - params.longitude) < 0.001
  )
  if (ui.locationPreset) ui.locationPreset.value = initialPreset?.label || 'custom'

  // Keep the add-on parameters used by the original implementation available to advanced callers.
  gui.params = params
  gui.skyControl = skyControl
  gui.sunHelper = sunHelper
  gui.shadowCameraHelper = shadowCameraHelper
  gui.postProcessing = postProcessing
  gui.report = report

  return gui
}

export { createGUI }
