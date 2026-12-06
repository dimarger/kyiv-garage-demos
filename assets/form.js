const form = document.querySelector('#request')
const result = document.querySelector('#result')
const service = form.elements.service
const button = form.querySelector('button')
let pending = null

for (const link of document.querySelectorAll('[data-service]')) {
  link.addEventListener('click', () => {
    service.value = link.dataset.service
    setTimeout(() => service.focus({ preventScroll: true }), 50)
  })
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (button.disabled) return
  button.disabled = true
  result.dataset.state = 'sending'
  result.textContent = 'Надсилаємо…'
  const data = {
    garage: form.dataset.garage,
    service: service.value,
    scenario: form.elements.scenario.value,
  }
  const signature = JSON.stringify(data)
  if (pending?.signature !== signature) pending = { signature, id: crypto.randomUUID() }
  try {
    const response = await fetch('https://kyiv-garage-demo-inbox.dimarger.workers.dev/api/requests', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, id: pending.id }),
      signal: AbortSignal.timeout(12000),
    })
    if (!response.ok) throw new Error(response.status === 429 ? 'Забагато заявок. Спробуйте за хвилину.' : 'Не вдалося надіслати заявку.')
    const saved = await response.json()
    result.dataset.state = 'success'
    result.textContent = 'Тестову заявку збережено · № ' + saved.id.slice(0, 8).toUpperCase()
    pending = null
  } catch (error) {
    result.dataset.state = 'error'
    const known = ['Забагато заявок. Спробуйте за хвилину.', 'Не вдалося надіслати заявку.']
    result.textContent = known.includes(error.message) ? error.message : 'Помилка з’єднання. Спробуйте ще раз.'
  } finally {
    button.disabled = false
  }
})
