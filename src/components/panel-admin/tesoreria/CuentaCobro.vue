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
          <PestanasSeccion :model-value="tipo" :pestanas="PESTANAS" class="mb-3" @update:model-value="elegir" />
          <div class="contenido">
            <EstadoCargando v-if="cargando" texto="Cargando la cuenta" />
            <EstadoError v-else-if="errorCarga" @reintentar="cargar" />

            <form v-else-if="editando" class="row g-2" :aria-label="`Cuenta de ${actual.etiqueta}`" novalidate @submit.prevent="guardar">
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
              <p class="small text-muted mt-2 mb-3">{{ actual.quienes }}<template v-if="tipo === 'aportes' && usanAportes"> Por ahora también se usa para {{ usanAportes }}, que no {{ usanAportes.includes(' e ') ? 'tienen' : 'tiene' }} una propia.</template> Última modificación: {{ fechaArg(cuenta.actualizado_en) }}, {{ cuenta.responsable }}.</p>
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="editar">Cambiar cuenta</button>
                <button v-if="tipo !== 'aportes' && cuentas.aportes" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="confirmarUsarAportes">Usar la misma que Aportes</button>
              </div>
            </template>
            <!-- Curso e Indumentaria sin cuenta propia: usan la de Aportes -->
            <template v-else-if="cuentas.aportes">
              <div class="alert alert-info small py-2" role="status"><i class="bi bi-info-circle me-1"></i>{{ actual.etiqueta }} todavía no tiene una cuenta propia: por ahora se muestra la de Aportes. Para cargarle una distinta, tocá «Usar otra cuenta».</div>
              <DatosCuentaCobro :cuenta="cuentas.aportes" class="mb-3" />
              <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="editar">Usar otra cuenta</button>
            </template>
            <template v-else>
              <p class="small text-muted mb-3">{{ tipo === 'aportes' ? 'Todavía no hay una cuenta cargada. Curso e Indumentaria también usan esta si no tienen una propia.' : 'Todavía no hay una cuenta cargada, ni acá ni en Aportes.' }} Hasta que la cargues, nadie puede pagar por transferencia desde la web.</p>
              <button type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-4" @click="editar">Cargar cuenta</button>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import DatosCuentaCobro from '@/components/comunes/pagos/DatosCuentaCobro.vue'
import { fechaArg } from '@/utils/fechas'

useHead({ title: 'Cuentas para transferencias | AAAB' })

// Una cuenta para cada cosa. Curso e Indumentaria usan la de Aportes mientras no tengan una propia
const toast = inject('toast')
const notificar = inject('notificar')

const PESTANAS = [
  { clave: 'aportes', etiqueta: 'Aportes', icono: 'bi-cash-coin', quienes: 'La ven los árbitros al pagar sus aportes.' },
  { clave: 'curso', etiqueta: 'Curso de árbitros', icono: 'bi-mortarboard', quienes: 'La ven los alumnos del curso al pagar, y va en los emails de inscripción y de alta.' },
  { clave: 'indumentaria', etiqueta: 'Indumentaria', icono: 'bi-bag', quienes: 'La ven los árbitros al pagar un pedido de indumentaria.' }
]
const tipo = ref('aportes')
const actual = computed(() => PESTANAS.find(p => p.clave === tipo.value))

const CAMPOS = [
  { clave: 'titular', etiqueta: 'A nombre de *', largo: 120 },
  { clave: 'banco', etiqueta: 'Banco', largo: 80 },
  { clave: 'alias', etiqueta: 'Alias', largo: 20 },
  { clave: 'cbu', etiqueta: 'CBU o CVU (22 números)', largo: 30 }
]
const cuentas = ref({}) // la propia de cada uno; null si no tiene
const cuenta = computed(() => cuentas.value[tipo.value] || null)
const usanAportes = computed(() => PESTANAS.filter(p => p.clave !== 'aportes' && !cuentas.value[p.clave]).map(p => p.etiqueta).join(' e '))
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
  if (res.ok) cuentas.value = res.payload.cuentas || {}
  cargando.value = false
}
onMounted(cargar)

const elegir = (clave) => {
  if (guardando.value) return
  tipo.value = clave
  editando.value = false
}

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
    const res = await api.post({ entity: 'pagos_informados', action: 'guardarCuentaCobro', payload: { tipo: tipo.value, ...form } })
    if (!res.ok) {
      error.value = res.message || 'No se pudo guardar la cuenta.'
      return
    }
    toast({ titulo: 'Cuenta guardada', mensaje: `${actual.value.etiqueta}: ${form.alias || form.cbu}`, tipo: 'success' })
    editando.value = false
    await cargar()
  } catch (err) {
    console.error('Error al guardar la cuenta:', err)
    error.value = 'Falló la conexión.'
  } finally {
    guardando.value = false
  }
}

const confirmarUsarAportes = () => {
  const { clave, etiqueta } = actual.value
  notificar({
    titulo: '¿Usar la misma cuenta que Aportes?',
    mensaje: `Se quita la cuenta propia de ${etiqueta}. Los pagos nuevos van a ir a la de Aportes: ${cuentas.value.aportes.alias || cuentas.value.aportes.cbu}.`,
    tipo: 'success',
    textoConfirmar: 'Usar la de Aportes',
    alConfirmar: async () => {
      const res = await api.post({ entity: 'pagos_informados', action: 'guardarCuentaCobro', payload: { tipo: clave, usarAportes: true } })
      if (!res?.ok) {
        toast({ titulo: 'No se pudo cambiar', mensaje: res?.message, tipo: 'danger' })
        return
      }
      toast({ titulo: 'Listo', mensaje: `${etiqueta} usa la cuenta de Aportes.`, tipo: 'success' })
      cargar()
    }
  })
}
</script>

<style scoped>
.contenido { max-width: 640px; }
</style>
