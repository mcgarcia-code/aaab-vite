// Ventana "Cambiar de cuenta" (componente SelectorCuentas, montado una sola vez en App.vue).
// Cualquier menú la abre con abrirCuentas().
import { ref } from 'vue'

const abierto = ref(false)

export function useCuentas() {
  return {
    abierto,
    abrirCuentas: () => { abierto.value = true },
    cerrarCuentas: () => { abierto.value = false }
  }
}
