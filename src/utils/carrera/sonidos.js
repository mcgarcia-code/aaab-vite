// Mi carrera de árbitro: silbato y pique de la pelota, sin archivos de audio
let ac = null
// Hay que llamarla desde un toque: el navegador no deja sonar antes
export const prepararSonido = () => {
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)()
    ac.resume()
  } catch {
    ac = null
  }
}
const tono = (f, d, v, tipo = 'sine', baja) => {
  if (!ac) return
  const o = ac.createOscillator(),
    a = ac.createGain(),
    t = ac.currentTime
  o.type = tipo
  o.frequency.setValueAtTime(f, t)
  if (baja) o.frequency.exponentialRampToValueAtTime(baja, t + d)
  a.gain.setValueAtTime(v, t)
  a.gain.exponentialRampToValueAtTime(0.001, t + d)
  o.connect(a).connect(ac.destination)
  o.start()
  o.stop(t + d)
}
export const pitar = () => {
  if (!ac) return
  const t = ac.currentTime,
    a = ac.createGain(),
    v = ac.createOscillator(),
    p = ac.createGain()
  v.frequency.value = 38
  p.gain.value = 160
  v.connect(p)
  a.gain.setValueAtTime(0.12, t)
  a.gain.setValueAtTime(0.12, t + 0.28)
  a.gain.exponentialRampToValueAtTime(0.001, t + 0.4)
  a.connect(ac.destination)
  for (const f of [2750, 3120]) {
    const o = ac.createOscillator()
    o.type = 'triangle'
    o.frequency.value = f
    p.connect(o.frequency)
    o.connect(a)
    o.start()
    o.stop(t + 0.4)
  }
  v.start()
  v.stop(t + 0.4)
}

export const sonarPique = () => tono(170, 0.09, 0.25, 'sine', 70)
