export function launchConfetti() {
  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.inset = '0'
  container.style.pointerEvents = 'none'
  container.style.zIndex = '99999'
  document.body.appendChild(container)

  const colors = ['#f97316', '#ec4899', '#3b82f6', '#10b981', '#8b5cf6', '#eab308']
  const count = 90
  const W = window.innerWidth
  const H = window.innerHeight

  for (let i = 0; i < count; i++) {
    const el = document.createElement('div')
    el.style.position = 'absolute'
    el.style.width = `${Math.random() * 8 + 6}px`
    el.style.height = `${Math.random() * 12 + 6}px`
    el.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)]
    el.style.borderRadius = '3px'

    // Spawn across the bottom or center depending on variance
    const startX = W * (0.3 + Math.random() * 0.4)
    const startY = H + 10

    el.style.left = `${startX}px`
    el.style.top = `${startY}px`

    const angle = (Math.random() * 50 + 65) * (Math.PI / 180) // Angle of projection
    const speed = Math.random() * 18 + 12
    const vx = Math.cos(angle) * speed * (Math.random() > 0.5 ? 1 : -1)
    let vy = -Math.sin(angle) * speed

    container.appendChild(el)

    let posX = startX
    let posY = startY
    let rotation = Math.random() * 360
    const rotSpeed = Math.random() * 12 - 6
    const gravity = 0.45
    let opacity = 1.0

    const updateParticle = () => {
      posX += vx
      vy += gravity
      posY += vy
      rotation += rotSpeed
      opacity -= 0.012

      el.style.transform = `translate3d(${posX - startX}px, ${posY - startY}px, 0) rotate(${rotation}deg)`
      el.style.opacity = opacity

      if (opacity > 0 && posY < H + 100) {
        requestAnimationFrame(updateParticle)
      } else {
        el.remove()
      }
    }
    requestAnimationFrame(updateParticle)
  }

  setTimeout(() => {
    container.remove()
  }, 2500)
}
