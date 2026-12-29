<template>
  <div>
    <PestanasSeccion v-model="paso" :pestanas="pestanas" class="mb-3" aria-label="Pasos del estudio" />
    <EstadoCargando v-if="!paso" texto="Abriendo el Estudio" />
    <MiPanelTags v-else-if="paso === 'panel'" />
    <SubirVideoExterno v-else-if="paso === 'subir' && puedePublicar" @publicado="emit('publicado')" />
    <EnVivoPantallaCompleta v-else-if="paso === 'vivo'" @ir-revisar="paso = 'revisar'" />
    <AnalisisPartido v-else key="revisar" vista="revisar" @publicado="emit('publicado')" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import MiPanelTags from '@/components/panel-arbitro/aaab-tv/MiPanelTags.vue'
import AnalisisPartido from '@/components/panel-arbitro/aaab-tv/AnalisisPartido.vue'
import EnVivoPantallaCompleta from '@/components/panel-arbitro/aaab-tv/EnVivoPantallaCompleta.vue'
import SubirVideoExterno from '@/components/panel-arbitro/aaab-tv/SubirVideoExterno.vue'
import { useAaabTv } from '@/composables/useAaabTv'

// Estudio de AAAB TV: Mis botones, En vivo (un evento por tiempo, a pantalla completa), Revisar evento (video, clips y publicar) y Subir video.
// Está solo en el panel árbitro (AaabTv.vue): cada uno analiza desde su usuario de árbitro.
const emit = defineEmits(['publicado'])
const { sesion, puedePublicar, cargarPanel, eventos, cargarEventos } = useAaabTv()

// Dónde arrancar: marcando (en vivo corriendo o tags sin guardar), revisando (evento abierto o ya hay eventos
// guardados) o, la primera vez, en "Mis botones". null: todavía se están buscando los eventos
const pasoInicial = () => {
  if (sesion.reloj.corriendo || (sesion.tags.length && !sesion.idEvento)) return 'vivo'
  if (sesion.idEvento || eventos.value.length) return 'revisar'
  return null
}
const paso = ref(pasoInicial())
onMounted(async () => {
  if (paso.value) return
  try {
    await cargarEventos()
  } catch { /* sin la lista, se arranca en Mis botones */ }
  if (!paso.value) paso.value = eventos.value.length ? 'revisar' : 'panel'
})

// Pasos del estudio. Subir video (videos externos, ej. de WhatsApp): solo quienes pueden publicar
const pestanas = computed(() => [
  { clave: 'panel', etiqueta: 'Mis botones', icono: 'bi-ui-checks-grid' },
  { clave: 'vivo', etiqueta: 'En vivo', icono: 'bi-record-circle' },
  { clave: 'revisar', etiqueta: 'Revisar evento', icono: 'bi-film' },
  ...(puedePublicar.value ? [{ clave: 'subir', etiqueta: 'Subir video', icono: 'bi-cloud-arrow-up' }] : [])
])

// Panel de botones del usuario (con servidor, el mismo en todos sus dispositivos)
onMounted(cargarPanel)
</script>

