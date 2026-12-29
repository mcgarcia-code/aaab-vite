<template>
  <div class="mt-2">
    <span v-if="abierta && !sinTitulo" class="form-label small fw-bold d-block mt-3 mb-0">Datos de la jugada <span class="fw-normal text-muted">(opcional)</span></span>
    <button v-else-if="!abierta" type="button" class="btn btn-link btn-sm p-0 fw-bold text-decoration-none" :aria-expanded="abierto" @click="abierto = !abierto">
      <i :class="['bi', abierto ? 'bi-chevron-down' : 'bi-chevron-right']" aria-hidden="true"></i>
      Datos de la jugada <span class="fw-normal text-muted">(opcional)</span>
      <span v-if="!abierto && resumen" class="fw-normal text-muted"> · {{ resumen }}</span>
    </button>
    <div v-if="abierta || abierto" class="row g-2" :class="{ 'mt-1': !sinTitulo }">
      <div :class="columna">
        <label :for="`${id}-zona`" class="form-label small fw-bold mb-1">Zona</label>
        <select :id="`${id}-zona`" :value="modelo.zona" class="form-select form-select-sm" @change="cambiar('zona', $event.target.value)">
          <option value="">—</option>
          <option v-for="(nombre, clave) in ZONAS_CANCHA" :key="clave" :value="clave">{{ nombre }}</option>
        </select>
      </div>
      <div v-if="conArbitro" :class="columna">
        <label :for="`${id}-arbitro`" class="form-label small fw-bold mb-1">Tomó la decisión</label>
        <select :id="`${id}-arbitro`" :value="modelo.arbitro ?? ''" class="form-select form-select-sm" :disabled="!arbitros.length"
                :aria-describedby="arbitros.length ? undefined : `${id}-arbitro-ayuda`"
                @change="cambiar('arbitro', $event.target.value ? Number($event.target.value) : null)">
          <option value="">—</option>
          <option v-for="a in arbitros" :key="a.id" :value="a.id">{{ a.nombre }}</option>
        </select>
        <span v-if="!arbitros.length" :id="`${id}-arbitro-ayuda`" class="form-text">Elegí antes los árbitros involucrados.</span>
      </div>
      <!-- Sanción aplicada y la que correspondía: "Otra" abre un campo corto para escribirla -->
      <div v-for="s in CAMPOS_SANCION" :key="s.campo" :class="columna">
        <label :for="`${id}-${s.campo}`" class="form-label small fw-bold mb-1">{{ s.etiqueta }}</label>
        <select :id="`${id}-${s.campo}`" :value="modelo[s.campo]" class="form-select form-select-sm" @change="cambiarSancion(s.campo, $event.target.value)">
          <option value="">{{ s.vacia }}</option>
          <option v-for="(nombre, clave) in SANCIONES" :key="clave" :value="clave">{{ nombre }}</option>
        </select>
        <input v-if="modelo[s.campo] === SANCION_OTRA" :id="`${id}-${s.campo}-escrita`" :value="modelo[CAMPO_SANCION_ESCRITA[s.campo]] || ''"
               type="text" :maxlength="MAX_SANCION_ESCRITA" class="form-control form-control-sm mt-1" placeholder="¿Cuál?"
               :aria-label="`${s.etiqueta}: escribí cuál`" @input="cambiarEscrita(s.campo, $event.target.value)">
      </div>
      <div v-if="sinGuardar.length" class="col-12">
        <div class="alert alert-warning small py-2 mb-0" role="status">
          <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
          {{ sinGuardar.map(s => `“${s}”`).join(' y ') }} todavía no se {{ sinGuardar.length === 1 ? 'guarda' : 'guardan' }} en los clips publicados:
          el clip va a salir sin ese dato. Si es importante, escribilo en la descripción.
        </div>
      </div>
      <!-- Campos extra de quien lo usa (el panel del clip suma el título) -->
      <slot />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import {
  ZONAS_CANCHA, SANCIONES, SANCION_OTRA, MAX_SANCION_ESCRITA, CAMPO_SANCION_ESCRITA, JUGADA_VACIA, resumenJugada, sancionesQueNoViajan
} from '@/composables/useAaabTv'
import { AAAB_TV_SANCION_OTRA } from '@/api/aaabTvEventos'

// Datos de la jugada de un clip: zona de la cancha, qué árbitro tomó la decisión, sanción aplicada y la que correspondía.
// Todos opcionales; plegado por defecto (se abre solo si ya tiene algo cargado).
// v-model: { zona, arbitro, sancion, sancionCorrecta, sancionOtra, sancionCorrectaOtra } o null.
// arbitro: id de uno de los árbitros involucrados. sancionOtra / sancionCorrectaOtra: el texto si la sanción es "otra"
const props = defineProps({
  id: { type: String, required: true },
  // Árbitros involucrados del clip: [{ id, nombre }]
  arbitros: { type: Array, default: () => [] },
  // Siempre desplegado, sin el botón para plegar (en un modal)
  abierta: { type: Boolean, default: false },
  // false: sin el "Tomó la decisión" (el panel del clip actual lo muestra como botones)
  conArbitro: { type: Boolean, default: true },
  // Sin el título "Datos de la jugada" (el panel del clip muestra los campos sueltos)
  sinTitulo: { type: Boolean, default: false },
  // false: los datos quedan en el análisis (no avisa de las sanciones que el servidor no guarda al publicar)
  paraPublicar: { type: Boolean, default: true },
  // Clases de cada campo (el panel angosto los pone de a dos)
  columna: { type: String, default: 'col-6 col-md-3' }
})
const jugada = defineModel({ type: Object, default: null })

const CAMPOS_SANCION = [
  { campo: 'sancion', etiqueta: 'Sanción aplicada', vacia: '—' },
  { campo: 'sancionCorrecta', etiqueta: 'Correspondía', vacia: '— (la misma)' }
]

const modelo = computed(() => jugada.value || JUGADA_VACIA())
const resumen = computed(() => resumenJugada(jugada.value, props.arbitros))
const abierto = ref(!!resumen.value)
// Sanciones elegidas que se perderían al publicar (el servidor todavía no las guarda)
const sinGuardar = computed(() => (props.paraPublicar && !AAAB_TV_SANCION_OTRA ? sancionesQueNoViajan(jugada.value) : []))

const cambiar = (campo, valor) => {
  const datos = { ...modelo.value, [campo]: valor || null }
  delete datos.equipo // el equipo ya no se usa (clips viejos)
  jugada.value = datos
}

// Al dejar "Otra", se borra lo escrito
const cambiarSancion = (campo, valor) => {
  const datos = { ...modelo.value, [campo]: valor || null }
  if (valor !== SANCION_OTRA) datos[CAMPO_SANCION_ESCRITA[campo]] = null
  delete datos.equipo
  jugada.value = datos
}
const cambiarEscrita = (campo, texto) => cambiar(CAMPO_SANCION_ESCRITA[campo], texto.slice(0, MAX_SANCION_ESCRITA))

// Si se saca de los involucrados al árbitro que tomó la decisión, se borra
watch(() => props.arbitros.map(a => a.id).join(','), () => {
  const elegido = jugada.value?.arbitro
  if (elegido && !props.arbitros.some(a => Number(a.id) === Number(elegido))) cambiar('arbitro', null)
})
</script>
