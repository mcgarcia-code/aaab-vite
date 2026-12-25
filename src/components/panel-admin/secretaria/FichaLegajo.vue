<template>
  <ModalBase :show="!!arbitro" max-width="920px" @close="emit('close')">
    <template #header>
      <div v-if="arbitro" class="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-3 text-md-start">
        <img :src="foto" class="foto" alt="" @error="fotoFalla = true">
        <div class="flex-grow-1">
          <div class="fw-bold fs-5">{{ arbitro.apellido }}, {{ arbitro.nombre }}</div>
          <div class="small text-muted fw-normal">{{ ['DNI ' + (arbitro.dni || '-'), nombreGrupo(arbitro), nombreRol(arbitro.rol)].filter(Boolean).join(' · ') }}</div>
          <div class="d-flex flex-wrap justify-content-center justify-content-md-start gap-1 mt-2">
            <span class="estado-pill" :class="estado.clase">{{ estado.texto }}</span>
            <span class="estado-pill" :class="apto.clase">Apto: {{ apto.texto }}</span>
          </div>
        </div>
        <div class="d-flex gap-2 pe-md-4">
          <a v-if="enlaceWhatsApp" :href="enlaceWhatsApp" target="_blank" rel="noopener" class="btn btn-success btn-sm rounded-pill fw-bold px-3"><i class="bi bi-whatsapp me-1" aria-hidden="true"></i>WhatsApp</a>
          <button type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3" @click="emit('editar', arbitro.id)"><i class="bi bi-pencil me-1" aria-hidden="true"></i>Editar</button>
        </div>
      </div>
    </template>

    <div v-if="arbitro" class="text-start">
      <PestanasSeccion v-model="pestana" :pestanas="pestanas" class="mb-3" />

      <!-- Datos: ya están en la lista, no esperan a la ficha -->
      <template v-if="pestana === 'datos'">
        <section v-for="s in datos" :key="s.titulo" class="bloque">
          <h6 class="fw-bold">{{ s.titulo }}</h6>
          <dl class="grilla mb-0">
            <div v-for="[etiqueta, valor] in s.campos" :key="etiqueta">
              <dt>{{ etiqueta }}</dt>
              <dd>{{ valor || '-' }}</dd>
            </div>
          </dl>
        </section>
        <section class="bloque">
          <h6 class="fw-bold">Observaciones</h6>
          <p class="mb-0 small texto-pre-line text-break">{{ arbitro.observaciones || 'Sin observaciones.' }}</p>
        </section>
      </template>

      <EstadoCargando v-else-if="cargando" texto="Cargando la ficha" />
      <EstadoError v-else-if="error || !ficha" @reintentar="cargar" />

      <section v-else-if="pestana === 'licencias'" class="bloque">
        <p v-if="!ficha.licencias.length" class="small text-muted mb-0">No pidió licencias.</p>
        <div v-for="l in ficha.licencias" :key="l.id" class="fila">
          <div>
            <div class="fw-semibold">{{ fechasLicencia(l) }}</div>
            <div class="small text-muted">{{ MOTIVOS[l.motivo] || 'Particular' }} · Solicitada el {{ fechaArg(l.fecha_solicitud, '-') }}</div>
            <div v-if="l.estado === 'rechazada' && l.motivo_rechazo" class="small motivo texto-pre-line text-break"><strong>Motivo del rechazo:</strong> {{ l.motivo_rechazo }}</div>
          </div>
          <span v-if="pideAnular(l)" class="estado-pill estado-ambar">PIDIÓ VOLVER A DIRIGIR</span>
          <span v-else class="estado-pill" :class="`estado-${l.estado}`">{{ l.estado.toUpperCase() }}</span>
        </div>
      </section>

      <template v-else-if="pestana === 'apto'">
        <div class="alert d-flex flex-wrap align-items-center gap-2 small" :class="ficha.aptos.vigente ? 'alert-success' : 'alert-warning'">
          <span class="flex-grow-1">
            <strong>{{ textoAptoActual }}</strong>
            <template v-if="recordadoHace !== null"> Se le recordó {{ textoHace(recordadoHace) }}.</template>
          </span>
          <button v-if="ficha.aptos.puedeRecordar" type="button" class="btn btn-sm btn-light border rounded-pill fw-bold px-3" :disabled="recordando" @click="recordar">
            <span v-if="recordando" class="spinner-border spinner-border-sm me-1"></span>Recordar
          </button>
        </div>
        <section class="bloque">
          <h6 class="fw-bold">Presentados</h6>
          <p v-if="!ficha.aptos.presentados.length" class="small text-muted mb-0">No subió ningún archivo.</p>
          <div v-for="p in ficha.aptos.presentados" :key="p.id" class="fila">
            <div>
              <div class="fw-semibold">Temporada {{ p.temporada }}</div>
              <div class="small text-muted text-break">Subido el {{ fechaArg(p.fecha_subida, '-') }}<template v-if="p.estado === 'rechazado' && p.motivo_rechazo"> · Motivo del rechazo: {{ p.motivo_rechazo }}</template></div>
            </div>
            <span class="estado-pill" :class="`estado-${p.estado}`">{{ p.estado.toUpperCase() }}</span>
          </div>
        </section>
      </template>

      <template v-else-if="pestana === 'solicitudes'">
        <section class="bloque">
          <h6 class="fw-bold">Cambios de datos</h6>
          <p v-if="!ficha.cambios.length" class="small text-muted mb-0">Nunca solicitó cambios.</p>
          <div v-for="c in ficha.cambios" :key="c.id" class="fila">
            <div>
              <div class="fw-semibold texto-pre-line text-break">{{ c.mensaje }}</div>
              <div class="small text-muted">{{ fechaHoraArg(c.fecha) }}<template v-if="c.tipo_solicitud"> · {{ c.tipo_solicitud }}</template></div>
              <div v-if="c.estado === 'rechazado' && c.motivo_rechazo" class="small motivo texto-pre-line text-break"><strong>Motivo del rechazo:</strong> {{ c.motivo_rechazo }}</div>
            </div>
            <span class="estado-pill" :class="`estado-${c.estado || 'enviado'}`">{{ (c.estado || 'enviado').toUpperCase() }}</span>
          </div>
        </section>
        <section v-if="ficha.solicitudes" class="bloque">
          <h6 class="fw-bold">Solicitudes institucionales</h6>
          <p v-if="!ficha.solicitudes.length" class="small text-muted mb-0">No tiene solicitudes institucionales.</p>
          <div v-for="s in ficha.solicitudes" :key="s.id" class="fila">
            <div>
              <div class="fw-semibold text-break">{{ textoInstitucional(s) }}</div>
              <div class="small text-muted">{{ fechaArg(s.fecha_desde) }} al {{ fechaArg(s.fecha_hasta) }}</div>
            </div>
            <span class="estado-pill" :class="`estado-${s.estado}`">{{ s.estado === 'creado' ? 'POR EMPEZAR' : s.estado.toUpperCase() }}</span>
          </div>
        </section>
      </template>

      <section v-else class="bloque">
        <h6 class="fw-bold">Cambios de grupo</h6>
        <p v-if="!ficha.grupos.length" class="small text-muted mb-0">No hay cambios de grupo registrados.</p>
        <div v-for="g in ficha.grupos" :key="g.id" class="fila">
          <div>
            <div class="fw-semibold">{{ [g.grupo, g.subgrupo].filter(Boolean).join(' ') || 'Grupo eliminado' }}</div>
            <div class="small text-muted">{{ g.fecha_hasta ? `${fechaArg(g.fecha_desde)} al ${fechaArg(g.fecha_hasta)}` : `Desde el ${fechaArg(g.fecha_desde)}` }}</div>
          </div>
          <span v-if="!g.fecha_hasta" class="estado-pill estado-verde">ACTUAL</span>
        </div>
      </section>
    </div>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { fechaArg, fechaHoraArg } from '@/utils/fechas'
