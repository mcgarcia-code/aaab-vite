<template>
  <div>
    <p class="small text-muted">Cargá cuánto sale cada cuota y hasta qué día se puede pagar. Los meses sin valor no se cobran: para una cuota única, cargá uno solo. La matrícula es solo del curso anual, desde 2027. Si cambia el valor, lo que ya está pago no se modifica.</p>
    <div class="row g-3">
      <div v-for="(m, clave) in MODALIDADES_CURSO" :key="clave" class="col-lg-6">
        <!-- Ya cargado: se ve lo guardado y se edita a pedido -->
        <div v-if="cargado(clave) && !editando[clave]" class="border rounded-3 p-3 h-100">
          <h3 class="h6 fw-bold mb-3">Curso {{ m.corta.toLowerCase() }} {{ anio }}</h3>
          <div class="alert alert-success small py-2 mb-3" role="status">
            <i class="bi bi-check-circle-fill me-1"></i>El valor de este curso ya está cargado. Podés editarlo desde acá.
          </div>
          <ul class="list-unstyled small mb-3">
            <li v-for="c in cuotasDe(clave)" :key="c.mes" class="d-flex flex-wrap justify-content-between gap-2 py-1 border-bottom">
              <span class="fw-bold">{{ nombreCuota(c.mes) }}</span>
              <span>{{ dinero(c.monto) }} <span class="text-muted">· hasta el {{ fechaArg(c.vence) }}</span></span>
            </li>
          </ul>
          <div class="text-end">
            <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-4" :aria-label="`Editar valores del curso ${m.corta.toLowerCase()}`" @click="editando[clave] = true"><i class="bi bi-pencil me-1"></i>Editar valores</button>
          </div>
        </div>
        <form v-else class="border rounded-3 p-3 h-100" novalidate @submit.prevent="guardar(clave)">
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
              <select v-model="rapido[clave].dia" class="form-select form-select-sm shadow-none campo-rapido" :aria-label="`Día máximo de pago, curso ${m.corta}`">
                <option v-for="d in 28" :key="d" :value="d">Hasta el día {{ d }}</option>
              </select>
              <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="!(Number(rapido[clave].monto) > 0) || rapido[clave].desde > rapido[clave].hasta" @click="completar(clave)">Completar</button>
            </div>
          </div>

          <div class="row g-2 small text-muted mb-1" aria-hidden="true">
            <span class="col-3">Cuota</span><span class="col-4">Valor</span><span class="col-5">Fecha máxima</span>
          </div>
          <div v-for="n in cuotasDelForm(clave)" :key="n" class="row g-2 mb-2 align-items-center">
            <label :for="`cuota-${clave}-${n}`" class="col-3 small fw-bold text-truncate" :title="nombreCuota(n)">{{ nombreCuota(n) }}</label>
            <div class="col-4">
              <input :id="`cuota-${clave}-${n}`" v-model="form[clave][n]" type="number" min="0" step="0.01" inputmode="decimal" class="form-control form-control-sm shadow-none" placeholder="No se cobra">
            </div>
            <div class="col-5">
              <input v-if="tieneValor(clave, n)" v-model="fechas[clave][n]" type="date" :min="`${anio}-01-01`" :max="`${anio}-12-31`" class="form-control form-control-sm shadow-none" :aria-label="`Fecha máxima de pago de ${nombreCuota(n).toLowerCase()}, curso ${m.corta}`">
            </div>
          </div>

          <div v-if="errores[clave]" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ errores[clave] }}</div>
          <div class="d-flex justify-content-end gap-2 mt-3">
            <button v-if="cargado(clave)" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-4" :disabled="!!guardando" @click="cancelar(clave)">Cancelar</button>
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
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { MATRICULA, llevaMatricula, nombreCuota, venceComun } from '@/utils/cuotasCurso'
import { dinero } from '@/utils/aportes'
import { MESES, fechaArg } from '@/utils/fechas'

// valores: { anual: { 4: 15000, ... }, intensivo: {...} } · vencimientos: { anual: { 4: '2027-04-10', ... }, intensivo: {...} }
const props = defineProps({
  valores: { type: Object, required: true },
  vencimientos: { type: Object, default: () => ({}) },
  anio: { type: String, required: true }
})
const emit = defineEmits(['guardado'])
const toast = inject('toast')

