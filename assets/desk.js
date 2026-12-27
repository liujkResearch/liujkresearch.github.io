const room = document.querySelector('.room')
const scene = document.querySelector('.scene')
const spots = [...document.querySelectorAll('.object')]
const label = document.querySelector('.destination')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
let active
let touch = false

function positionLabel() {
  if (!active) return
  const marker = active.querySelector('i').getBoundingClientRect()
  const center = marker.left + marker.width / 2
  const margin = label.offsetWidth / 2 + 10
  label.style.left = Math.max(margin, Math.min(innerWidth - margin, center)) + 'px'
  label.style.top = (marker.top < 88 ? marker.bottom + 18 : marker.top - label.offsetHeight - 18) + 'px'
}

function show(target) {
  if (active === target) return
  active?.classList.remove('raised')
  active = target
  label.hidden = !target
  if (!target) return
  target.classList.add('raised')
  label.textContent = target.getAttribute('aria-label') + '  ↗'
  label.href = target.href
  positionLabel()
}

function tilt(x, y) {
  if (reduce.matches) return
  scene.style.transform = 'rotateX(' + (-y * 3) + 'deg) rotateY(' + x * 4 + 'deg)'
}

room.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return
  touch = false
  tilt(event.clientX / innerWidth * 2 - 1, event.clientY / innerHeight * 2 - 1)
  show(event.target.closest('.object'))
  positionLabel()
})
room.addEventListener('pointerleave', event => {
  if (event.pointerType !== 'mouse') return
  tilt(0,0)
  if (event.relatedTarget !== label) show(null)
})
room.addEventListener('pointerdown', event => {
  touch = event.pointerType !== 'mouse'
  if (!event.target.closest('.object')) show(null)
})
for (const spot of spots) {
  spot.addEventListener('focus', () => {
    if (!touch) {
      if (spot.matches(':focus-visible')) spot.querySelector('i').scrollIntoView({inline:'center',block:'nearest',behavior:'instant'})
      show(spot)
    }
  })
  spot.addEventListener('blur', () => {
    if (!touch) show(null)
  })
  spot.addEventListener('click', event => {
    if (touch && event.detail && active !== spot) {
      event.preventDefault()
      show(spot)
    }
  })
  spot.addEventListener('transitionend', positionLabel)
}
document.addEventListener('keydown', event => {
  touch = false
  if (event.key === 'Escape') show(null)
})
room.addEventListener('scroll', () => {
  if (active && touch) show(null)
  else positionLabel()
})
function centerDesk() {
  room.scrollLeft = (room.scrollWidth - room.clientWidth) / 2
  positionLabel()
}
centerDesk()
window.addEventListener('resize', centerDesk)
