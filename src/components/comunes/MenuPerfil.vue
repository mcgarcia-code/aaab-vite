<template>
  <!-- Menú que se abre al tocar el usuario: hoja desde abajo en celular, panel en escritorio -->
  <div v-if="abierto" class="menu-perfil-fondo" @click="emit('cerrar')"></div>
  <section v-if="abierto" class="menu-perfil shadow-lg" aria-label="Menú de perfil">
    <div class="menu-perfil-asa d-md-none"></div>

    <div class="d-flex flex-column align-items-center gap-2 px-3 pt-3 pb-3">
      <div v-if="foto" class="perfil-wrap">
        <img :src="foto" @error="(e) => emit('error-foto', e)" class="perfil-img-grande" role="button" tabindex="0" alt="Ver foto de perfil ampliada"
             @keydown.enter.prevent="emit('ampliar-foto')" @keydown.space.prevent="emit('ampliar-foto')"
             @click="emit('ampliar-foto')">
        <button type="button" class="btn-editar-foto" @click="emit('cambiar-foto')" aria-label="Cambiar foto de perfil">
          <i class="bi bi-camera-fill"></i>
        </button>
      </div>
      <!-- Sin foto (panel admin): iniciales -->
      <span v-else class="perfil-iniciales" aria-hidden="true">{{ iniciales }}</span>
      <span class="nombre-perfil text-center">{{ nombre }}</span>
      <span class="id-perfil">{{ subtitulo }}</span>
    </div>

    <!-- Datos, credencial y foto: solo árbitros y alumnos del curso -->
    <div v-if="rutaDatos" class="border-top">
      <RouterLink :to="rutaDatos" class="opcion-perfil" @click="emit('cerrar')">
        <span class="opcion-icono"><i class="bi bi-person-lines-fill"></i></span>
        <span class="flex-grow-1">Datos personales</span>
        <i class="bi bi-chevron-right text-secondary"></i>
      </RouterLink>
      <RouterLink :to="rutaCredencial" class="opcion-perfil" @click="emit('cerrar')">
        <span class="opcion-icono"><i class="bi bi-person-badge"></i></span>
        <span class="flex-grow-1 d-flex flex-column">
          Ver credencial
          <small class="opcion-desc">{{ textoCredencial }}</small>
        </span>
        <i class="bi bi-chevron-right text-secondary"></i>
      </RouterLink>
      <button type="button" class="opcion-perfil" @click="emit('cambiar-foto')">
        <span class="opcion-icono"><i class="bi bi-camera"></i></span>
        <span class="flex-grow-1">Cambiar foto</span>
      </button>
    </div>
    <div class="border-top">
      <button type="button" class="opcion-perfil" @click="cambiarCuenta">
        <span class="opcion-icono"><i class="bi bi-people"></i></span>
        <span class="flex-grow-1">Cambiar de cuenta</span>
      </button>
      <button type="button" class="opcion-perfil opcion-salir" @click="emit('salir')">
        <span class="opcion-icono"><i class="bi bi-box-arrow-right"></i></span>
        <span class="flex-grow-1">Cerrar sesión</span>
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { useCuentas } from '@/composables/useCuentas'

// Menú de perfil común a panel-arbitro, panel-curso y panel-admin.
// Sin rutaDatos (admin) muestra solo Cambiar de cuenta y Cerrar sesión; sin foto, las iniciales.
const props = defineProps({
  abierto: { type: Boolean, default: false },
  foto: { type: String, default: '' },
  nombre: { type: String, default: '' },
  subtitulo: { type: String, default: '' },
  rutaDatos: { type: String, default: '' },
  rutaCredencial: { type: String, default: '' },
  textoCredencial: { type: String, default: '' }
})

const iniciales = computed(() =>
  props.nombre.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || '?'
)

const emit = defineEmits(['cerrar', 'cambiar-foto', 'ampliar-foto', 'salir', 'error-foto'])

const { abrirCuentas } = useCuentas()
const cambiarCuenta = () => {
  emit('cerrar')
  abrirCuentas()
}

const alPresionarTecla = (e) => {
  if (e.key === 'Escape' && props.abierto) emit('cerrar')
}

onMounted(() => window.addEventListener('keydown', alPresionarTecla))
onUnmounted(() => window.removeEventListener('keydown', alPresionarTecla))
</script>

<style scoped>
/* Celular: hoja que sube desde abajo. Escritorio: panel bajo el perfil del menú lateral */
.menu-perfil-fondo {
  position: fixed;
  inset: 0;
  background: var(--t-velo);
  z-index: 1040;
}

.menu-perfil {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1045;
  background: var(--t-tarjeta);
  border-radius: 24px 24px 0 0;
  padding-bottom: 16px;
  max-height: 90vh;
  overflow-y: auto;
  animation: subirMenu 0.2s ease-out;
}

.menu-perfil-asa {
  width: 40px;
  height: 4px;
  border-radius: 4px;
  background: var(--t-borde-fuerte);
  margin: 10px auto 0;
}

@keyframes subirMenu {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

@media (min-width: 768px) {
  .menu-perfil-fondo { background: transparent; }
  .menu-perfil {
    position: absolute;
    top: 76px;
    left: 24px;
    right: auto;
    bottom: auto;
    width: 320px;
    border-radius: 16px;
    padding-bottom: 8px;
    animation: none;
  }
}

.perfil-wrap {
  position: relative;
  display: inline-block;
  line-height: 0;
}

.perfil-img-grande {
  width: 88px;
  height: 88px;
  border-radius: 50%;
  object-fit: cover;
  cursor: zoom-in;
}

.btn-editar-foto {
  position: absolute;
  bottom: -4px;
  right: -4px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #0f172a;
  border: 3px solid var(--t-tarjeta);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
  cursor: pointer;
  transition: background 0.2s;
  padding: 0;
}
.btn-editar-foto:hover { background: #334155; }

.perfil-iniciales {
  width: 88px;
  height: 88px;
  border-radius: 50%;
  background: var(--t-icono-fondo);
  color: var(--t-icono-texto);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.8rem;
  font-weight: 800;
}

.nombre-perfil { font-size: 1.1rem; font-weight: 800; color: var(--t-texto); }

.id-perfil {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--t-texto-medio);
  background: var(--t-chip);
  padding: 4px 10px;
  border-radius: 50rem;
}

.opcion-perfil {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 56px;
  padding: 0 16px;
  background: none;
  border: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--t-texto);
  text-decoration: none;
  text-align: left;
}
.opcion-perfil:hover { background: var(--t-tarjeta-hover); }

.opcion-icono {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: var(--t-icono-fondo);
  color: var(--t-icono-texto);
  display: flex;
  align-items: center;
  justify-content: center;
}

.opcion-desc { font-size: 0.75rem; font-weight: 500; color: var(--t-texto-suave); }

.opcion-salir { color: var(--t-peligro-texto); }
.opcion-salir .opcion-icono { background: var(--t-icono-fondo); color: var(--t-peligro-texto); }
</style>
