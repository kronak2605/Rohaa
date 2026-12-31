// Keep the native cursor and move a single, non-interactive layer outside React.
const enabled = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
const glow = document.createElement('div')
glow.className = 'pointer-glow'
glow.setAttribute('aria-hidden', 'true')
let frame = 0
let x = 0
let y = 0
let targetX = 0
let targetY = 0

function follow() {
  x += (targetX - x) * 0.26
  y += (targetY - y) * 0.26
  glow.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
  frame = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.4
    ? requestAnimationFrame(follow) : 0
}

function hide() {
  cancelAnimationFrame(frame)
  frame = 0
  glow.remove()
}

function move(event) {
  if (!enabled.matches || event.pointerType !== 'mouse') return hide()
  const host = event.target.closest?.('dialog[open]') || document.body
  targetX = event.clientX
  targetY = event.clientY
  if (glow.parentNode !== host) {
    host.append(glow)
    x = targetX
    y = targetY
  }
  const interactive = event.target.closest?.('button, a, summary, input, textarea, select')
  glow.classList.toggle('over-control', Boolean(interactive))
  if (!frame) frame = requestAnimationFrame(follow)
}

const events = new AbortController()
const options = { passive: true, signal: events.signal }
document.addEventListener('pointermove', move, options)
document.documentElement.addEventListener('pointerleave', hide, options)
document.addEventListener('keydown', hide, options)
document.addEventListener('visibilitychange', hide, options)
window.addEventListener('blur', hide, options)
enabled.addEventListener('change', hide, options)
if (import.meta.hot) import.meta.hot.dispose(() => {
  events.abort()
  hide()
})
