<template>
  <div class="menu-panel py-3 animate__animated animate__fadeIn" :class="{ ancho: enColumnas }">

    <!-- ============ PERFIL ============ -->
    <section class="tarjeta-perfil">
      <div class="d-flex align-items-center gap-3 p-3">
        <img v-if="foto" :src="foto" class="menu-foto" alt="" @error="emit('error-foto', $event)">
        <span v-else class="menu-foto menu-iniciales">{{ iniciales }}</span>
        <div class="min-w-0">
          <p class="menu-nombre text-truncate m-0">{{ nombre }}</p>
          <p class="menu-id m-0">{{ subtitulo }}</p>
        </div>
      </div>
      <RouterLink v-for="e in enlaces" :key="e.to" :to="e.to" class="opcion-perfil">
        <i :class="['bi', e.icono]" aria-hidden="true"></i>
        <span class="flex-grow-1">{{ e.texto }}</span>
        <i class="bi bi-chevron-right flecha" aria-hidden="true"></i>
      </RouterLink>
      <button v-if="foto" type="button" class="opcion-perfil" @click="emit('cambiar-foto')">
        <i class="bi bi-camera" aria-hidden="true"></i>
        <span class="flex-grow-1">Cambiar foto</span>
      </button>
      <button type="button" class="opcion-perfil" @click="abrirCuentas">
        <i class="bi bi-people" aria-hidden="true"></i>
        <span class="flex-grow-1">Cambiar de cuenta</span>
        <i class="bi bi-chevron-right flecha" aria-hidden="true"></i>
      </button>
      <button type="button" class="opcion-perfil opcion-salir" @click="emit('salir')">
        <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
        <span class="flex-grow-1">Cerrar sesión</span>
      </button>
    </section>

    <SelectorTema />

    <!-- ============ BUSCADOR DE MÓDULOS ============ -->
    <label class="buscador">
      <i class="bi bi-search" aria-hidden="true"></i>
      <input v-model="busqueda" type="search" :placeholder="`Buscar un módulo… (ej. ${ejemplo})`" aria-label="Buscar un módulo">
      <button v-if="busqueda" type="button" class="buscador-limpiar" aria-label="Borrar búsqueda" @click="busqueda = ''">
        <i class="bi bi-x-lg" aria-hidden="true"></i>
      </button>
    </label>

    <ListaModulos v-if="gruposFiltrados.length" :grupos="gruposFiltrados" :en-columnas="enColumnas" />
    <p v-else class="sin-resultados">No hay módulos con “{{ busqueda }}”.</p>
  </div>
</template>

<script setup>
// Pestaña Menú de los tres paneles (árbitro, alumno del curso y gestión): perfil, apariencia y módulos con buscador
import { ref, computed } from 'vue'
import { useCuentas } from '@/composables/useCuentas'
import { filtrarModulos } from '@/utils/modulos'
import ListaModulos from '@/components/comunes/ListaModulos.vue'
import SelectorTema from '@/components/comunes/SelectorTema.vue'

const props = defineProps({
  nombre: { type: String, default: '' },
  subtitulo: { type: String, default: '' },
  // Sin foto (panel de gestión) se muestran las iniciales y no aparece "Cambiar foto"
  foto: { type: String, default: '' },
  // [{ to, icono, texto }]
  enlaces: { type: Array, default: () => [] },
  // [{ categoria, items: [{ title, desc, to }] }]
  grupos: { type: Array, required: true },
  enColumnas: { type: Boolean, default: false },
  ejemplo: { type: String, default: 'licencia' }
})
const emit = defineEmits(['cambiar-foto', 'salir', 'error-foto'])

const { abrirCuentas } = useCuentas()
const iniciales = computed(() => props.nombre.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join(''))

const busqueda = ref('')
const gruposFiltrados = computed(() => filtrarModulos(props.grupos, busqueda.value))
</script>

<style scoped>
.menu-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 720px;
}
.menu-panel.ancho { max-width: none; }

.min-w-0 { min-width: 0; }

/* ============ PERFIL ============ */
.tarjeta-perfil {
  background: var(--t-tarjeta);
  border-radius: 16px;
  overflow: hidden;
}

.menu-foto {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.menu-iniciales {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #334155;
  color: #fff;
  font-weight: 700;
  font-size: 1.1rem;
}

.menu-nombre { font-size: 1rem; font-weight: 800; color: var(--t-texto); }
.menu-id { font-size: 0.85rem; color: var(--t-texto-medio); }

.opcion-perfil {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 52px;
  padding: 0 16px;
  border: 0;
  border-top: 1px solid var(--t-tarjeta-borde);
  background: none;
  color: var(--t-texto);
  font-size: 0.9rem;
  font-weight: 600;
  text-decoration: none;
  text-align: left;
}
.opcion-perfil > .bi:first-child { color: var(--t-icono-texto); font-size: 1rem; width: 20px; text-align: center; }
.opcion-perfil:hover { background: var(--t-tarjeta-hover); }
.flecha { color: var(--t-texto-tenue); font-size: 0.8rem; }

/* ============ BUSCADOR ============ */
.buscador {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 14px;
  background: var(--t-baldosa);
  border: 1px solid var(--t-baldosa-borde);
  border-radius: 16px;
  color: var(--t-sobre-fondo-suave);
}
.buscador:focus-within { border-color: var(--t-sobre-fondo-suave); }

.buscador input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: 0;
  outline: none;
  color: var(--t-baldosa-texto);
  font-size: 1rem;
}
.buscador input::placeholder { color: var(--t-sobre-fondo-suave); }
/* Sin la "x" nativa del input search: usamos la nuestra */
.buscador input::-webkit-search-cancel-button { display: none; }

.buscador-limpiar {
  border: 0;
  background: none;
  color: var(--t-sobre-fondo-suave);
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sin-resultados {
  margin: 0;
  padding: 24px 0;
  text-align: center;
  color: var(--t-sobre-fondo-suave);
  font-size: 0.9rem;
}

/* Cerrar sesión: última opción del perfil, en rojo */
.opcion-salir,
.opcion-perfil.opcion-salir > .bi:first-child { color: var(--t-peligro-texto); }

</style>