const CLAVES = Object.keys(MODALIDADES_CURSO)
const porModalidad = (crear) => Object.fromEntries(CLAVES.map(c => [c, crear(c)]))
const form = reactive(porModalidad(() => ({})))
const fechas = reactive(porModalidad(() => ({})))
const rapido = reactive(porModalidad(() => ({ monto: '', desde: 4, hasta: 11, dia: 10 }))) // el anual se cobra de abril a noviembre
Object.assign(rapido.intensivo, { desde: 2, hasta: 2 }) // el intensivo, una sola vez en febrero
const errores = reactive(porModalidad(() => ''))
const guardando = ref('')
const editando = reactive(porModalidad(() => false))

// La matrícula (solo del anual, desde 2027) y los 12 meses
const cuotasDelForm = (clave) => [...(llevaMatricula(clave, props.anio) ? [MATRICULA] : []), ...MESES.map((_, i) => i + 1)]

// Solo los meses con valor: { mes: monto }
const conValor = (valores) => Object.fromEntries(Object.entries(valores || {}).filter(([, v]) => v !== '' && v !== null).map(([mes, v]) => [mes, Number(v)]))
const tieneValor = (clave, mes) => ![undefined, null, ''].includes(form[clave][mes])
// Valor y fecha de cada mes que se cobra, para comparar con lo guardado
const texto = (valores, vencen) => JSON.stringify(Object.entries(conValor(valores)).map(([mes, v]) => [mes, v, vencen?.[mes] || '']))
const cambio = (clave) => texto(form[clave], fechas[clave]) !== texto(props.valores[clave], props.vencimientos[clave])
// Los meses sin fecha guardada proponen el día común; la de la matrícula hay que elegirla
const fechasDe = (guardadas) => ({ [MATRICULA]: guardadas?.[MATRICULA] || '', ...Object.fromEntries(MESES.map((_, i) => [i + 1, guardadas?.[i + 1] || venceComun(props.anio, i + 1)])) })

const cargado = (clave) => Object.keys(conValor(props.valores[clave])).length > 0
const cuotasDe = (clave) => Object.entries(conValor(form[clave])).map(([mes, monto]) => ({ mes: Number(mes), monto, vence: fechas[clave][mes] }))
const restaurar = (clave, valores = props.valores, vencen = props.vencimientos) => {
  form[clave] = { ...valores[clave] }
  fechas[clave] = fechasDe(vencen[clave])
}
const cancelar = (clave) => {
  restaurar(clave)
  errores[clave] = ''
  editando[clave] = false
}

// Al guardar un curso no se pierde lo que se estaba escribiendo en el otro
watch(() => [props.anio, props.valores, props.vencimientos], ([anio, nuevos, vencen], anterior) => {
  CLAVES.forEach(c => {
    const editado = anterior && anterior[0] === anio && texto(form[c], fechas[c]) !== texto(anterior[1][c], anterior[2][c])
    if (!editado) {
      restaurar(c, nuevos, vencen)
      if (anterior && anterior[0] !== anio) editando[c] = false
    }
    errores[c] = ''
  })
}, { immediate: true })

const completar = (clave) => {
  const { monto, desde, hasta, dia } = rapido[clave]
  for (let mes = desde; mes <= hasta; mes++) {
    form[clave][mes] = Number(monto)
    fechas[clave][mes] = `${venceComun(props.anio, mes).slice(0, 8)}${String(dia).padStart(2, '0')}`
  }
}

const guardar = async (clave) => {
  if (guardando.value) return
  const valores = conValor(form[clave])
  errores[clave] = Object.values(valores).some(v => !(v > 0)) ? 'Cada cuota tiene que ser mayor a cero. Si un mes no se cobra, dejalo vacío.' : ''
  const vencimientos = Object.fromEntries(Object.keys(valores).map(mes => [mes, fechas[clave][mes]]))
  if (!errores[clave] && MATRICULA in valores && !fechas[clave][MATRICULA]) errores[clave] = 'Elegí hasta qué fecha se paga la matrícula.'
  if (!errores[clave] && Object.values(vencimientos).some(f => !f?.startsWith(props.anio))) errores[clave] = `Cada cuota necesita una fecha máxima de pago de ${props.anio}.`
  if (errores[clave]) return
  guardando.value = clave
  try {
    const res = await api.post({ entity: 'pagos_curso_arbitro', action: 'guardarValoresCuotasCurso', payload: { anio: Number(props.anio), modalidad: clave, valores, vencimientos } })
    if (!res.ok) {
      errores[clave] = res.message || 'No se pudieron guardar los valores.'
      return
    }
    editando[clave] = false
    toast({ titulo: 'Valores guardados', mensaje: `El valor del curso ${MODALIDADES_CURSO[clave].corta.toLowerCase()} ${props.anio} quedó cargado. Podés editarlo cuando quieras.`, tipo: 'success' })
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