import { FOTO_SIN_FOTO_ROJA } from '@/utils/fotoPorDefecto'
import { estadoApto, estadoLegajo, nombreGrupo, nombreRol, textoDisponibilidad } from '@/utils/legajos'
import { textoHace } from '@/utils/recordatorioConfirmacion'
import { textoSolicitud } from '@/utils/solicitudesInstitucionales'
import { linkWhatsApp } from '@/utils/whatsapp'

const props = defineProps({
  arbitro: { type: Object, default: null } // la fila de Legajos; null: cerrada
})
const emit = defineEmits(['close', 'editar'])
const toast = inject('toast')

const MOTIVOS = { lesion_enfermedad: 'Lesión o enfermedad', designacion_torneo_nacional: 'Designación en torneo nacional' }
const GENEROS = { femenino: 'Femenino', masculino: 'Masculino', x: 'X', otro: 'Otro' }

const estado = computed(() => estadoLegajo(props.arbitro))
const apto = computed(() => estadoApto(props.arbitro))
const enlaceWhatsApp = computed(() => linkWhatsApp(props.arbitro.celular))

const fotoFalla = ref(false)
const foto = computed(() => {
  const dni = String(props.arbitro?.dni || '').trim()
  return dni && !fotoFalla.value ? `https://arbitroshandball.com.ar/uploads/carnet-arbitros/${dni}.webp` : FOTO_SIN_FOTO_ROJA
})

