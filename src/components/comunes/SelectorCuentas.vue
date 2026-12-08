<template>
  <ModalBase :show="abierto" icono="bi-people" color-icono="bg-danger-subtle text-danger" max-width="440px" @close="cerrarCuentas">
    <template #header>Cambiar de cuenta</template>

    <p class="small text-muted text-center mb-3">Cuentas con sesión iniciada en este dispositivo.</p>

    <ul class="list-unstyled d-flex flex-column gap-2 mb-3">
      <li v-for="c in cuentas" :key="c.clave">
        <button
          type="button"
          class="cuenta w-100 d-flex align-items-center gap-3 text-start border rounded-3 p-2 p-sm-3"
          :class="{ activa: c.activa }"
          :disabled="c.activa || cambiando"
          :aria-current="c.activa ? 'true' : undefined"
          @click="cambiar(c)"
        >
          <span class="avatar flex-shrink-0" :class="'avatar-' + tipoDe(c.user).clave" aria-hidden="true">
            <i class="bi" :class="tipoDe(c.user).icono"></i>
          </span>
          <span class="flex-grow-1 min-w-0">
            <span class="d-block fw-bold text-truncate">{{ nombreDe(c.user) }}</span>
            <span class="d-block small text-muted text-truncate">{{ tipoDe(c.user).texto }}{{ detalleDe(c.user) ? ' · ' + detalleDe(c.user) : '' }}</span>
          </span>
          <span v-if="c.activa" class="badge rounded-pill text-bg-success flex-shrink-0">Activa</span>
          <span v-else-if="cambiando === c.clave" class="spinner-border spinner-border-sm text-danger flex-shrink-0"></span>
          <i v-else class="bi bi-chevron-right text-secondary flex-shrink-0"></i>
        </button>
      </li>
    </ul>

    <button type="button" class="btn btn-outline-danger w-100 fw-bold rounded-pill" :disabled="!!cambiando" @click="agregar">
      <i class="bi bi-person-plus me-1"></i>Agregar otra cuenta
    </button>

    <button
      v-if="cuentas.length > 1"
      type="button"
      class="btn btn-link w-100 small text-muted text-decoration-none mt-2"
      :disabled="!!cambiando"
      @click="confirmarCerrarTodas"
    >
      Cerrar sesión en todas las cuentas
    </button>
  </ModalBase>
</template>

<script setup>
import { ref, watch, inject } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import { auth } from '@/api/auth'
import { useCuentas } from '@/composables/useCuentas'
import { quitarDeEsteDispositivo } from '@/composables/usePush'

const notificar = inject('notificar')
const { abierto, cerrarCuentas } = useCuentas()

const cuentas = ref([])
const cambiando = ref(null)

watch(abierto, (valor) => {
  if (valor) cuentas.value = auth.cuentas()
})

const tipoDe = (user) => {
  if (user?.rol === 'alumno_curso') return { clave: 'curso', icono: 'bi-mortarboard', texto: 'Curso de árbitros' }
  if (user?.esAutoridad) return { clave: 'admin', icono: 'bi-shield-lock', texto: 'Panel de gestión' }
  return { clave: 'arbitro', icono: 'bi-person-badge', texto: 'Árbitro' }
}

const nombreDe = (user) => {
  if (user?.esAutoridad) return user.nombre || user.usuario || 'Usuario del panel'
  return [user?.nombre, user?.apellido].filter(Boolean).join(' ') || user?.email || 'Cuenta'
}

const detalleDe = (user) => (user?.esAutoridad ? user.usuario : user?.email) || ''

const cambiar = (c) => {
  if (c.activa) return
  cambiando.value = c.clave
  auth.cambiarCuenta(c.clave)
}

const agregar = () => {
  cerrarCuentas()
  auth.agregarCuenta()
}

const confirmarCerrarTodas = () => {
  notificar({
    titulo: '¿Cerrar todas las sesiones?',
    mensaje: `Se cierran las ${cuentas.value.length} cuentas de este dispositivo y vas a tener que volver a ingresar.`,
    tipo: 'danger',
    textoConfirmar: 'Cerrar todas',
    alConfirmar: async () => {
      cambiando.value = 'todas'
      // Si hay una cuenta de árbitro activa, este dispositivo deja de recibir sus avisos (como mucho se espera 2 s)
      await Promise.race([
        quitarDeEsteDispositivo().catch(() => {}),
        new Promise(resolver => setTimeout(resolver, 2000))
      ])
      auth.logout({ todas: true })
    }
  })
}
</script>

<style scoped>
.min-w-0 { min-width: 0; }

.cuenta {
  background: var(--t-superficie, #f8fafc);
  color: var(--t-texto, #0f172a);
  transition: border-color 0.15s, background-color 0.15s;
}
.cuenta:not(:disabled):hover { border-color: var(--bs-danger) !important; }
.cuenta.activa {
  border-color: var(--bs-success-border-subtle) !important;
  background: var(--bs-success-bg-subtle);
  opacity: 1;
}

.avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
}
.avatar-arbitro { background: var(--bs-danger-bg-subtle); color: var(--bs-danger-text-emphasis); }
.avatar-admin { background: var(--bs-primary-bg-subtle); color: var(--bs-primary-text-emphasis); }
.avatar-curso { background: var(--bs-warning-bg-subtle); color: var(--bs-warning-text-emphasis); }
</style>
