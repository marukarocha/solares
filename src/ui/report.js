const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const numberFormatter = (digits = 1) => new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits
})

const setText = (selector, value) => {
  const element = document.querySelector(selector)
  if (element) element.textContent = value
}

export function createReport(getData) {
  const layer = document.querySelector('#report-layer')
  const closeButton = document.querySelector('#report-close')
  const cancelButton = document.querySelector('#report-cancel')
  const backdrop = document.querySelector('#report-backdrop')
  const printButton = document.querySelector('#report-print')
  const clientInput = document.querySelector('#report-client')
  const trigger = document.querySelector('#generate-report')

  if (!layer) return null

  let isOpen = false
  let previousFocus = null

  function fill(data) {
    const dateLabel = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date())
    const dailyEnergy = Math.max(0, Number(data.dailyEnergyKwh) || 0)
    const dailySavings = Math.max(0, Number(data.dailySavings) || 0)
    const tariff = Math.max(0, Number(data.tariff) || 0)
    const capacity = Math.max(0, Number(data.capacityKw) || 0)

    setText('#report-generated-date', dateLabel)
    setText('#report-daily-energy', `${numberFormatter(1).format(dailyEnergy)} kWh/dia`)
    setText('#report-monthly-energy', `${numberFormatter(1).format(dailyEnergy * 30)} kWh/mês`)
    setText('#report-daily-savings', `${currencyFormatter.format(dailySavings)}/dia`)
    setText('#report-monthly-savings', `${currencyFormatter.format(dailySavings * 30)}/mês`)
    setText('#report-location', data.locationLabel)
    setText('#report-coordinates', `${Number(data.latitude).toFixed(4)}, ${Number(data.longitude).toFixed(4)}`)
    setText('#report-panels', `${data.panelCount} placas`)
    setText('#report-panel-power', `${data.panelWattage} Wp`)
    setText('#report-capacity', `${numberFormatter(1).format(capacity)} kWp`)
    setText('#report-orientation', data.orientationLabel)
    setText('#report-tilt', `${Math.round(data.tilt)}°`)
    setText('#report-efficiency', `${Math.round(data.efficiency * 100)}%`)
    setText('#report-weather', data.weatherLabel || 'Dia de sol')
    setText('#report-tariff', `${currencyFormatter.format(tariff)}/kWh`)
    setText('#report-daily-return', `${currencyFormatter.format(dailySavings)}/dia`)
    setText('#report-monthly-return', `${currencyFormatter.format(dailySavings * 30)}/mês`)
    setText('#report-annual-return', `${currencyFormatter.format(dailySavings * 365)}/ano`)
    setText('#report-current-power', `${numberFormatter(2).format(data.currentPowerKw || 0)} kW`)
    setText('#report-irradiance', `${Math.round(data.irradiance || 0)} W/m²`)

    const annualSavings = dailySavings * 365
    const investment = Math.max(0, Number(data.systemCost) || 0)
    let paybackLabel = '—'
    if (investment === 0) {
      paybackLabel = 'Sem investimento'
    } else if (annualSavings > 0) {
      const totalMonths = Math.ceil((investment / annualSavings) * 12)
      const years = Math.floor(totalMonths / 12)
      const months = totalMonths % 12
      if (years === 0) paybackLabel = `${totalMonths} ${totalMonths === 1 ? 'mês' : 'meses'}`
      else if (months === 0) paybackLabel = `${years} ${years === 1 ? 'ano' : 'anos'}`
      else paybackLabel = `${years} ${years === 1 ? 'ano' : 'anos'} e ${months} ${months === 1 ? 'mês' : 'meses'}`
    }
    setText('#report-investment', currencyFormatter.format(investment))
    setText('#report-payback', paybackLabel)
    setText('#report-return-10', currencyFormatter.format(annualSavings * 10))
    setText('#report-return-25', currencyFormatter.format(annualSavings * 25))
  }

  function open() {
    if (isOpen) return
    isOpen = true
    previousFocus = document.activeElement
    fill(getData())
    layer.hidden = false
    document.body.classList.add('report-open')
    requestAnimationFrame(() => closeButton?.focus())
  }

  function close() {
    if (!isOpen) return
    isOpen = false
    layer.hidden = true
    document.body.classList.remove('report-open')
    previousFocus?.focus?.({ preventScroll: true })
  }

  trigger?.addEventListener('click', open)
  closeButton?.addEventListener('click', close)
  cancelButton?.addEventListener('click', close)
  backdrop?.addEventListener('click', close)
  printButton?.addEventListener('click', () => window.print())

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) close()
  })

  return { open, close }
}