// ============ DATOS ============
const unir = (...partes) => partes.filter(Boolean).join(' · ')
const datos = computed(() => {
  const a = props.arbitro
  return [
    { titulo: 'Contacto', campos: [
      ['Celular', a.celular],
      ['Email', a.email],
      ['Contacto de emergencia', unir(a.telefonocontacto, a.parentescocontacto)],
      ['Domicilio', unir([a.direccion, a.nombre_localidad, a.nombre_provincia].filter(Boolean).join(', '), a.zona)],
    ] },
    { titulo: 'Clasificación', campos: [
      ['Rol', nombreRol(a.rol)],
      ['Grupo', nombreGrupo(a)],
      ['Ingreso a la AAAB', fechaArg(a.fecha_ingreso)],
      ['Nacimiento', unir(fechaArg(a.fecha_nacimiento), a.fecha_nacimiento && a.edad ? `${a.edad} años` : '')],
      ['Género', GENEROS[a.genero]],
      ['Nº de legajo', a.id],
      ...(a.baja_temporal_desde ? [['Baja temporal', unir(`Desde el ${fechaArg(a.baja_temporal_desde)}`, a.baja_temporal_motivo)]] : []),
    ] },
    { titulo: 'Disponibilidad y movilidad', campos: [
      ['Sábado', textoDisponibilidad(a, 'sabado')],
      ['Domingo', textoDisponibilidad(a, 'domingo')],
      ['Movilidad', a.movilidad],
    ] },
    { titulo: 'Handball y vínculos', campos: [
      ['Juega en', String(a.juega_handball).toUpperCase() === 'SI' ? unir(a.donde_juega, a.categoria_handball) || 'Sí' : 'No juega'],
      ['Familiares o DT', a.familiares_texto || 'No tiene'],
      ['Ex-jugador', a.ex_jugador === 'SI' ? a.club_ex_jugador || 'Sí' : 'No'],
      ['Se identifica con', a.identifica_club === 'SI' ? a.clubes_identifica_texto || 'Sí' : 'Ninguno'],
    ] },
  ]
})

// ============ FICHA ============
const pestana = ref('datos')
const ficha = ref(null)
const cargando = ref(false)
const error = ref(false)

// Las partes para las que el usuario no tiene permiso llegan en null: esa pestaña no se muestra
const pestanas = computed(() => [
  { clave: 'datos', etiqueta: 'Datos' },
  ...(ficha.value?.licencias ? [{ clave: 'licencias', etiqueta: 'Licencias', cantidad: ficha.value.licencias.length }] : []),
  ...(ficha.value?.aptos ? [{ clave: 'apto', etiqueta: 'Apto médico' }] : []),
  { clave: 'solicitudes', etiqueta: 'Solicitudes', cantidad: ficha.value ? ficha.value.cambios.length + (ficha.value.solicitudes?.length || 0) : null },
  { clave: 'historial', etiqueta: 'Historial' },
])

