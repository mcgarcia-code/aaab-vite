<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Alias y CBU donde se reciben los pagos</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
          </div>
        </div>
        <div class="card-body p-3 bg-white">
          <div class="contenido">
            <EstadoCargando v-if="cargando" texto="Cargando la cuenta" />
            <EstadoError v-else-if="errorCarga" @reintentar="cargar" />

            <form v-else-if="editando" class="row g-2" novalidate @submit.prevent="guardar">
              <div v-for="c in CAMPOS" :key="c.clave" class="col-sm-6">
                <label :for="`cuenta-${c.clave}`" class="small fw-bold mb-1">{{ c.etiqueta }}</label>
                <input :id="`cuenta-${c.clave}`" v-model.trim="form[c.clave]" :maxlength="c.largo" :inputmode="c.clave === 'cbu' ? 'numeric' : 'text'" autocomplete="off" class="form-control form-control-sm shadow-none">
              </div>
              <div v-if="error" class="col-12"><div class="alert alert-danger small py-2 mb-0" role="alert">{{ error }}</div></div>
              <div class="col-12 d-flex justify-content-end gap-2 mt-3">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="editando = false">Cancelar</button>
                <button type="submit" class="btn btn-danger btn-sm rounded-pill fw-bold px-4" :disabled="guardando">
                  <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar cuenta' }}
                </button>
              </div>
            </form>

            <template v-else-if="cuenta">
              <DatosCuentaCobro :cuenta="cuenta" />
              <p class="small text-muted mt-2 mb-3">La ven los alumnos del curso al pagar una cuota por transferencia. Última modificación: {{ fechaArg(cuenta.actualizado_en) }}, {{ cuenta.responsable }}.</p>
              <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="editar">Cambiar cuenta</button>
            </template>
            <template v-else>
              <p class="small text-muted mb-3">Todavía no hay una cuenta cargada. Hasta que la cargues, los alumnos del curso no pueden pagar por transferencia desde la web.</p>
              <button type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-4" @click="editar">Cargar cuenta</button>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import DatosCuentaCobro from '@/components/comunes/pagos/DatosCuentaCobro.vue'
import { fechaArg } from '@/utils/fechas'

useHead({ title: 'Cuenta para transferencias | AAAB' })

// La misma cuenta para los aportes y el curso
const toast = inject('toast')

const CAMPOS = [
  { clave: 'titular', etiqueta: 'A nombre de *', largo: 120 },
  { clave: 'banco', etiqueta: 'Banco', largo: 80 },
  { clave: 'alias', etiqueta: 'Alias', largo: 20 },
  { clave: 'cbu', etiqueta: 'CBU o CVU (22 números)', largo: 30 }
]
const cuenta = ref(null)
const cargando = ref(true)
const errorCarga = ref(false)
const editando = ref(false)
const guardando = ref(false)
const error = ref('')
const form = reactive({ titular: '', banco: '', alias: '', cbu: '' })

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'pagos_informados', action: 'obtenerCuentaCobro', payload: {} })
  errorCarga.value = !res.ok
  if (res.ok) cuenta.value = res.payload.cuenta
  cargando.value = false
}
onMounted(cargar)

const editar = () => {
  CAMPOS.forEach(({ clave }) => { form[clave] = cuenta.value?.[clave] || '' })
  error.value = ''
  editando.value = true
}

const guardar = async () => {
  if (guardando.value) return
  error.value = !form.titular ? 'Indicá a nombre de quién está la cuenta.' : !form.alias && !form.cbu ? 'Cargá el alias o el CBU.' : ''
  if (error.value) return
  guardando.value = true
  try {
    const res = await api.post({ entity: 'pagos_informados', action: 'guardarCuentaCobro', payload: { ...form } })
    if (!res.ok) {
      error.value = res.message || 'No se pudo guardar la cuenta.'
      return
    }
    toast({ titulo: 'Cuenta guardada', mensaje: form.alias || form.cbu, tipo: 'success' })
    editando.value = false
    await cargar()
  } catch (err) {
    console.error('Error al guardar la cuenta:', err)
    error.value = 'Falló la conexión.'
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.contenido { max-width: 640px; }
</style>
