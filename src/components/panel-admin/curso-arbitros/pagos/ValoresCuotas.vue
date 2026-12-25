<template>
  <div>
    <CuentaCobro />
    <p class="small text-muted">Cargá cuánto sale la cuota en cada mes. Los meses vacíos no se cobran. Si cambia el valor, lo que ya está pago no se modifica.</p>
    <div class="row g-3">
      <div v-for="(m, clave) in MODALIDADES_CURSO" :key="clave" class="col-lg-6">
        <form class="border rounded-3 p-3 h-100" novalidate @submit.prevent="guardar(clave)">
          <h3 class="h6 fw-bold mb-3">Curso {{ m.corta.toLowerCase() }} {{ anio }}</h3>

          <div class="bg-body-tertiary rounded-3 p-2 mb-3">
            <span class="small fw-bold mb-1 d-block">Mismo valor para varios meses</span>
            <div class="d-flex flex-wrap gap-2">
              <input v-model="rapido[clave].monto" type="number" min="0" inputmode="decimal" class="form-control form-control-sm shadow-none campo-rapido" placeholder="Valor" :aria-label="`Valor para varios meses, curso ${m.corta}`">
              <select v-model="rapido[clave].desde" class="form-select form-select-sm shadow-none campo-rapido" :aria-label="`Desde qué mes, curso ${m.corta}`">
                <option v-for="(mes, i) in MESES" :key="mes" :value="i + 1">Desde {{ mes.toLowerCase() }}</option>
              </select>
              <select v-model="rapido[clave].hasta" class="form-select form-select-sm shadow-none campo-rapido" :aria-label="`Hasta qué mes, curso ${m.corta}`">
                <option v-for="(mes, i) in MESES" :key="mes" :value="i + 1">Hasta {{ mes.toLowerCase() }}</option>
              </select>
              <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="!(Number(rapido[clave].monto) > 0) || rapido[clave].desde > rapido[clave].hasta" @click="completar(clave)">Completar</button>
            </div>
          </div>

          <div class="row g-2">
            <div v-for="(mes, i) in MESES" :key="mes" class="col-6 col-sm-4">
              <label :for="`cuota-${clave}-${i + 1}`" class="small fw-bold mb-1">{{ mes }}</label>
              <input :id="`cuota-${clave}-${i + 1}`" v-model="form[clave][i + 1]" type="number" min="0" step="0.01" inputmode="decimal" class="form-control form-control-sm shadow-none" placeholder="No se cobra">
            </div>
          </div>

          <div v-if="errores[clave]" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ errores[clave] }}</div>
          <div class="text-end mt-3">
            <button type="submit" class="btn btn-danger btn-sm rounded-pill fw-bold px-4" :disabled="!!guardando || !cambio(clave)">
              <span v-if="guardando === clave" class="spinner-border spinner-border-sm me-1"></span>{{ guardando === clave ? 'Guardando...' : 'Guardar valores' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, inject } from 'vue'
import { api } from '@/api/api'
import CuentaCobro from '@/components/panel-admin/curso-arbitros/pagos/CuentaCobro.vue'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { MESES } from '@/utils/fechas'

// valores: { anual: { 4: 15000, ... }, intensivo: {...} }
const props = defineProps({
  valores: { type: Object, required: true },
  anio: { type: String, required: true }
})
const emit = defineEmits(['guardado'])
const toast = inject('toast')

const CLAVES = Object.keys(MODALIDADES_CURSO)
const porModalidad = (crear) => Object.fromEntries(CLAVES.map(c => [c, crear(c)]))
const form = reactive(porModalidad(() => ({})))
const rapido = reactive(porModalidad(() => ({ monto: '', desde: 4, hasta: 11 }))) // el curso cobra de abril a noviembre
const errores = reactive(porModalidad(() => ''))
const guardando = ref('')

// Solo los meses con valor: { mes: monto }
const conValor = (valores) => Object.fromEntries(Object.entries(valores || {}).filter(([, v]) => v !== '' && v !== null).map(([mes, v]) => [mes, Number(v)]))
const cambio = (clave) => JSON.stringify(conValor(form[clave])) !== JSON.stringify(conValor(props.valores[clave]))

// Al guardar un curso no se pierde lo que se estaba escribiendo en el otro
watch(() => [props.anio, props.valores], ([anio, nuevos], anterior) => {
  CLAVES.forEach(c => {
    const editado = anterior && anterior[0] === anio && JSON.stringify(conValor(form[c])) !== JSON.stringify(conValor(anterior[1][c]))
    if (!editado) form[c] = { ...nuevos[c] }
    errores[c] = ''
  })
}, { immediate: true })

const completar = (clave) => {
  const { monto, desde, hasta } = rapido[clave]
  for (let mes = desde; mes <= hasta; mes++) form[clave][mes] = Number(monto)
}

const guardar = async (clave) => {
  if (guardando.value) return
  const valores = conValor(form[clave])
  errores[clave] = Object.values(valores).some(v => !(v > 0)) ? 'Cada cuota tiene que ser mayor a cero. Si un mes no se cobra, dejalo vacío.' : ''
  if (errores[clave]) return
  guardando.value = clave
  try {
    const res = await api.post({ entity: 'pagos_curso_arbitro', action: 'guardarValoresCuotasCurso', payload: { anio: Number(props.anio), modalidad: clave, valores } })
    if (!res.ok) {
      errores[clave] = res.message || 'No se pudieron guardar los valores.'
      return
    }
    toast({ titulo: 'Valores guardados', mensaje: `Curso ${MODALIDADES_CURSO[clave].corta.toLowerCase()} ${props.anio}.`, tipo: 'success' })
    emit('guardado')
  } catch (err) {
    console.error('Error al guardar los valores de las cuotas:', err)
    errores[clave] = 'Falló la conexión.'
  } finally {
    guardando.value = ''
  }
}
</script>

<style scoped>
.campo-rapido { width: auto; flex: 1 1 110px; }
</style>
