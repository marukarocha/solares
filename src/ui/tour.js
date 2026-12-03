const TOUR_KEY = 'renove-tour-seen-v1'

const TOUR_STEPS = [
  {
    target: '.brand',
    placement: 'bottom',
    title: 'Bem-vindo à Renove Energia',
    text: 'Este simulador mostra, em 3D, como a posição do sol influencia a geração da instalação fotovoltaica ao longo do dia.'
  },
  {
    target: '.solar-card',
    placement: 'right',
    title: 'Acompanhe a geração',
    text: 'Aqui você vê a potência instantânea, a energia diária, a irradiância e o ganho estimado em reais com a tarifa configurada.'
  },
  {
    target: '.control-dock',
    placement: 'top',
    title: 'Simule o tempo',
    text: 'Altere o horário, a data e a velocidade para ver o sol, as sombras e a geração mudarem em tempo real.'
  },
  {
    target: '#settings-toggle',
    placement: 'bottom',
    title: 'Personalize a instalação',
    text: 'Em Ajustes você escolhe a localização, a quantidade de placas, a inclinação, a orientação e a tarifa. Depois, gere o relatório do cliente.'
  }
]

export function initTour() {
  const layer = document.querySelector('#tour-layer')
  const spotlight = document.querySelector('#tour-spotlight')
  const tooltip = document.querySelector('#tour-tooltip')
  const stepLabel = document.querySelector('#tour-step')
  const title = document.querySelector('#tour-title')
  const text = document.querySelector('#tour-text')
  const prevButton = document.querySelector('#tour-prev')
  const nextButton = document.querySelector('#tour-next')
  const skipButton = document.querySelector('#tour-skip')
  const startButton = document.querySelector('#tour-start')

  if (!layer || !spotlight || !tooltip || !title || !text) return null

  let active = false
  let currentStep = 0
  let previousFocus = null

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value))
  }

  function positionTooltip(target, placement) {
    const rect = target.getBoundingClientRect()
    const padding = 8
    spotlight.style.left = `${Math.max(0, rect.left - padding)}px`
    spotlight.style.top = `${Math.max(0, rect.top - padding)}px`
    spotlight.style.width = `${Math.min(window.innerWidth, rect.width + padding * 2)}px`
    spotlight.style.height = `${Math.min(window.innerHeight, rect.height + padding * 2)}px`

    tooltip.style.visibility = 'hidden'
    tooltip.style.left = '0px'
    tooltip.style.top = '0px'
    const tooltipWidth = tooltip.offsetWidth
    const tooltipHeight = tooltip.offsetHeight
    const margin = 16

    let left = 0
    let top = 0
    const isMobile = window.innerWidth < 680

    if (isMobile) {
      left = margin
      top = window.innerHeight - tooltipHeight - margin
    } else if (placement === 'right') {
      left = rect.right + 18
      top = clamp(rect.top, margin, window.innerHeight - tooltipHeight - margin)
      if (left + tooltipWidth > window.innerWidth - margin) {
        left = rect.left
        top = rect.bottom + 18
      }
    } else if (placement === 'top') {
      left = clamp(rect.left + rect.width / 2 - tooltipWidth / 2, margin, window.innerWidth - tooltipWidth - margin)
      top = Math.max(margin, rect.top - tooltipHeight - 18)
    } else if (placement === 'bottom') {
      left = clamp(rect.left, margin, window.innerWidth - tooltipWidth - margin)
      top = rect.bottom + 18
    }

    if (top + tooltipHeight > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - tooltipHeight - margin)
    }
    if (left + tooltipWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - tooltipWidth - margin)
    }

    tooltip.style.left = `${left}px`
    tooltip.style.top = `${top}px`
    tooltip.style.visibility = 'visible'
  }

  function renderStep() {
    const step = TOUR_STEPS[currentStep]
    stepLabel.textContent = `Passo ${currentStep + 1} de ${TOUR_STEPS.length}`
    title.textContent = step.title
    text.textContent = step.text
    prevButton.disabled = currentStep === 0
    nextButton.textContent = currentStep === TOUR_STEPS.length - 1 ? 'Concluir' : 'Próximo'

    const target = document.querySelector(step.target)
    if (target) {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
      requestAnimationFrame(() => {
        positionTooltip(target, step.placement)
        nextButton.focus({ preventScroll: true })
      })
    } else {
      spotlight.classList.add('is-hidden')
      tooltip.style.left = '50%'
      tooltip.style.top = '50%'
      tooltip.style.transform = 'translate(-50%, -50%)'
    }
  }

  function finish() {
    if (!active) return
    active = false
    layer.hidden = true
    document.body.classList.remove('tour-open')
    localStorage.setItem(TOUR_KEY, '1')
    window.removeEventListener('resize', reposition)
    previousFocus?.focus?.({ preventScroll: true })
  }

  function reposition() {
    if (!active) return
    const step = TOUR_STEPS[currentStep]
    const target = document.querySelector(step.target)
    if (target) positionTooltip(target, step.placement)
  }

  function start() {
    if (active) return
    active = true
    currentStep = 0
    previousFocus = document.activeElement
    layer.hidden = false
    document.body.classList.add('tour-open')
    window.addEventListener('resize', reposition)
    renderStep()
  }

  function goNext() {
    if (currentStep >= TOUR_STEPS.length - 1) {
      finish()
      return
    }
    currentStep += 1
    renderStep()
  }

  function goPrevious() {
    if (currentStep === 0) return
    currentStep -= 1
    renderStep()
  }

  startButton?.addEventListener('click', start)
  nextButton?.addEventListener('click', goNext)
  prevButton?.addEventListener('click', goPrevious)
  skipButton?.addEventListener('click', finish)

  document.addEventListener('keydown', (event) => {
    if (!active) return
    if (event.key === 'Escape') finish()
    if (event.key === 'ArrowRight') goNext()
    if (event.key === 'ArrowLeft') goPrevious()
  })

  function scheduleAutoTour() {
    if (document.body.classList.contains('report-open')) {
      setTimeout(scheduleAutoTour, 900)
      return
    }
    start()
  }

  if (localStorage.getItem(TOUR_KEY) !== '1') {
    setTimeout(scheduleAutoTour, 1400)
  }

  return { start, finish }
}
