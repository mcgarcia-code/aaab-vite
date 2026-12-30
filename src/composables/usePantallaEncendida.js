import { watch, onMounted, onBeforeUnmount } from 'vue'

// Evita que la pantalla del celular se apague sola mientras `activo` sea true.
// Si el navegador no lo permite, la pantalla se apaga como siempre
export function usePantallaEncendida(activo) {
  let bloqueo = null
  let pidiendo = false

  const soltar = () => {
    bloqueo?.release().catch(() => {})
    bloqueo = null
  }

  // El navegador la suelta al cambiar de app: se vuelve a pedir al volver
  const actualizar = async () => {
    if (!activo.value) return soltar()
    if (bloqueo || pidiendo || document.visibilityState !== 'visible') return
    pidiendo = true
    try {
      bloqueo = await navigator.wakeLock?.request('screen') || null
      bloqueo?.addEventListener('release', () => { bloqueo = null })
    } catch {
      bloqueo = null
    } finally {
      pidiendo = false
    }
    if (!activo.value) soltar()
  }

  let montado = false
  watch(activo, () => { if (montado) actualizar() })
  onMounted(() => {
    montado = true
    document.addEventListener('visibilitychange', actualizar)
    actualizar()
  })
  onBeforeUnmount(() => {
    montado = false
    document.removeEventListener('visibilitychange', actualizar)
    soltar()
  })
}
