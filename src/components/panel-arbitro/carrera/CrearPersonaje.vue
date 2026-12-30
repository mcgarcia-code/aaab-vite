<template>
  <form @submit.prevent="terminar">
    <div class="d-flex gap-3 align-items-center mb-3">
      <svg viewBox="-36 -112 72 118" class="retrato flex-shrink-0" aria-hidden="true"><PersonaCarrera :persona="yo" cara="feliz" /></svg>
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
    <div class="form-check form-switch mb-4">
      <input id="lentesPersonaje" v-model="yo.lentes" class="form-check-input" type="checkbox" role="switch">
      <label class="form-check-label" for="lentesPersonaje">Usa lentes</label>
    </div>
    <button type="submit" class="btn btn-danger rounded-pill fw-bold px-4">{{ inicial ? 'Guardar' : 'Empezar la carrera' }}</button>
  </form>
</template>

<script setup>
import { reactive, ref } from 'vue'
import PersonaCarrera from './PersonaCarrera.vue'
import { CAMISAS, PEINADOS, PELOS, PIELES } from '@/utils/carrera/datos'

const props = defineProps({ inicial: { type: Object, default: null } })
const emit = defineEmits(['listo'])

const COLORES = [
  { clave: 'piel', titulo: 'Piel', lista: PIELES },
  { clave: 'pelo', titulo: 'Color de pelo', lista: PELOS },
  { clave: 'camisa', titulo: 'Uniforme', lista: CAMISAS }
]
const yo = reactive({ nombre: '', piel: PIELES[1], pelo: PELOS[1], peinado: 'Corto', camisa: CAMISAS[0], lentes: false, ...props.inicial })
const falta = ref(false)
const terminar = () => {
  if (!yo.nombre) falta.value = true
  else emit('listo', { ...yo })
}
</script>

<style scoped>
.retrato { width: 116px; border-radius: 16px; background: #bfe6f5; }
.color { width: 44px; height: 44px; border: 3px solid #fff; border-radius: 50%; box-shadow: 0 0 0 1px #0003; }
.color[aria-pressed=true] { box-shadow: 0 0 0 3px #dc2626; }
</style>
