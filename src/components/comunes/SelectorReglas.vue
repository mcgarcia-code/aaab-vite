<template>
  <div>
    <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
      <span class="form-label small fw-bold text-dark mb-0">
        {{ titulo }}<span v-if="requerido" class="text-danger"> *</span>
      </span>
      <div class="form-check form-switch m-0">
        <input :id="idTodas" class="form-check-input shadow-none" type="checkbox" role="switch"
               :checked="todasElegidas" :disabled="!reglas.length" @change="alternarTodas">
        <label class="form-check-label small fw-bold text-muted" :for="idTodas">{{ t.todas }}</label>
      </div>
    </div>

    <div v-if="reglas.length" class="grilla-reglas" :class="{ 'grilla-invalida': invalido }" role="group" :aria-label="titulo">
      <button v-for="r in reglas" :key="r.codigo" type="button"
              class="btn btn-regla fw-bold"
              :class="modelValue.includes(r.codigo) ? 'btn-danger' : 'btn-light border'"
              :aria-pressed="modelValue.includes(r.codigo)"
              :title="t.preguntasEnRegla(r.cantidad)"
              @click="alternar(r.codigo)">
        <span class="d-block lh-1">{{ r.codigo }}</span>
        <span class="cantidad-regla d-block lh-1 mt-1">{{ r.cantidad }}</span>
      </button>
    </div>
    <p v-else class="text-muted small mb-0">{{ t.sinReglas }}</p>

    <small v-if="reglas.length" class="d-block mt-2" :class="invalido ? 'text-danger fw-semibold' : 'text-muted'">
      {{ invalido && !modelValue.length ? t.elegiUna : t.disponibles(disponibles) }}
    </small>

    <details v-if="excluidasPorRegla.length" class="excluidas small mt-2">
      <summary>
        <i class="bi bi-slash-circle me-1"></i>No entran en el examen:
        <span class="fw-semibold">{{ excluidasPorRegla.map(r => `Regla ${r.codigo} (${r.preguntas.length})`).join(' · ') }}</span>
        <span class="ver ms-1">Ver cuáles</span>
      </summary>
      <ul class="list-unstyled mb-0 mt-2">
        <li v-for="p in excluidasPorRegla.flatMap(r => r.preguntas)" :key="p.id" class="mb-1">
          <span class="fw-bold">{{ numeroPregunta(p) }}</span> {{ p.texto }}
        </li>
      </ul>
    </details>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { compararReglas, normalizarRegla, numeroPregunta } from '@/utils/cuestionarios'

// Selector de reglas del reglamento (1 a 18 y las que tienen nombre, ej. SAR) con la cantidad de preguntas de cada una.
// Lo usan la práctica del catálogo, el catálogo público y la programación de exámenes
// (reuniones de coordinadores y clases del curso). v-model: lista de códigos elegidos.
const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  reglas: { type: Array, default: () => [] },          // [{ codigo, cantidad }]
  excluidas: { type: Array, default: () => [] },       // [{ id, codigo, subcodigo, texto }] solo en exámenes: se avisa cuáles no entran
  titulo: { type: String, default: 'Reglas' },
  requerido: { type: Boolean, default: false },
  invalido: { type: Boolean, default: false },
  idioma: { type: String, default: 'es' },
  id: { type: String, default: 'reglas' }              // prefijo del id del switch "Todas" (si hay dos en la misma pantalla)
})
const emit = defineEmits(['update:modelValue'])

const TEXTOS = {
  es: {
    todas: 'Todas',
    sinReglas: 'No hay preguntas cargadas.',
    elegiUna: 'Elegí al menos una regla.',
    preguntasEnRegla: (n) => `${n} ${n === 1 ? 'pregunta' : 'preguntas'}`,
    disponibles: (n) => `${n} ${n === 1 ? 'pregunta disponible' : 'preguntas disponibles'} en las reglas elegidas.`
  },
  en: {
    todas: 'All',
    sinReglas: 'There are no questions.',
    elegiUna: 'Select at least one rule.',
    preguntasEnRegla: (n) => `${n} ${n === 1 ? 'question' : 'questions'}`,
    disponibles: (n) => `${n} ${n === 1 ? 'question' : 'questions'} in the selected rules.`
  }
}
const t = computed(() => TEXTOS[props.idioma] || TEXTOS.es)

const idTodas = computed(() => `${props.id}-todas`)

const todasElegidas = computed(() => props.reglas.length > 0 && props.reglas.every(r => props.modelValue.includes(r.codigo)))

const disponibles = computed(() => props.reglas
  .filter(r => props.modelValue.includes(r.codigo))
  .reduce((suma, r) => suma + Number(r.cantidad || 0), 0))

// Excluidas de las reglas elegidas, y las de reglas que no se pueden elegir porque no les queda ninguna pregunta
const excluidasPorRegla = computed(() => {
  const grupos = new Map()
  for (const p of props.excluidas) {
    const codigo = normalizarRegla(p.codigo)
    if (!props.modelValue.includes(codigo) && props.reglas.some(r => r.codigo === codigo)) continue
    if (!grupos.has(codigo)) grupos.set(codigo, [])
    grupos.get(codigo).push(p)
  }
  return [...grupos].map(([codigo, preguntas]) => ({ codigo, preguntas })).sort((a, b) => compararReglas(a.codigo, b.codigo))
})

const alternar = (codigo) => {
  const lista = props.modelValue.includes(codigo)
    ? props.modelValue.filter(c => c !== codigo)
    : [...props.modelValue, codigo]
  emit('update:modelValue', lista.sort(compararReglas))
}

const alternarTodas = () => emit('update:modelValue', todasElegidas.value ? [] : props.reglas.map(r => r.codigo))
</script>

<style scoped>
/* Botones grandes para tocar en el celular: 6 por fila, 9 desde tablet */
.grilla-reglas {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
  border-radius: 10px;
}
@media (min-width: 576px) {
  .grilla-reglas { grid-template-columns: repeat(9, 1fr); }
}
.grilla-invalida {
  outline: 1px solid var(--o-rojo, #dc2626);
  outline-offset: 4px;
}
.excluidas {
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--o-chip, #f1f5f9);
  color: var(--o-texto-medio, #475569);
}
.excluidas summary { list-style: none; cursor: pointer; }
.excluidas summary::-webkit-details-marker { display: none; }
.excluidas .ver { color: var(--o-rojo-texto, #dc2626); font-weight: 700; }
.excluidas[open] .ver { display: none; }
.excluidas ul { max-height: 220px; overflow-y: auto; }
.btn-regla {
  height: 50px;
  padding: 0;
  border-radius: 8px;
}
.cantidad-regla {
  font-size: 0.65rem;
  font-weight: 500;
  opacity: 0.75;
}
</style>
