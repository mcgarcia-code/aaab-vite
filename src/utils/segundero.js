// Cuenta segundos con la hora real (planilla del delegado técnico y examen online). Un setInterval solo se frena cuando el celular se bloquea o se cambia de app;
// acá, al volver, se suman de una vez los segundos que pasaron.
// alPasar(segundos) recibe cuántos segundos pasaron desde el aviso anterior (normalmente 1)
const REVISAR_CADA_MS = 250

export function crearSegundero(alPasar) {
  let intervalo = null
  let inicio = 0
  let contados = 0
  let restoMs = 0 // fracción de segundo que quedó al pausar: sin esto se pierde hasta un segundo en cada pausa

  const revisar = () => {
    if (!intervalo) return
    const pasaronMs = Date.now() - inicio
    // Se atrasó la hora del teléfono: se sigue desde lo que ya estaba contado
    if (pasaronMs < contados * 1000) {
      inicio = Date.now() - contados * 1000
      return
    }
    const nuevos = Math.floor(pasaronMs / 1000) - contados
    if (nuevos <= 0) return
    contados += nuevos
    alPasar(nuevos)
  }

  const alVolver = () => { if (document.visibilityState === 'visible') revisar() }

  const iniciar = () => {
    if (intervalo) return
    inicio = Date.now() - restoMs
    contados = 0
    restoMs = 0
    intervalo = setInterval(revisar, REVISAR_CADA_MS)
    document.addEventListener('visibilitychange', alVolver)
  }

  // Pausa. Antes suma lo que haya pasado desde el último aviso
  const detener = () => {
    revisar()
    if (!intervalo) return
    clearInterval(intervalo)
    intervalo = null
    document.removeEventListener('visibilitychange', alVolver)
    restoMs = Math.max(0, Date.now() - inicio - contados * 1000)
  }

  // Para arrancar un tiempo nuevo desde cero
  const reiniciar = () => {
    detener()
    restoMs = 0
  }

  return { iniciar, detener, reiniciar }
}
