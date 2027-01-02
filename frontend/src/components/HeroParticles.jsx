import { useEffect, useRef } from 'react'

function createParticle(width, height) {
  const pick = Math.random()
  const type = pick < 0.55 ? 'flake' : pick < 0.85 ? 'mote' : 'sparkle'
  return {
    type,
    x: Math.random() * width,
    y: Math.random() * height,
    size:
      type === 'flake'
        ? 1.5 + Math.random() * 3
        : type === 'mote'
          ? 1 + Math.random() * 2
          : 2.5 + Math.random() * 3,
    speed: 5 + Math.random() * 13,
    sway: 4 + Math.random() * 14,
    phase: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.15,
    alpha: 0.35 + Math.random() * 0.4,
    color: Math.random() > 0.5 ? '#E8DCC4' : '#A78BFA',
  }
}

function drawSparkle(context, x, y, size, rotation, color, alpha) {
  context.save()
  context.translate(x, y)
  context.rotate(rotation)
  context.globalAlpha = alpha * 0.16
  context.fillStyle = color
  context.beginPath()
  context.arc(0, 0, size * 1.7, 0, Math.PI * 2)
  context.fill()
  context.globalAlpha = alpha
  context.fillStyle = color
  context.beginPath()
  context.moveTo(0, -size)
  context.quadraticCurveTo(size * 0.16, -size * 0.16, size, 0)
  context.quadraticCurveTo(size * 0.16, size * 0.16, 0, size)
  context.quadraticCurveTo(-size * 0.16, size * 0.16, -size, 0)
  context.quadraticCurveTo(-size * 0.16, -size * 0.16, 0, -size)
  context.fill()
  context.restore()
}

function HeroParticles() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) {
      return undefined
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let particles = []
    let frameId = 0
    let previousTime = 0
    let elapsed = 0

    function draw(time, delta) {
      context.clearRect(0, 0, width, height)

      for (const particle of particles) {
        if (!motionQuery.matches) {
          particle.y -= particle.speed * delta
          particle.x +=
            Math.sin(elapsed * 0.0005 + particle.phase) *
            particle.sway *
            delta
          particle.rotation += particle.spin * delta
          if (particle.y < -12) {
            particle.y = height + Math.random() * 18
            particle.x = Math.random() * width
          }
          if (particle.x < -12) particle.x = width + 8
          if (particle.x > width + 12) particle.x = -8
        }

        const y = ((particle.y % height) + height) % height

        if (particle.type === 'flake') {
          const pulse = 0.82 + Math.sin(time * 0.001 + particle.phase) * 0.12
          context.save()
          context.globalAlpha = particle.alpha * pulse
          context.fillStyle = 'rgba(232, 220, 196, 0.12)'
          context.beginPath()
          context.arc(particle.x, y, particle.size * 1.8, 0, Math.PI * 2)
          context.fill()
          context.fillStyle = 'rgba(232, 220, 196, 0.34)'
          context.beginPath()
          context.arc(particle.x, y, particle.size * 1.2, 0, Math.PI * 2)
          context.fill()
          context.fillStyle = '#E8DCC4'
          context.beginPath()
          context.arc(particle.x, y, particle.size * 0.72, 0, Math.PI * 2)
          context.fill()
          context.restore()
        } else if (particle.type === 'mote') {
          const pulse = 0.45 + (Math.sin(time * 0.002 + particle.phase) + 1) * 0.25
          context.save()
          context.globalAlpha = pulse
          context.fillStyle = 'rgba(139, 92, 246, 0.12)'
          context.beginPath()
          context.arc(particle.x, y, particle.size * 2.8, 0, Math.PI * 2)
          context.fill()
          context.fillStyle = 'rgba(139, 92, 246, 0.28)'
          context.beginPath()
          context.arc(particle.x, y, particle.size * 1.65, 0, Math.PI * 2)
          context.fill()
          context.fillStyle = '#A78BFA'
          context.beginPath()
          context.arc(particle.x, y, particle.size, 0, Math.PI * 2)
          context.fill()
          context.restore()
        } else {
          const twinkle = 0.4 + (Math.sin(time * 0.0015 + particle.phase) + 1) * 0.3
          drawSparkle(
            context,
            particle.x,
            y,
            particle.size,
            particle.rotation,
            particle.color,
            twinkle,
          )
        }
      }
    }

    function animate(time) {
      const delta = previousTime
        ? Math.min((time - previousTime) / 1000, 0.04)
        : 0
      previousTime = time
      elapsed += delta * 1000
      draw(time, delta)
      if (!motionQuery.matches) {
        frameId = window.requestAnimationFrame(animate)
      }
    }

    function resize() {
      const bounds = canvas.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.max(1, Math.round(width * pixelRatio))
      canvas.height = Math.max(1, Math.round(height * pixelRatio))
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      const count = width < 640 ? 25 : 45
      particles = Array.from({ length: count }, () => createParticle(width, height))
      previousTime = 0
      draw(performance.now(), 0)
      if (!motionQuery.matches && !frameId) {
        frameId = window.requestAnimationFrame(animate)
      }
    }

    function updateMotion() {
      window.cancelAnimationFrame(frameId)
      frameId = 0
      previousTime = 0
      draw(performance.now(), 0)
      if (!motionQuery.matches) {
        frameId = window.requestAnimationFrame(animate)
      }
    }

    resize()
    window.addEventListener('resize', resize)
    motionQuery.addEventListener('change', updateMotion)

    return () => {
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('resize', resize)
      motionQuery.removeEventListener('change', updateMotion)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="hero-particles pointer-events-none absolute inset-0 z-[1] size-full"
    />
  )
}

export default HeroParticles