let ultimoPedido = 0
const cargar = async () => {
  const pedido = ++ultimoPedido
  ficha.value = null
  error.value = false
  if (!props.arbitro) return
  cargando.value = true
  const res = await api.get({ entity: 'legajos', action: 'obtenerFicha', payload: { id_arbitro: props.arbitro.id } }).catch(() => null)
  if (pedido !== ultimoPedido) return
  cargando.value = false
  if (res?.ok) ficha.value = res.payload
  else error.value = true
}

watch(() => props.arbitro?.id, () => {
  pestana.value = 'datos'
  fotoFalla.value = false
  cargar()
}, { immediate: true })

const pideAnular = (l) => l.tiempo_indeterminado == 1 && l.estado === 'pendiente'
const fechasLicencia = (l) => {
  if (l.tiempo_indeterminado == 1) return 'Tiempo indeterminado'
  const [desde, hasta] = [fechaArg(l.fecha_licencia), fechaArg(l.fecha_hasta)]
  return hasta && hasta !== desde ? `${desde} al ${hasta}` : desde
}

// "No con X" es de a dos: se nombra a la otra persona
const textoInstitucional = (s) => (s.tipo === 'no_designar_arbitro' && s.id_arbitro_par == props.arbitro.id
  ? `No con ${s.apellido}, ${s.nombre}`
  : textoSolicitud(s))

// ============ APTO MÉDICO ============
const recordando = ref(false)
const recordadoHace = computed(() => ficha.value?.aptos?.recordadoHace ?? null)
const textoAptoActual = computed(() => {
  const { temporada, vigente, presentados } = ficha.value.aptos
  if (vigente) return `Tiene el apto ${temporada} aprobado.`
  if (presentados.some(p => p.temporada == temporada && p.estado === 'pendiente')) return `El apto ${temporada} está en revisión.`
  return `No tiene el apto ${temporada}.`
})

const recordar = async () => {
  const id = props.arbitro.id
  recordando.value = true
  const res = await api.post({ entity: 'aptos_medicos', action: 'recordarAptoMedico', payload: { tipo: 'arbitro', ids: [id] } }).catch(() => null)
  recordando.value = false
  if (!res?.ok) {
    toast({ titulo: 'No se pudo enviar', mensaje: res?.message || 'Intentá de nuevo.', tipo: 'danger' })
    return
  }
  const enviado = res.payload.avisados > 0
  toast(enviado
    ? { titulo: 'Recordatorio enviado', mensaje: 'Le llega a la campanita del panel.', tipo: 'success' }
    : { titulo: 'No se envió', mensaje: 'Ya lo presentó o se le recordó hace menos de un día.', tipo: 'warning' })
  if (props.arbitro?.id === id && ficha.value?.aptos) Object.assign(ficha.value.aptos, { puedeRecordar: false, ...(enviado ? { recordadoHace: 0 } : {}) })
}
</script>

<style scoped>
.foto { width: 72px; height: 72px; flex: none; border: 2px solid #dc2626; border-radius: 50%; object-fit: cover; }
.bloque { padding: 1rem; border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; }
.bloque + .bloque { margin-top: 0.75rem; }
.grilla { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0.75rem 1.25rem; }
.grilla dt { color: var(--o-texto-suave, #64748b); font-size: 0.75rem; font-weight: 400; }
.grilla dd { margin: 0; font-size: 0.9rem; font-weight: 600; overflow-wrap: anywhere; }
.fila { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; padding: 0.65rem 0; border-bottom: 1px solid var(--o-borde, #e2e8f0); }
.fila > div { flex: 1 1 200px; min-width: 0; }
.motivo { color: var(--o-rojo-texto, #c0304a); }
.fila:last-child { padding-bottom: 0; border-bottom: 0; }
</style>
