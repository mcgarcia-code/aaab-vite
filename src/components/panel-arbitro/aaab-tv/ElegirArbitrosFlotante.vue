<template>
  <!-- Buscador de árbitros en un cuadro flotante: se abre encima del contenido, sin empujar la pantalla -->
  <div ref="raiz" class="position-relative d-inline-block">
    <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" :aria-expanded="abierto" :aria-controls="`${id}-flotante`" @click="abierto = !abierto">
      {{ abierto ? 'Listo' : texto }}
    </button>
    <div v-if="abierto" :id="`${id}-flotante`" class="flotante card shadow border-light-subtle p-3" :style="{ left: desplazamiento + 'px' }" role="dialog" :aria-label="titulo"
         @keydown.esc="cerrarConEsc">
      <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
        <span class="small fw-bold">{{ titulo }}</span>
        <button type="button" class="btn-close" aria-label="Cerrar" @click="abierto = false"></button>
      </div>
      <SelectorArbitros :id="id" v-model="arbitros" />
      <p v-if="ayuda" class="form-text mb-0 mt-2">{{ ayuda }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'
import SelectorArbitros from '@/components/SelectorArbitros.vue'

// Botón "Cambiar" que abre el buscador de árbitros flotando debajo (como un menú desplegable), siempre dentro de la pantalla.
// Se cierra con "Listo", la cruz, Esc (si no hay nada escrito) o tocando afuera.
// v-model: [{ id, nombre }]; v-model:abierto para abrirlo desde afuera (ej. evento sin árbitros)
defineProps({
  // id del buscador (el cuadro usa `${id}-flotante`)
  id: { type: String, required: true },
  texto: { type: String, default: 'Cambiar' },
  titulo: { type: String, default: 'Árbitros' },
  ayuda: { type: String, default: '' }
})
const arbitros = defineModel({ type: Array, default: () => [] })
const abierto = defineModel('abierto', { type: Boolean, default: false })

const raiz = ref(null)
// Se abre alineado con el botón, corrido lo necesario para que entre en la pantalla
const ANCHO = 340
const MARGEN = 16
const desplazamiento = ref(0)
const ubicar = () => {
  const caja = raiz.value?.getBoundingClientRect()
  if (!caja) return
  const ancho = Math.min(ANCHO, window.innerWidth - MARGEN * 2)
  const izquierda = Math.min(Math.max(MARGEN, caja.left), window.innerWidth - MARGEN - ancho)
  desplazamiento.value = Math.round(izquierda - caja.left)
}

// Tocar afuera lo cierra
const alTocarAfuera = (e) => {
  if (raiz.value && !raiz.value.contains(e.target)) abierto.value = false
}
// Esc con el buscador vacío lo cierra (con texto, el buscador lo borra primero)
const cerrarConEsc = () => { abierto.value = false }

watch(abierto, async (valor) => {
  if (valor) {
    ubicar()
    document.addEventListener('pointerdown', alTocarAfuera)
    await nextTick()
    raiz.value?.querySelector('input[type="text"]')?.focus()
  } else {
    document.removeEventListener('pointerdown', alTocarAfuera)
  }
}, { immediate: true })

onBeforeUnmount(() => document.removeEventListener('pointerdown', alTocarAfuera))
</script>

<style scoped>
.flotante {
  position: absolute;
  top: calc(100% + 6px);
  z-index: 1040;
  width: min(340px, calc(100vw - 32px));
  text-align: left;
}
</style>
