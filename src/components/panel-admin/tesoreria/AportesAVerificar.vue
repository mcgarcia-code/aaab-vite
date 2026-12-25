<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Transferencias de los árbitros · {{ plural(informados.pendientes.length, 'pago', 'pagos') }} para verificar</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
          </div>
        </div>
        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando los pagos" />
          <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
          <PagosAVerificar v-else tipo="aportes" :pendientes="informados.pendientes" :rechazados="informados.rechazados" @confirmar="confirmar" @cambio="alCambiar" />
        </div>
      </div>
    </div>

    <ModalPago :persona="aConfirmar" @close="aConfirmar = null" @guardado="alCambiar" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import PagosAVerificar from '@/components/comunes/pagos/PagosAVerificar.vue'
import ModalPago from '@/components/panel-admin/tesoreria/estado-cuenta/ModalPago.vue'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import { plural } from '@/utils/aportes'

useHead({ title: 'Pagos a verificar | AAAB' })

const { cargarPendientes } = useModulosAdmin()
const informados = ref({ pendientes: [], rechazados: [], ultimo_cierre: null })
const cargando = ref(true)
const errorCarga = ref(false)
const aConfirmar = ref(null)

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'pagos_informados_aportes', action: 'obtenerAportesInformados', payload: {} })
  errorCarga.value = !res.ok
  if (res.ok) informados.value = res.payload
  cargando.value = false
}
onMounted(cargar)

const confirmar = (p) => {
  aConfirmar.value = { id: p.id_persona, arbitro: p.persona, saldo: p.saldo, informado: p, ultimoCierre: informados.value.ultimo_cierre }
}

const alCambiar = () => {
  aConfirmar.value = null
  cargarPendientes() // el contador del menú
  cargar()
}
</script>

<style scoped>
</style>
