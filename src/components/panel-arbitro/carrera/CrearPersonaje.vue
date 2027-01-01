<template>
  <form @submit.prevent="terminar">
    <div class="d-flex gap-3 align-items-center mb-3">
      <svg viewBox="-34 -116 110 122" class="retrato flex-shrink-0" aria-hidden="true"><PersonaCarrera :persona="yo" cara="feliz" gesto="jarra" /><g transform="translate(46 0)"><PersonaCarrera :persona="yo" ropa="arbitro" cara="feliz" /></g></svg>
      <div class="flex-grow-1">
        <label for="nombrePersonaje" class="form-label fw-bold">Nombre</label>
        <input id="nombrePersonaje" v-model.trim="yo.nombre" class="form-control" maxlength="18" autocomplete="off" :class="{ 'is-invalid': falta }" @input="falta = false">
        <div class="invalid-feedback">Ponele un nombre.</div>
      </div>
    </div>
    <fieldset v-for="g in COLORES" :key="g.clave" class="mb-3">
      <legend class="fs-6 fw-bold mb-1">{{ g.titulo }}</legend>
      <div class="d-flex flex-wrap gap-2">
        <button v-for="(c, i) in g.lista" :key="c" type="button" class="color" :style="{ background: c }" :aria-label="`${g.titulo} ${i + 1}`" :aria-pressed="yo[g.clave] === c" @click="yo[g.clave] = c"></button>
      </div>
    </fieldset>
    <fieldset class="mb-3">
      <legend class="fs-6 fw-bold mb-1">Peinado</legend>
      <div class="d-flex flex-wrap gap-2">
        <button v-for="p in PEINADOS" :key="p" type="button" class="btn rounded-pill" :class="yo.peinado === p ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="yo.peinado === p" @click="yo.peinado = p">{{ p }}</button>
      </div>
    </fieldset>
    <fieldset class="mb-3">
      <legend class="fs-6 fw-bold mb-1">Ropa de calle</legend>
      <div class="d-flex flex-wrap gap-2">
        <button v-for="p in PRENDAS" :key="p" type="button" class="btn rounded-pill" :class="yo.prenda === p ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="yo.prenda === p" @click="yo.prenda = p">{{ p }}</button>
      </div>
    </fieldset>
    <div class="form-check form-switch mb-2">
      <input id="barbaPersonaje" v-model="yo.barba" class="form-check-input" type="checkbox" role="switch">
      <label class="form-check-label" for="barbaPersonaje">Tiene barba</label>
    </div>
    <div class="form-check form-switch mb-4">
      <input id="lentesPersonaje" v-model="yo.lentes" class="form-check-input" type="checkbox" role="switch">
      <label class="form-check-label" for="lentesPersonaje">Usa lentes</label>
    </div>
    <fieldset v-if="inicial && accesorios.length" class="mb-4">
      <legend class="fs-6 fw-bold mb-1">Accesorio</legend>
      <div class="d-flex flex-wrap gap-2">
        <button v-for="a in ['', ...accesorios]" :key="a" type="button" class="btn rounded-pill" :class="yo.accesorio === a ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="yo.accesorio === a" @click="yo.accesorio = a">{{ ACCESORIOS[a]?.nombre || 'Ninguno' }}</button>
      </div>
    </fieldset>
    <fieldset v-if="!inicial" class="mb-4">
      <legend class="fs-6 fw-bold mb-1">¿De qué trabaja, además de arbitrar?</legend>
      <div class="d-grid gap-2">
        <button v-for="(t, clave) in TRABAJOS" :key="clave" type="button" class="btn text-start d-flex justify-content-between gap-3" :class="trabajo === clave ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="trabajo === clave" @click="trabajo = clave"><strong>{{ t.nombre }}</strong><span>{{ t.entra }} a {{ t.sale }} h · {{ t.paga }} monedas</span></button>
      </div>
    </fieldset>
    <ElegirPersonalidad v-if="!inicial" v-model:rasgos="rasgos" v-model:suenio="suenio" class="mb-4" />
    <ElegirFamilia v-if="!inicial || tienePareja(familia)" v-model="familia" v-model:pareja="pareja" :solo-pareja="!!inicial" class="mb-4" />
    <p v-if="faltaElegir" class="text-danger" role="alert">{{ faltaElegir }}</p>
    <button type="submit" class="btn btn-danger rounded-pill fw-bold px-4">{{ inicial ? 'Guardar' : 'Empezar la carrera' }}</button>
  </form>
</template>

<script setup>
import { reactive, ref } from 'vue'
import ElegirFamilia from './ElegirFamilia.vue'
import ElegirPersonalidad from './ElegirPersonalidad.vue'
import PersonaCarrera from './PersonaCarrera.vue'
import { ACCESORIOS, CALLES, CAMISAS, MAXIMO_RASGOS, PEINADOS, PELOS, PIELES, PRENDAS, TRABAJOS } from '@/utils/carrera/datos'
import { tienePareja } from '@/utils/carrera/vida'

const props = defineProps({
  inicial: { type: Object, default: null }, // con esto solo cambia el look
  hogar: { type: Object, default: () => ({ con: 'pareja', pareja: '' }) }, // con quién vive
  accesorios: { type: Array, default: () => [] } // los que compró
})
const emit = defineEmits(['listo'])

const COLORES = [
  { clave: 'piel', titulo: 'Piel', lista: PIELES },
  { clave: 'pelo', titulo: 'Color de pelo', lista: PELOS },
  { clave: 'camisa', titulo: 'Uniforme', lista: CAMISAS },
  { clave: 'calle', titulo: 'Color de la ropa de calle', lista: CALLES }
]
const yo = reactive({ nombre: '', piel: PIELES[1], pelo: PELOS[1], peinado: 'Corto', camisa: CAMISAS[0], lentes: false, barba: false, accesorio: '', prenda: PRENDAS[0], calle: CALLES[0], ...props.inicial })
const trabajo = ref('docente')
const falta = ref(false)
const rasgos = ref([])
const suenio = ref('juegos')
const familia = ref(props.hogar.con)
const pareja = ref(props.hogar.pareja)
const faltaElegir = ref('')
const terminar = () => {
  falta.value = !yo.nombre
  faltaElegir.value = falta.value ? 'Falta el nombre, arriba de todo.' : !props.inicial && rasgos.value.length < MAXIMO_RASGOS ? `Elegí ${MAXIMO_RASGOS} rasgos.` : tienePareja(familia.value) && !pareja.value ? 'Falta elegir cómo es su pareja.' : ''
  if (!faltaElegir.value) emit('listo', { yo: { ...yo }, trabajo: trabajo.value, rasgos: rasgos.value, suenio: suenio.value, familia: { con: familia.value, pareja: pareja.value } })
}
</script>

<style scoped>
.retrato { width: 140px; border-radius: 16px; background: #bfe6f5; }
.color { width: 44px; height: 44px; border: 3px solid #fff; border-radius: 50%; box-shadow: 0 0 0 1px #0003; }
.color[aria-pressed=true] { box-shadow: 0 0 0 3px #dc2626; }
</style>
