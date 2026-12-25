<template>
  <div class="dark-background-section py-5 px-3 animate__animated animate__fadeIn">
    <div class="tarjeta card border-0 shadow-lg mx-auto overflow-hidden">
      <div class="encabezado d-flex align-items-center justify-content-center gap-3 p-3">
        <img :src="logo" alt="" class="logo">
        <span class="text-white fw-bold small lh-sm">Asociación Argentina<br>de Árbitros de Handball</span>
      </div>

      <EstadoCargando v-if="cargando" texto="Verificando credencial" />
      <EstadoVacio v-else-if="!credencial" :error="errorCarga" icono="bi-qr-code" titulo="Este código no es válido"
                   mensaje="Puede ser de una credencial anterior. Pedile al árbitro que la abra de nuevo desde su panel." @reintentar="cargar" />

      <div v-else class="card-body text-center p-4">
        <img :src="credencial.foto || FOTO_SIN_FOTO_ROJA" :alt="`Foto de ${credencial.nombre} ${credencial.apellido}`" class="foto mb-3">
        <h1 class="h4 fw-bold text-dark text-break mb-1">{{ credencial.nombre }} {{ credencial.apellido }}</h1>
        <p v-if="credencial.grupo" class="text-muted mb-3">{{ credencial.grupo }}</p>
        <span class="estado-pill px-3 py-2 fs-6" :class="credencial.activo ? 'estado-verde' : 'estado-rojo'">
          <i :class="['bi me-1', credencial.activo ? 'bi-check-circle-fill' : 'bi-x-circle-fill']" aria-hidden="true"></i>{{ credencial.activo ? 'Activo' : 'Inactivo' }}
        </span>
        <p class="small text-muted mt-3 mb-0">Verificado el {{ verificadoEl }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
// Lo que se ve al escanear el QR de la credencial del árbitro
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { FOTO_SIN_FOTO_ROJA } from '@/utils/fotoPorDefecto'
import logo from '@/assets/fotos/logo.png'

// No tiene que aparecer en los buscadores
useHead({ title: 'Credencial de árbitro | AAAB', meta: [{ name: 'robots', content: 'noindex, nofollow' }] })

const route = useRoute()
const credencial = ref(null)
const cargando = ref(true)
const errorCarga = ref(false)
const verificadoEl = ref('')

const cargar = async () => {
  cargando.value = true
  errorCarga.value = false
  const res = await api.get({ entity: 'credencial', action: 'verCredencial', payload: { codigo: route.params.codigo } })
  if (res?.ok) {
    credencial.value = res.payload
    verificadoEl.value = new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
  } else {
    errorCarga.value = !/inválida/i.test(res?.message || '')
  }
  cargando.value = false
}

onMounted(cargar)
</script>

<style scoped>
.tarjeta { max-width: 400px; border-radius: 16px; }
.encabezado { background: #1a1a1a; }
.logo { height: 56px; width: auto; }
.foto { width: 180px; height: 180px; object-fit: cover; border-radius: 16px; border: 4px solid var(--o-chip, #f1f5f9); }
</style>
