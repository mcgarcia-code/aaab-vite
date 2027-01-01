<template>
  <form novalidate @submit.prevent="guardar">
    <p v-if="ayuda" class="small text-muted">{{ ayuda }}</p>

    <template v-if="clase === 'dev'">
      <label for="devTexto" class="form-label fw-bold">Qué dice el observador</label>
      <textarea id="devTexto" v-model="datos.texto" class="form-control mb-3" rows="3" maxlength="300"></textarea>
      <label for="devTarea" class="form-label fw-bold">Qué le recomienda hacer</label>
      <input id="devTarea" v-model="datos.tarea" class="form-control" maxlength="120">
      <p class="form-text">En el juego le sirve: {{ acciones }}.</p>
    </template>

    <template v-else-if="clase === 'jug'">
      <label for="jugTit" class="form-label fw-bold">Qué es</label>
      <input id="jugTit" v-model="datos.tit" class="form-control mb-3" maxlength="60">
      <label for="jugTxt" class="form-label fw-bold">Por qué</label>
      <textarea id="jugTxt" v-model="datos.txt" class="form-control" rows="3" maxlength="300"></textarea>
    </template>

    <template v-else>
      <template v-if="clase === 'san'">
        <label for="sanTipo" class="form-label fw-bold">Después de qué jugada</label>
        <select id="sanTipo" v-model="datos.tipo" class="form-select mb-3" :disabled="!nueva">
          <option v-for="t in ['siete', 'ventaja', 'cambio']" :key="t" :value="t">{{ t === 'ventaja' ? 'Golpe franco, sin ventaja' : NOMBRES_JUGADAS[t] }}</option>
        </select>
      </template>
      <label for="sitTexto" class="form-label fw-bold">{{ clase === 'san' ? 'Qué pasó' : 'Situación' }}</label>
      <textarea id="sitTexto" v-model="datos.texto" class="form-control mb-3" rows="2" maxlength="300"></textarea>

      <template v-if="clase === 'san'">
        <label for="sanCorrecta" class="form-label fw-bold">Sanción correcta</label>
        <select id="sanCorrecta" v-model="datos.correcta" class="form-select mb-3">
          <option v-for="(nombre, k) in SANCIONES" :key="k" :value="k">{{ nombre }}</option>
        </select>
        <label for="sanPorque" class="form-label fw-bold">Por qué</label>
        <textarea id="sanPorque" v-model="datos.porque" class="form-control mb-3" rows="2" maxlength="300"></textarea>
      </template>

      <template v-else>
        <fieldset v-for="(o, i) in datos.opciones" :key="i" class="border rounded-3 p-3 mb-3">
          <legend class="float-none w-auto fs-6 fw-bold px-1 mb-0">Respuesta {{ i + 1 }}</legend>
          <label :for="`opTexto${i}`" class="form-label">Qué hace</label>
          <input :id="`opTexto${i}`" v-model="o.texto" class="form-control mb-2" maxlength="120">
          <label :for="`opPaso${i}`" class="form-label">Qué pasa después</label>
          <input :id="`opPaso${i}`" v-model="o.paso" class="form-control mb-2" maxlength="160">
          <label :for="`opActitud${i}`" class="form-label">Efecto en la nota y en el ritmo</label>
          <div class="d-flex gap-2">
            <select :id="`opActitud${i}`" v-model="o.actitud" class="form-select">
              <option :value="1">Le suma</option>
              <option :value="0">Ni suma ni resta</option>
              <option :value="-1">Le resta</option>
            </select>
            <button v-if="datos.opciones.length > 2" type="button" class="btn btn-outline-danger flex-shrink-0" :aria-label="`Quitar la respuesta ${i + 1}`" @click="datos.opciones.splice(i, 1)"><i class="bi bi-trash" aria-hidden="true"></i></button>
          </div>
        </fieldset>
        <button v-if="datos.opciones.length < 4" type="button" class="btn btn-outline-secondary rounded-pill mb-3" @click="datos.opciones.push({ texto: '', paso: '', actitud: 1 })">Agregar respuesta</button>
      </template>
      <div class="form-check form-switch">
        <input id="enUso" v-model="datos.usar" class="form-check-input" type="checkbox" role="switch">
        <label class="form-check-label" for="enUso">Aparece en el juego</label>
      </div>
    </template>

    <p v-if="error" class="text-danger mt-3 mb-0" role="alert">{{ error }}</p>
    <div class="d-flex flex-wrap gap-2 mt-3">
      <button type="submit" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="guardando">{{ guardando ? 'Guardando' : 'Guardar' }}</button>
      <button v-if="cambiada" type="button" class="btn btn-outline-secondary rounded-pill" :disabled="guardando" @click="emit('restaurar')">{{ agregada ? 'Eliminar' : 'Volver al texto original' }}</button>
    </div>
  </form>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ACCIONES, DEVOLUCIONES } from '@/utils/carrera/datos'
import { NOMBRES_JUGADAS } from '@/utils/carrera/jugadas'
import { SANCIONES } from '@/utils/carrera/preguntasPartido'

const props = defineProps({
  clave: { type: String, required: true }, // dev:, sit:, san: o jug: y cuál
  inicial: { type: Object, required: true },
  cambiada: { type: Boolean, default: false }, // ya tiene algo guardado
  nueva: { type: Boolean, default: false }, // todavía no se guardó nunca
  guardando: { type: Boolean, default: false }
})
const emit = defineEmits(['guardar', 'restaurar', 'cambios'])

const [clase, id] = props.clave.split(':')
const agregada = id.startsWith('nueva-')
const datos = ref(JSON.parse(JSON.stringify(props.inicial)))
watch(datos, () => emit('cambios'), { deep: true })
const acciones = computed(() => clase === 'dev' ? DEVOLUCIONES[id].acciones.map(a => ACCIONES[a].nombre.toLowerCase()).join(', ') : '')
const ayuda = { sit: 'Lo que suma también calma el partido, y lo que resta lo acelera.', jug: 'Es el cartel que se lee cuando termina la jugada. La animación no cambia.' }[clase]

const error = ref('')
const guardar = () => {
  const d = datos.value
  const vacio = (...campos) => campos.some(c => !String(c || '').trim())
  error.value = clase === 'dev' && vacio(d.texto, d.tarea) ? 'Completá los dos textos.'
    : clase === 'jug' && vacio(d.tit, d.txt) ? 'Completá los dos textos.'
      : clase === 'san' && vacio(d.texto, d.porque) ? 'Completá qué pasó y por qué.'
        : clase === 'sit' && vacio(d.texto, ...d.opciones.flatMap(o => [o.texto, o.paso])) ? 'Completá la situación y todas las respuestas.' : ''
  if (error.value) return
  const limpio = {
    dev: () => ({ texto: d.texto.trim(), tarea: d.tarea.trim() }),
    jug: () => ({ tit: d.tit.trim(), txt: d.txt.trim() }),
    san: () => ({ tipo: d.tipo, texto: d.texto.trim(), correcta: d.correcta, porque: d.porque.trim(), usar: d.usar }),
    sit: () => ({ texto: d.texto.trim(), usar: d.usar, opciones: d.opciones.map(o => ({ texto: o.texto.trim(), paso: o.paso.trim(), actitud: o.actitud })) })
  }[clase]()
  emit('guardar', limpio)
}
</script>
