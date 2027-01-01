<template>
  <div class="d-grid gap-3">
    <section class="sentir p-3" :style="{ '--emo': emocion.color }">
      <h2 class="h5 fw-bold mb-1">{{ emocion.nombre }}</h2>
      <p v-if="emocion.efecto" class="small mb-2">{{ emocion.efecto }}</p>
      <ul v-if="lista.length" class="list-unstyled small mb-0 d-grid gap-1">
        <li v-for="s in lista" :key="s.texto" class="d-flex align-items-center gap-2">
          <span class="punto" :style="{ background: EMOCIONES[s.emo].color }"></span><span class="flex-grow-1">{{ s.texto }}</span><span v-if="s.horas" class="text-nowrap">{{ s.horas }} h</span>
        </li>
      </ul>
    </section>

    <section v-if="partida.deseos.length" aria-labelledby="deseosHoy">
      <h2 id="deseosHoy" class="h6 fw-bold mb-1">Hoy quiere</h2>
      <ul class="list-unstyled small mb-0 d-grid gap-1">
        <li v-for="d in partida.deseos" :key="d.n" class="d-flex gap-2" :class="{ 'text-muted': d.hecho }"><i class="bi" :class="d.hecho ? 'bi-check-circle-fill text-success' : 'bi-heart'" aria-hidden="true"></i><span>{{ textoDeseo(d) }}<span v-if="d.hecho" class="visually-hidden"> (cumplido)</span></span><span class="ms-auto text-nowrap">{{ d.hecho ? 'Listo' : `+${PREMIO_DESEO} monedas` }}</span></li>
      </ul>
    </section>
    <p v-if="partida.suspension" class="alert alert-danger small py-2 mb-0"><strong>Suspensión del Tribunal de Ética.</strong> Puede volver a dirigir el {{ textoDia(partida.suspension.hasta).toLowerCase() }}, semana {{ semanaDe(partida.suspension.hasta) }}.</p>
    <p v-if="partida.lesion" class="alert alert-warning small py-2 mb-0"><strong>{{ partida.lesion.texto }}.</strong> Vuelve {{ textoDia(partida.lesion.hasta).toLowerCase() }}. Kinesiología, en la tienda, le ahorra un día.</p>
    <p v-else-if="partida.carga > 2.5" class="alert alert-warning small py-2 mb-0">Viene entrenando mucho: si no descansa, se puede lesionar.</p>
    <p v-if="devolucion" class="small border rounded-3 p-2 mb-0"><strong>Del observador:</strong> {{ devolucion.texto }} <span class="d-block mt-1">{{ partida.devolucion.van >= VECES_DEVOLUCION ? 'Ya lo trabajó: suma un punto en la próxima observación.' : `${devolucion.tarea}: ${partida.devolucion.van} de ${VECES_DEVOLUCION}.` }}</span></p>

    <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" aria-label="Personaje" />
    <dl class="mb-0 d-grid gap-2">
      <div v-for="b in barras" :key="b.nombre" class="barra">
        <dt>{{ b.nombre }}<small v-if="b.que" class="d-block fw-normal text-muted">{{ b.que }}</small></dt>
        <dd class="mb-0"><span class="riel"><span :style="{ width: `${b.valor}%`, background: b.color }"></span></span><span class="numero">{{ Math.round(b.valor) }}</span></dd>
      </div>
    </dl>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { contenido } from '@/utils/carrera/contenido'
import { ANIMOS, CATEGORIAS, EMOCIONES, HABILIDADES, NECESIDADES, PERSONAS, PREMIO_DESEO, VECES_DEVOLUCION } from '@/utils/carrera/datos'
import { conFamilia, estaLesionado, nombresFamilia, semanaDe, sentimientos, textoDeseo, textoDia } from '@/utils/carrera/vida'

const props = defineProps({
  partida: { type: Object, required: true },
  emocion: { type: Object, required: true }
})

const PESTANAS = [
  { clave: 'nec', etiqueta: 'Necesidades' },
  { clave: 'hab', etiqueta: 'Arbitraje' },
  { clave: 'rel', etiqueta: 'Vínculos' }
]
const pestana = ref('nec')
const lista = computed(() => sentimientos(props.partida).sort((a, b) => b.peso - a.peso))
const devolucion = computed(() => contenido.dev[props.partida.devolucion?.tema])
const comoAnda = (e, clave) => {
  const { cat, animo } = e.gente[clave]
  return `${clave === e.pareja ? 'Tu pareja arbitral. ' : ''}${CATEGORIAS[cat]}. ${estaLesionado(e, clave) ? 'Con una lesión' : (ANIMOS[animo] || ANIMOS.bien).texto}.`
}
const colorNecesidad = (n) => n < 25 ? '#d92d3a' : n < 50 ? '#f0a020' : '#46a35a'
const barras = computed(() => {
  const e = props.partida
  if (pestana.value === 'nec') return NECESIDADES.map(n => ({ nombre: n.nombre, valor: e.nec[n.clave], color: colorNecesidad(e.nec[n.clave]) }))
  if (pestana.value === 'hab') return HABILIDADES.map(h => ({ nombre: h.nombre, valor: e.hab[h.clave], color: '#2f7fd0' }))
  const familia = conFamilia(e) ? [{ nombre: 'Tu familia', que: `${nombresFamilia(e)}. Desde 65 van a la tribuna.`, valor: e.familia.vinculo, color: '#d0649a' }] : []
  const real = e.pareja === 'real' ? [{ nombre: e.real.nombre, que: 'Tu pareja arbitral. También juega.', valor: e.rel.real, color: '#8a4fc0' }] : []
  return [...familia, ...real, ...Object.entries(PERSONAS).map(([clave, p]) => ({ nombre: p.nombre, que: comoAnda(e, clave), valor: e.rel[clave], color: '#8a4fc0' }))]
})
</script>

<style scoped>
.sentir { border-radius: 14px; background: color-mix(in srgb, var(--emo) 16%, var(--o-tarjeta, #fff)); }
.punto { flex: none; width: 10px; height: 10px; border-radius: 50%; }
.barra { display: grid; grid-template-columns: 118px minmax(0, 1fr); gap: 10px; align-items: center; }
.barra dt { font-size: 0.9rem; line-height: 1.15; }
.barra dd { display: flex; align-items: center; gap: 8px; }
.riel { flex: 1; height: 13px; border-radius: 7px; background: var(--o-chip, #e8ebf0); overflow: hidden; }
.riel span { display: block; height: 100%; border-radius: 7px; transition: width 0.3s linear, background 0.3s; }
.numero { width: 28px; text-align: right; font-size: 0.85rem; font-variant-numeric: tabular-nums; }
</style>
