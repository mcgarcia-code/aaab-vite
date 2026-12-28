<template>
  <ModalBase
    :show="show"
    titulo="Editar partido"
    icono="edit"
    colorIcono="bg-danger text-white"
    maxWidth="520px"
    @close="emit('close')"
  >
    <p class="text-muted small mb-3" v-if="partido">
      {{ partido.local || '?' }} vs {{ partido.visitante || '?' }}
    </p>

    <div class="row g-3">
      <div class="col-12">
        <label for="editar-cancha" class="form-label small fw-bold mb-1">Cancha (campo de juego)</label>
        <SelectBuscador
          id="editar-cancha"
          v-model="form.idCampoJuego"
          :opciones="opcionesCanchas"
          placeholder="Elegí la cancha"
          placeholder-busqueda="Buscar por cancha o club..."
          texto-vacio="No hay canchas cargadas"
          :invalido="intentoGuardar && !form.idCampoJuego"
        />
      </div>

      <div class="col-6">
        <label for="editar-fecha" class="form-label small fw-bold mb-1">Fecha</label>
        <input
          id="editar-fecha"
          v-model="form.fecha"
          type="date"
          class="form-control shadow-none border-secondary-subtle"
          :class="{ 'is-invalid': intentoGuardar && !form.fecha }"
        >
      </div>

      <div class="col-6">
        <label for="editar-horario" class="form-label small fw-bold mb-1">Horario</label>
        <input
          id="editar-horario"
          v-model="form.horario"
          type="time"
          class="form-control shadow-none border-secondary-subtle"
          :class="{ 'is-invalid': intentoGuardar && !form.horario }"
        >
      </div>

      <div class="col-12">
        <label for="editar-categoria" class="form-label small fw-bold mb-1">Categoría</label>
        <SelectBuscador
          id="editar-categoria"
          v-model="form.idCategoria"
          :opciones="opcionesCategorias"
          :cargando="cargandoCategorias"
          placeholder="Elegí la categoría"
          placeholder-busqueda="Buscar categoría..."
          texto-vacio="No hay categorías cargadas"
          :invalido="intentoGuardar && !form.idCategoria"
        />
      </div>

      <div class="col-12 col-md-6">
        <label for="editar-local" class="form-label small fw-bold mb-1">Local</label>
        <SelectBuscador
          id="editar-local"
          v-model="form.local"
          :opciones="opcionesEquipos"
          :deshabilitado="!form.idCategoria"
          :placeholder="form.idCategoria ? 'Elegí el equipo' : 'Primero elegí la categoría'"
          placeholder-busqueda="Buscar equipo..."
          texto-vacio="La categoría no tiene equipos"
          :invalido="intentoGuardar && (!form.local || mismoEquipo)"
        />
      </div>

      <div class="col-12 col-md-6">
        <label for="editar-visitante" class="form-label small fw-bold mb-1">Visitante</label>
        <SelectBuscador
          id="editar-visitante"
          v-model="form.visitante"
          :opciones="opcionesEquipos"
          :deshabilitado="!form.idCategoria"
          :placeholder="form.idCategoria ? 'Elegí el equipo' : 'Primero elegí la categoría'"
          placeholder-busqueda="Buscar equipo..."
          texto-vacio="La categoría no tiene equipos"
          :invalido="intentoGuardar && (!form.visitante || mismoEquipo)"
        />
      </div>

      <div class="col-12">
        <label for="editar-estado" class="form-label small fw-bold mb-1">Estado</label>
        <select
          id="editar-estado"
          v-model="form.estado"
          class="form-select shadow-none border-secondary-subtle"
          :disabled="estadoOriginal === 'a_designar'"
        >
          <option v-if="estadoOriginal === 'a_designar'" value="a_designar">Sin designar</option>
          <option value="designado">Designado (sin publicar)</option>
          <option value="publicado" :disabled="!tieneArbitrosDelPadron">Publicado</option>
        </select>
        <div class="form-text">
          <template v-if="estadoOriginal === 'a_designar'">Asigná árbitros para poder publicarlo.</template>
          <template v-else-if="!tieneArbitrosDelPadron">Para publicarlo tiene que tener al menos un árbitro del padrón.</template>
          <template v-else-if="vaAPublicar">Al guardar se publica solo este partido y se avisa a los árbitros que cambiaron.</template>
          <template v-else-if="vaADespublicar">Al guardar el partido deja de estar publicado.</template>
          <template v-else-if="estadoOriginal === 'publicado'">Ya está publicado: si cambiás fecha, horario, cancha, equipos o categoría, al guardar se avisa a todos sus designados.</template>
        </div>
      </div>
    </div>

    <div v-if="intentoGuardar && errorValidacion" class="alert alert-danger small py-2 mt-3 mb-0">
      <i class="bi bi-exclamation-circle me-1"></i>{{ errorValidacion }}
    </div>

    <template #footer>
      <button
        type="button"
        @click="emit('close')"
        class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-md-0"
        :disabled="guardando"
      >
        Cancelar
      </button>
      <button
        type="button"
        @click="confirmar"
        class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100"
        :disabled="guardando || cargandoCategorias"
      >
        <span v-if="guardando" class="spinner-border spinner-border-sm me-2"></span>
        {{ guardando ? 'Guardando...' : 'Guardar' }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import SelectBuscador from '@/components/comunes/SelectBuscador.vue'
import { normalizarTexto } from '@/utils/texto'
import { estadoDesignacion } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'

// Editar cancha, fecha, horario, categoría, equipos y estado de un partido.
// Elegir "Publicado" publica solo este partido.
// Disponible para admin, secretaría y designaciones.
// categorias: [{ id, nombre, equipos: ['Club', 'Club B', ...] }]
const props = defineProps({
  show: { type: Boolean, default: false },
  partido: { type: Object, default: null },
  camposJuego: { type: Array, default: () => [] },
  categorias: { type: Array, default: () => [] },
  cargandoCategorias: { type: Boolean, default: false },
  guardando: { type: Boolean, default: false }
})

const emit = defineEmits(['close', 'confirmar'])

const form = reactive({ idCampoJuego: '', fecha: '', horario: '', idCategoria: '', local: '', visitante: '', estado: '' })
const intentoGuardar = ref(false)

const estadoOriginal = computed(() => (props.partido ? estadoDesignacion(props.partido) : ''))

// El backend solo publica partidos con al menos un árbitro del padrón (id_arb1 / id_arb2)
const tieneArbitrosDelPadron = computed(() => !!(props.partido?.id_arb1 || props.partido?.id_arb2))

const vaAPublicar = computed(() => form.estado === 'publicado' && estadoOriginal.value !== 'publicado')
const vaADespublicar = computed(() => form.estado === 'designado' && estadoOriginal.value === 'publicado')

// Valor de la opción "cancha actual": el partido ya tiene cancha pero no está en el listado
const CANCHA_ACTUAL = 'actual'

const nombreCompletoCancha = (cj) => (cj.club_nombre ? `${cj.cj_nombre} (${cj.club_nombre})` : cj.cj_nombre)

// La cancha que ya tiene el partido: por id y, si el Excel no lo resolvió, por el nombre
const canchaDelPartido = () => {
  const p = props.partido
  if (!p) return null
  const porId = p.id_campo_juego && props.camposJuego.find(cj => String(cj.cj_id) === String(p.id_campo_juego))
  if (porId) return porId
  const nombre = normalizarTexto(p.cancha)
  if (!nombre) return null
  return props.camposJuego.find(cj => normalizarTexto(nombreCompletoCancha(cj)) === nombre)
    || props.camposJuego.find(cj => normalizarTexto(cj.cj_nombre) === nombre)
    || null
}

const idCanchaOriginal = () => {
  if (!props.partido?.cancha && !props.partido?.id_campo_juego) return ''
  return canchaDelPartido()?.cj_id || CANCHA_ACTUAL
}

const opcionesCanchas = computed(() => {
  const opciones = props.camposJuego.map(cj => ({
    valor: cj.cj_id,
    etiqueta: cj.cj_nombre,
    detalle: cj.club_nombre
  }))
  if (props.partido?.cancha && !canchaDelPartido()) {
    opciones.unshift({ valor: CANCHA_ACTUAL, etiqueta: props.partido.cancha, detalle: 'Cancha actual del partido' })
  }
  return opciones
})

const opcionesCategorias = computed(() => props.categorias.map(c => ({ valor: c.id, etiqueta: c.nombre })))

const categoriaElegida = computed(() => props.categorias.find(c => String(c.id) === String(form.idCategoria)) || null)

// Equipos de la categoría elegida, más los que ya tiene el partido aunque no figuren en ella
// (el Excel puede traerlos escritos distinto).
const opcionesEquipos = computed(() => {
  if (!categoriaElegida.value) return []
  const nombres = [...categoriaElegida.value.equipos]
  for (const equipo of [props.partido?.visitante, props.partido?.local]) {
    if (equipo && !nombres.includes(equipo)) nombres.unshift(equipo)
  }
  return nombres.map(nombre => ({ valor: nombre, etiqueta: nombre }))
})

const mismoEquipo = computed(() =>
  !!form.local && !!form.visitante && normalizarTexto(form.local) === normalizarTexto(form.visitante)
)

const errorValidacion = computed(() => {
  if (!form.idCampoJuego) return 'Elegí la cancha.'
  if (!form.fecha || !form.horario) return 'Completá la fecha y el horario.'
  if (!form.idCategoria) return 'Elegí la categoría.'
  if (!form.local || !form.visitante) return 'Elegí el equipo local y el visitante.'
  if (mismoEquipo.value) return 'El local y el visitante no pueden ser el mismo equipo.'
  return ''
})

// id_categoria puede venir en 0 desde el Excel: se busca por el nombre de la categoría
const idCategoriaOriginal = () => {
  const p = props.partido
  if (!p) return ''
  if (Number(p.id_categoria) > 0) return p.id_categoria
  const nombre = normalizarTexto(p.categoria_division)
  return props.categorias.find(c => normalizarTexto(c.nombre) === nombre)?.id || ''
}

const cargarFormulario = () => {
  const p = props.partido
  if (!p) return
  form.idCampoJuego = idCanchaOriginal()
  form.fecha = p.fecha || ''
  form.horario = p.horario || ''
  form.idCategoria = idCategoriaOriginal()
  form.local = p.local || ''
  form.visitante = p.visitante || ''
  form.estado = estadoDesignacion(p)
  intentoGuardar.value = false
}

watch(() => props.show, (visible) => { if (visible) cargarFormulario() })

// Si las canchas terminan de cargar con el modal abierto, se vuelve a buscar la del partido
watch(() => props.camposJuego, () => {
  if (props.show && (!form.idCampoJuego || form.idCampoJuego === CANCHA_ACTUAL)) form.idCampoJuego = idCanchaOriginal()
})

// Las categorías se cargan al abrir el modal la primera vez
watch(() => props.categorias, () => {
  if (props.show && !form.idCategoria) form.idCategoria = idCategoriaOriginal()
})

// Al cambiar de categoría quedan los equipos del partido. Si se había elegido otro que no juega en la nueva, vuelve el original
watch(() => form.idCategoria, () => {
  if (!categoriaElegida.value) return
  const validos = opcionesEquipos.value.map(o => o.valor)
  if (form.local && !validos.includes(form.local)) form.local = props.partido?.local || ''
  if (form.visitante && !validos.includes(form.visitante)) form.visitante = props.partido?.visitante || ''
})

const confirmar = () => {
  intentoGuardar.value = true
  if (errorValidacion.value) return
  emit('confirmar', {
    idCampoJuego: form.idCampoJuego === CANCHA_ACTUAL ? '' : form.idCampoJuego,
    fecha: form.fecha,
    horario: form.horario,
    idCategoria: form.idCategoria,
    estado: form.estado === estadoOriginal.value ? '' : form.estado,
    local: form.local,
    visitante: form.visitante
  })
}
</script>
