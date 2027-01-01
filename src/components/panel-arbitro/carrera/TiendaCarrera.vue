<template>
  <div>
    <p>Tiene <strong>{{ Math.floor(partida.monedas) }} monedas</strong>. Gana con todo lo que hace, con el trabajo y con cada partido.</p>
    <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" class="mb-3" aria-label="Tienda" />
    <div class="d-grid gap-2">
      <button v-for="p in productos" :key="p.id" type="button" class="btn btn-outline-secondary text-start d-flex justify-content-between align-items-center gap-3" :disabled="p.bloqueado" :aria-pressed="p.usa" @click="p.elegir()">
        <svg v-if="p.modelo" :viewBox="vista(p.modelo)" class="dibujo" aria-hidden="true"><MuebleIso :tipo="p.modelo" /></svg>
        <span v-else-if="p.color" class="dibujo muestra" :style="{ background: `linear-gradient(135deg, ${p.color[0]} 50%, ${p.color[1]} 50%)` }"></span>
        <span class="flex-grow-1"><strong class="d-block">{{ p.nombre }}</strong><small>{{ p.texto }}</small></span><span class="text-nowrap">{{ p.estado }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import MuebleIso from './MuebleIso.vue'
import { ACCESORIOS, ACCIONES, ESTILOS_CASA, HOGARES, OBJETOS, SALIDAS } from '@/utils/carrera/datos'
import { MEDIO_ALTO, MEDIO_ANCHO } from '@/utils/carrera/iso'
import { MODELOS } from '@/utils/carrera/modelos'
import { porQueNoSalir, sentir } from '@/utils/carrera/vida'

const props = defineProps({ trabajando: { type: Boolean, default: false } })
const partida = defineModel('partida', { type: Object, required: true })
const emit = defineEmits(['cambio', 'salir']) // salir: clave de SALIDAS

const PESTANAS = [
  { clave: 'muebles', etiqueta: 'Muebles' },
  { clave: 'colores', etiqueta: 'Casa' },
  { clave: 'accesorios', etiqueta: 'Accesorios' },
  { clave: 'salidas', etiqueta: 'Salidas' }
]
const pestana = ref('muebles')
const vista = (modelo) => {
  const { w, d, alto } = MODELOS[modelo]
  return `${-d * MEDIO_ANCHO - 4} ${-alto - 6} ${(w + d) * MEDIO_ANCHO + 8} ${(w + d) * MEDIO_ALTO + alto + 12}`
}
const precio = (n) => `${n} monedas`

const comprar = (lista, id, cosa) => {
  partida.value.monedas -= cosa.precio
  partida.value[lista].push(id)
  sentir(partida.value, ['alegria', `Estrenó: ${cosa.nombre.toLowerCase()}`, 8, 2])
}
// Lo que se compra una vez y después se usa o se deja de usar
const propio = (lista, id, cosa, usa, usar) => {
  const tiene = partida.value[lista].includes(id)
  return {
    id,
    nombre: cosa.nombre,
    usa,
    estado: usa ? 'En uso' : tiene ? 'Usar' : precio(cosa.precio),
    bloqueado: !tiene && partida.value.monedas < cosa.precio,
    elegir: () => {
      if (!tiene) comprar(lista, id, cosa)
      usar()
      emit('cambio')
    }
  }
}
const productos = computed(() => {
  const e = partida.value
  if (pestana.value === 'muebles') {
    return Object.entries(OBJETOS).filter(([, o]) => o.cosa).map(([id, o]) => ({
      id,
      nombre: o.nombre,
      modelo: o.modelo,
      texto: (o.hogar || 0) > e.hogar ? `Necesita: ${HOGARES[o.hogar].nombre.toLowerCase()}` : o.acciones.map(a => ACCIONES[a].nombre).join(', '),
      estado: e.cosas.includes(id) ? 'Comprado' : precio(o.precio),
      bloqueado: e.cosas.includes(id) || (o.hogar || 0) > e.hogar || e.monedas < o.precio,
      elegir: () => {
        comprar('cosas', id, o)
        emit('cambio')
      }
    }))
  }
  if (pestana.value === 'colores') {
    const ampliaciones = HOGARES.map((h, i) => ({
      id: `hogar${i}`,
      nombre: h.nombre,
      modelo: ['casa-clasica', 'jardin-clasica', 'casona-clasica'][i],
      texto: i > e.hogar + 1 ? `Primero: ${HOGARES[i - 1].nombre.toLowerCase()}` : h.que,
      estado: i <= e.hogar ? 'Ya la tiene' : precio(h.precio),
      bloqueado: i !== e.hogar + 1 || e.monedas < h.precio,
      elegir: () => {
        partida.value.monedas -= h.precio
        partida.value.hogar = i
        sentir(partida.value, ['alegria', 'Amplió la casa', 48, 5])
        emit('cambio')
      }
    })).slice(1)
    return [...ampliaciones, ...Object.entries(ESTILOS_CASA).map(([id, c]) => ({ ...propio('estilos', id, c, e.estilo === id, () => { partida.value.estilo = id }), color: [c.pared, c.living], texto: 'Paredes y pisos' }))]
  }
  if (pestana.value === 'accesorios') {
    const usa = (id) => e.yo.accesorio === id
    return Object.entries(ACCESORIOS).map(([id, a]) => ({ ...propio('accesorios', id, a, usa(id), () => { partida.value.yo.accesorio = usa(id) ? '' : id }), texto: usa(id) ? 'Tocá para sacárselo' : '' }))
  }
  return Object.entries(SALIDAS).map(([id, s]) => {
    const motivo = props.trabajando ? 'Ahora está trabajando' : porQueNoSalir(e, id)
    return { id, nombre: s.nombre, texto: motivo || `${s.texto} · ${s.horas} h`, estado: precio(s.precio), bloqueado: !!motivo, elegir: () => emit('salir', id) }
  })
})
</script>

<style scoped>
.dibujo { flex: none; width: 58px; height: 58px; }
.muestra { border-radius: 12px; }
.btn[aria-pressed=true] { border-color: #dc2626; box-shadow: inset 0 0 0 1px #dc2626; }
</style>
