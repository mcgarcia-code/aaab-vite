<template>
  <div class="inicio-grid py-3 animate__animated animate__fadeIn">

    <!-- ============ PROXIMA DESIGNACION ============ -->
    <section class="area-hero">
      <!-- Pendientes: informes para revisar (coordinadores) y respuestas de la coordinación (observadores) -->
      <RouterLink v-for="p in pendientes" :key="p.to" :to="p.to" class="aviso-pendiente mb-3" role="status">
        <i :class="['bi', p.icono]" aria-hidden="true"></i>
        <span class="min-w-0">
          <span class="d-block fw-bold">Pendiente</span>
          <span class="d-block">{{ p.texto }}</span>
        </span>
        <i class="bi bi-chevron-right ms-auto" aria-hidden="true"></i>
      </RouterLink>

      <!-- Partidos suspendidos: aviso arriba de la próxima designación -->
      <RouterLink v-for="s in partidosSuspendidos" :key="'susp-' + s.id" to="/panel-arbitro/designaciones" class="aviso-suspendido mb-3" role="status">
        <i class="bi bi-slash-circle" aria-hidden="true"></i>
        <span class="min-w-0">
          <span class="d-block fw-bold">Partido suspendido</span>
          <span class="d-block text-truncate">{{ s.partido }}</span>
          <span class="d-block small">{{ s.fechaTexto }}<template v-if="s.horario"> · {{ s.horario }}</template></span>
        </span>
        <i class="bi bi-chevron-right ms-auto" aria-hidden="true"></i>
      </RouterLink>

      <div v-if="cargandoDesignacion" class="tarjeta-hero placeholder-glow" aria-hidden="true">
        <span class="placeholder col-5 rounded mb-3"></span>
        <div class="d-flex gap-3 align-items-center mb-3">
          <span class="placeholder rounded-3" style="width: 64px; height: 76px;"></span>
          <div class="flex-grow-1">
            <span class="placeholder col-10 rounded mb-2"></span>
            <span class="placeholder col-6 rounded"></span>
          </div>
        </div>
        <span class="placeholder col-12 rounded-3" style="height: 46px;"></span>
      </div>

      <div v-else-if="proximaDesignacion" class="tarjeta-hero">
        <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
          <span class="hero-label">Próxima designación</span>
          <span v-if="textoRelativoDesignacion" class="hero-pill">{{ textoRelativoDesignacion }}</span>
        </div>

        <div class="d-flex gap-3 align-items-center mb-3">
          <div class="bloque-fecha">
            <template v-if="bloqueFechaDesignacion">
              <span class="bloque-dia">{{ bloqueFechaDesignacion.diaSemana }}</span>
              <span class="bloque-numero">{{ bloqueFechaDesignacion.numero }}</span>
              <span class="bloque-mes">{{ bloqueFechaDesignacion.mes }}</span>
            </template>
            <i v-else class="bi bi-calendar4-week fs-3"></i>
          </div>

          <div class="d-flex flex-column gap-1 min-w-0">
            <span class="hero-partido">{{ partidoProximaDesignacion }}</span>
            <span v-if="proximaDesignacion.horario" class="hero-dato">
              <i class="bi bi-clock"></i>{{ String(proximaDesignacion.horario).slice(0, 5) }} hs
            </span>
            <span v-if="proximaDesignacion.cancha" class="hero-dato flex-wrap">
              <i class="bi bi-geo-alt"></i><span class="text-break">{{ proximaDesignacion.cancha }}</span>
              <a v-if="linkMapaCancha(proximaDesignacion)"
                 :href="linkMapaCancha(proximaDesignacion)"
                 target="_blank"
                 rel="noopener noreferrer"
                 class="link-mapa">Ver mapa</a>
            </span>
            <span class="d-flex flex-wrap gap-1">
              <span v-if="proximaDesignacion.funcion" class="hero-funcion">
                <i class="bi bi-person-fill me-1"></i>{{ textoFuncion(proximaDesignacion.funcion) }}
              </span>
              <span v-if="proximaDesignacion.categoria_division" class="hero-categoria">{{ proximaDesignacion.categoria_division }}</span>
            </span>
          </div>
        </div>

        <RouterLink to="/panel-arbitro/designaciones" class="btn btn-danger w-100 rounded-3 fw-bold py-2 d-flex align-items-center justify-content-center gap-2">
          Ver detalle <i class="bi bi-chevron-right"></i>
        </RouterLink>

        <!-- Celular: solo el aviso de cuántas hay -->
        <RouterLink v-if="cantidadOtrasEstaSemana > 0" to="/panel-arbitro/designaciones" class="otras-designaciones d-lg-none">
          +{{ cantidadOtrasEstaSemana }} {{ cantidadOtrasEstaSemana === 1 ? 'designación más' : 'designaciones más' }} en los próximos 7 días
        </RouterLink>

        <!-- Escritorio: las siguientes designaciones, listadas -->
        <div v-if="siguientesDesignaciones.length" class="siguientes d-none d-lg-block">
          <RouterLink v-for="p in siguientesDesignaciones" :key="p.id" to="/panel-arbitro/designaciones" class="siguiente">
            <span class="siguiente-fecha">{{ p.fechaTexto }}</span>
            <span class="siguiente-partido text-truncate">{{ p.partido }}</span>
            <span class="siguiente-dato">{{ p.detalle }}</span>
            <i class="bi bi-chevron-right"></i>
          </RouterLink>
        </div>
      </div>

      <div v-else-if="errorDesignacion" class="tarjeta-hero">
        <EstadoError titulo="No se pudieron cargar tus designaciones" @reintentar="cargarProximaDesignacion" />
      </div>

      <div v-else class="tarjeta-hero d-flex align-items-center gap-3">
        <div class="bloque-fecha bloque-fecha-vacio">
          <i class="bi bi-calendar-x fs-3"></i>
        </div>
        <div class="flex-grow-1">
          <span class="hero-label d-block mb-1">Próxima designación</span>
          <span class="hero-dato d-block">No tenés designaciones próximas.</span>
          <RouterLink to="/panel-arbitro/designaciones" class="link-hero">Ver designaciones</RouterLink>
        </div>
      </div>
    </section>

    <!-- ============ ACCESOS RAPIDOS ============ -->
    <section class="area-rapidos">
      <AccesosRapidos :disponibles="accesosDisponibles" :predeterminados="accesosPredeterminados" :clave-almacenamiento="claveAccesos" />
    </section>

    <!-- ============ AVISOS Y EVENTOS ============ -->
    <aside ref="seccionAvisos" class="area-avisos">
      <div class="tarjeta-avisos">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h2 class="titulo-avisos m-0">Avisos y eventos</h2>
          <div v-if="cargando" class="spinner-border spinner-border-sm text-secondary" role="status">
            <span class="visually-hidden">Cargando avisos</span>
          </div>
        </div>

        <EstadoError v-if="errorAvisos" titulo="No se pudieron cargar los avisos" @reintentar="cargarAvisos" />
        <template v-else>
        <PestanasAvisos v-model="tabActiva" :pestanas="tabs" />

        <!-- Celular: sin scroll propio (el dedo siempre desliza la página); se ven los primeros
             LIMITE_AVISOS y el resto con "Ver todos". Escritorio: scroll por dentro, como siempre -->
        <div class="avisos-scroll">

          <!-- REUNIONES -->
          <div v-show="tabActiva === 'reuniones'">
            <div v-if="proximasFechas.length > 0" :class="{ 'lista-recortada': !expandidos.includes('reuniones') }">
              <div class="evento" v-for="ev in proximasFechas" :key="ev.id">
                <div class="cal-box">
                  <span class="day">{{ ev.fecha_evento.split('-')[2] }}</span>
                  <span class="month">{{ obtenerMesCorta(ev.fecha_evento) }}</span>
                </div>
                <div class="event-info">
                  <strong :class="{ 'text-danger': ev.categoria === 'urgente' }">{{ ev.titulo }}</strong>
                  <p class="mb-0"><template v-if="ev.hora_evento">{{ String(ev.hora_evento).slice(0, 5) }} hs · </template>{{ ev.descripcion || 'Lugar a confirmar' }}</p>
                  <span v-if="ev.grupos_coordinados" class="badge-coordina mt-1">
                    <i class="bi bi-person-badge me-1"></i>Coordinás · Grupo {{ ev.grupos_coordinados }}
                  </span>
                </div>
              </div>
            </div>
            <p v-else class="empty-msg">No hay eventos próximos.</p>
            <BotonVerTodos :cantidad="proximasFechas.length" :expandido="expandidos.includes('reuniones')" @alternar="alternarExpandido('reuniones')" />
          </div>

          <!-- CUMPLEAÑOS -->
          <div v-show="tabActiva === 'cumpleanos'">
            <div v-if="avisos.cumpleanos && avisos.cumpleanos.length > 0" :class="{ 'lista-recortada': !expandidos.includes('cumpleanos') }">
              <div v-for="cumple in avisos.cumpleanos" :key="cumple.nombre + cumple.apellido" class="evento">
                <div :class="['cal-box', esHoy(cumple.fecha_nacimiento) ? 'today-bg' : '']">
                  <span class="day">{{ cumple.fecha_nacimiento.split('/')[0] }}</span>
                  <span class="month">{{ esHoy(cumple.fecha_nacimiento) ? 'HOY' : obtenerMesNombre(cumple.fecha_nacimiento.split('/')[1]) }}</span>
                </div>
                <div class="event-info">
                  <strong>{{ cumple.nombre }} {{ cumple.apellido }}</strong>
                  <p class="mb-0">{{ esHoy(cumple.fecha_nacimiento) ? '¡Cumple años hoy!' : textoRelativoCumple(cumple.fecha_nacimiento) }}</p>
                </div>
              </div>
            </div>
            <p v-else class="empty-msg">Sin cumpleaños cercanos.</p>
            <BotonVerTodos :cantidad="(avisos.cumpleanos || []).length" :expandido="expandidos.includes('cumpleanos')" @alternar="alternarExpandido('cumpleanos')" />
          </div>

          <!-- RECORDATORIOS -->
          <div v-show="tabActiva === 'recordatorios'">
            <div v-if="avisos.recordatorio && avisos.recordatorio.length > 0" :class="{ 'lista-recortada': !expandidos.includes('recordatorios') }">
              <div v-for="rec in avisos.recordatorio" :key="rec.id" class="reminder-pill">
                <i class="bi bi-info-circle-fill me-2"></i>
                <span class="texto-recordatorio">{{ textoPlano(rec.descripcion) }}</span>
              </div>
            </div>
            <p v-else class="empty-msg">No hay recordatorios.</p>
            <BotonVerTodos :cantidad="(avisos.recordatorio || []).length" :expandido="expandidos.includes('recordatorios')" @alternar="alternarExpandido('recordatorios')" />
          </div>

        </div>
        </template>
      </div>
    </aside>


  </div>
</template>

<script setup>
import { ref, onMounted, computed, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fechaATimestamp } from '@/utils/fechas'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import { cargarMisMinis } from '@/utils/designacionesMini'
import { textoPlano } from '@/utils/texto'
import { auth } from '@/api/auth'
import AccesosRapidos from '@/components/comunes/AccesosRapidos.vue'
import BotonVerTodos from '@/components/comunes/BotonVerTodos.vue'
import PestanasAvisos from '@/components/comunes/PestanasAvisos.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import { useModulosArbitro } from '@/composables/useModulosArbitro'

useHead({ title: 'Panel de Inicio | AAAB' })

// Accesos rápidos (los módulos están en la pestaña Menú y en el menú lateral)
const { gruposModulos, accesosRapidos } = useModulosArbitro()

// Accesos rápidos personalizables: todos los módulos internos + datos y credencial
const accesosDisponibles = computed(() => [
  ...gruposModulos.value.flatMap(g => g.items).filter(item => item.to),
  { to: '/panel-arbitro/datos', title: 'Datos personales', icon: 'bi bi-person-lines-fill' },
  { to: '/panel-arbitro/credencial', title: 'Credencial digital', icon: 'bi bi-person-badge' }
])
const accesosPredeterminados = accesosRapidos.map(a => a.to)
const claveAccesos = `panelArbitro.accesos.${auth.getUser()?.id ?? 'anonimo'}`

// ====================================================
// AVISOS Y TABS
// ====================================================
const avisos = ref({ reunion: [], urgente: [], cumpleanos: [], recordatorio: [], recuperatorio: [], asamblea: [] })
const cargando = ref(true)

const tabActiva = ref('reuniones')

// Pestañas desplegadas con "Ver todos" (solo celular)
const expandidos = ref([])
const alternarExpandido = (clave) => {
  expandidos.value = expandidos.value.includes(clave)
    ? expandidos.value.filter(c => c !== clave)
    : [...expandidos.value, clave]
}

const proximasFechas = computed(() => {
  const combinados = [...(avisos.value.reunion || []), ...(avisos.value.urgente || []), ...(avisos.value.recuperatorio || []), ...(avisos.value.asamblea || [])]
  return combinados.sort((a, b) => new Date(a.fecha_evento) - new Date(b.fecha_evento))
})

const tabs = computed(() => [
  { clave: 'reuniones', etiqueta: 'Reuniones', cantidad: proximasFechas.value.length },
  { clave: 'cumpleanos', etiqueta: 'Cumples', cantidad: (avisos.value.cumpleanos || []).length },
  { clave: 'recordatorios', etiqueta: 'Recordatorios', cantidad: (avisos.value.recordatorio || []).length }
])

const errorAvisos = ref(false)
const cargarAvisos = async () => {
  cargando.value = true
  errorAvisos.value = false
  try {
    const res = await api.get({ entity: 'eventos', action: 'obtenerDashboardAvisos' })
    if (res.ok || res.success) {
      avisos.value = res.payload
      tabActiva.value = elegirTabInicial()
    } else errorAvisos.value = true
  } catch (e) {
    console.error(e)
    errorAvisos.value = true
  } finally { cargando.value = false }
}

// Si alguien cumple hoy se abre Cumples; si no, la primera pestaña con contenido
const elegirTabInicial = () => {
  const cumples = avisos.value.cumpleanos || []
  if (cumples.some(c => esHoy(c.fecha_nacimiento))) return 'cumpleanos'
  const conContenido = tabs.value.find(t => t.cantidad > 0)
  return conContenido ? conContenido.clave : 'reuniones'
}

// ====================================================
// PROXIMA DESIGNACION
// ====================================================
const designacionesFuturas = ref([])
const esSuspendido = (p) => p.suspendido === true || Number(p.suspendido) === 1
// Los partidos suspendidos se avisan aparte; la próxima designación es la próxima que se juega
const designacionesActivas = computed(() => designacionesFuturas.value.filter(p => !esSuspendido(p)))
const proximaDesignacion = computed(() => designacionesActivas.value[0] || null)

const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const partidosSuspendidos = computed(() => designacionesFuturas.value.filter(esSuspendido).map(p => {
  const t = fechaATimestamp(fechaLimpiaDesignacion(p.fecha))
  const d = t ? new Date(t) : null
  const local = p.local || ''
  const visitante = p.visitante || ''
  return {
    id: p.id,
    partido: (local && visitante) ? `${local} vs ${visitante}` : (local || visitante || 'Partido'),
    fechaTexto: d ? `${DIAS_CORTOS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}` : 'Fecha a confirmar',
    horario: p.horario ? `${String(p.horario).slice(0, 5)} hs` : ''
  }
}))
const cargandoDesignacion = ref(true)

const esRechazada = (p) => p.rechazada === true || Number(p.rechazada) === 1

const FUNCIONES = { arbitro: 'Árbitro', delegado: 'Delegado técnico' }

const textoFuncion = (funcion) => {
  if (!funcion) return ''
  const clave = String(funcion).toLowerCase()
  return FUNCIONES[clave] || clave.charAt(0).toUpperCase() + clave.slice(1)
}

// Mismo armado que en Mis Designaciones
const linkMapaCancha = (p) => {
  const direccion = [p.cj_domicilio, p.cj_localidad].filter(Boolean).join(', ').trim()
  return direccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}` : null
}

const fechaLimpiaDesignacion = (fecha) => {
  const f = String(fecha || '').trim().slice(0, 10)
  return (!f || f.startsWith('0000')) ? '' : f
}

// "La vio" (lo ve el designador): solo las que este Inicio muestra. La próxima siempre; las dos siguientes,
// solo en pantallas grandes (en el celular están ocultas)
const marcarVistasEnPantalla = () => {
  const proxima = designacionesActivas.value[0]
  if (!proxima) return
  const enCompu = window.matchMedia?.('(min-width: 992px)').matches
  const ids = [proxima, ...(enCompu ? designacionesActivas.value.slice(1, 3) : [])].filter(p => p.funcion !== 'mini').map(p => p.id)
  if (ids.length) api.post({ entity: 'designaciones', action: 'marcarDesignacionesVistas', payload: { ids } })
}

const errorDesignacion = ref(false)
const cargarProximaDesignacion = async () => {
  cargandoDesignacion.value = true
  errorDesignacion.value = false
  try {
    const [res, minis] = await Promise.all([api.get({ entity: 'designaciones', action: 'obtenerDesignacionesArbitro' }), cargarMisMinis()])
    if ((res.ok || res.success) && res.payload) {
      const hoy = new Date()
      hoy.setHours(0, 0, 0, 0)
      designacionesFuturas.value = [...res.payload, ...minis]
        .filter(p => {
          if (esRechazada(p)) return false
          const t = fechaATimestamp(fechaLimpiaDesignacion(p.fecha))
          return !t || t >= hoy.getTime()
        })
        .sort((a, b) => {
          const diff = fechaATimestamp(fechaLimpiaDesignacion(a.fecha)) - fechaATimestamp(fechaLimpiaDesignacion(b.fecha))
          if (diff !== 0) return diff
          return String(a.horario || '').localeCompare(String(b.horario || ''))
        })
      marcarVistasEnPantalla()
    } else errorDesignacion.value = true
  } catch (e) {
    console.error(e)
    errorDesignacion.value = true
  } finally {
    cargandoDesignacion.value = false
  }
}

const partidoProximaDesignacion = computed(() => {
  const p = proximaDesignacion.value
  if (!p) return ''
  const local = p.local || ''
  const visitante = p.visitante || ''
  return (local && visitante) ? `${local} vs ${visitante}` : (local || visitante || 'Partido a confirmar')
})

const tiempoProximaDesignacion = computed(() => {
  const p = proximaDesignacion.value
  if (!p) return 0
  return fechaATimestamp(fechaLimpiaDesignacion(p.fecha))
})

const bloqueFechaDesignacion = computed(() => {
  const t = tiempoProximaDesignacion.value
  if (!t) return null
  const d = new Date(t)
  const dias = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
  const meses = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
  return {
    diaSemana: dias[d.getDay()],
    numero: String(d.getDate()).padStart(2, '0'),
    mes: meses[d.getMonth()]
  }
})

const textoRelativoDesignacion = computed(() => {
  const t = tiempoProximaDesignacion.value
  if (!t) return ''
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const dias = Math.round((t - hoy.getTime()) / 86400000)
  if (dias <= 0) return 'Hoy'
  if (dias === 1) return 'Mañana'
  return `En ${dias} días`
})

// Otras designaciones (además de la próxima) en los próximos 7 días
const cantidadOtrasEstaSemana = computed(() => {
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const limite = hoy.getTime() + 7 * 86400000
  return designacionesActivas.value.slice(1).filter(p => {
    const t = fechaATimestamp(fechaLimpiaDesignacion(p.fecha))
    return t && t < limite
  }).length
})

// Escritorio: las 2 designaciones que siguen a la próxima
const siguientesDesignaciones = computed(() => {
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
  return designacionesActivas.value.slice(1, 3).map(p => {
    const t = fechaATimestamp(fechaLimpiaDesignacion(p.fecha))
    const d = t ? new Date(t) : null
    const local = p.local || ''
    const visitante = p.visitante || ''
    return {
      id: p.id,
      fechaTexto: d ? `${dias[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}` : 'A confirmar',
      partido: (local && visitante) ? `${local} vs ${visitante}` : (local || visitante || 'Partido a confirmar'),
      detalle: [p.horario ? String(p.horario).slice(0, 5) : '', textoFuncion(p.funcion)].filter(Boolean).join(' · ')
    }
  })
})

// ====================================================
// HELPERS DE FECHA
// ====================================================

// "dd/mm" del cumpleaños → texto relativo para los que no son hoy
const textoRelativoCumple = (diaMes) => {
  const [dia, mes] = String(diaMes || '').split('/').map(Number)
  if (!dia || !mes) return ''
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const fecha = new Date(hoy.getFullYear(), mes - 1, dia)
  let dias = Math.round((fecha - hoy) / 86400000)
  // Si ya pasó hace más de una semana, el próximo es el año que viene
  if (dias < -7) dias = Math.round((new Date(hoy.getFullYear() + 1, mes - 1, dia) - hoy) / 86400000)
  if (dias === 1) return 'Mañana'
  if (dias === -1) return 'Fue ayer'
  if (dias < 0) return `Fue hace ${-dias} días`
  return `En ${dias} días`
}
const obtenerMesNombre = (n) => {
  const meses = ['', 'ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
  return meses[parseInt(n, 10)]
}

const obtenerMesCorta = (f) => {
  const date = new Date(f + 'T00:00:00')
  return date.toLocaleString('es-AR', { month: 'short' }).replace('.', '').toUpperCase()
}

const esHoy = (diaMes) => {
  const hoy = new Date().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
  return diaMes === hoy
}

// ====================================================
// PENDIENTES
// - Coordinadores (rol 4): informes de sus grupos sin revisar
// - Observadores y coordinadores (rol 2 y 4): observaciones donde la coordinación general respondió y no lo vieron
// ====================================================
const ROL_OBSERVADOR = 2
const ROL_COORDINADOR = 4
const informesParaRevisar = ref(0)
const respuestasObservaciones = ref(0)
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`
const pendientes = computed(() => [
  informesParaRevisar.value > 0 && {
    to: '/panel-arbitro/coordinadores/informes-coordinadores',
    icono: 'bi-file-earmark-text',
    texto: plural(informesParaRevisar.value, 'informe para revisar', 'informes para revisar')
  },
  respuestasObservaciones.value > 0 && {
    to: '/panel-arbitro/observaciones/mis-observaciones',
    icono: 'bi-chat-dots',
    texto: plural(respuestasObservaciones.value, 'observación con respuesta de la coordinación', 'observaciones con respuesta de la coordinación')
  }
].filter(Boolean))

const contar = async (entity, action, destino, campo) => {
  try {
    const res = await api.get({ entity, action })
    if (res?.ok) destino.value = Number(res.payload?.[campo]) || 0
  } catch (err) {
    console.error(`Error al contar pendientes (${entity}.${action}):`, err)
  }
}
const cargarPendientes = () => {
  const rol = Number(auth.getUser()?.rol)
  if (rol === ROL_COORDINADOR) contar('informes', 'contarInformesCoordinador', informesParaRevisar, 'paraRevisar')
  if ([ROL_OBSERVADOR, ROL_COORDINADOR].includes(rol)) contar('observaciones', 'contarPendientesObservador', respuestasObservaciones, 'respuestas')
}

// El recordatorio de una reunión abre el Inicio en "Avisos y eventos", con la pestaña Reuniones
const route = useRoute()
const seccionAvisos = ref(null)
const irAAvisos = async () => {
  if (route.query.ver !== 'avisos') return
  tabActiva.value = 'reuniones'
  await nextTick()
  seccionAvisos.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}
watch(() => route.query.ver, irAAvisos)

onMounted(() => {
  Promise.all([cargarAvisos(), cargarProximaDesignacion()]).then(irAAvisos)
  cargarPendientes()
})
</script>

<style scoped src="@/assets/css/inicio.css"></style>
<style scoped>
/* ============ LAYOUT (mobile first) ============ */
/* Celular: designación → accesos → avisos (los módulos están en la pestaña Menú) */
.inicio-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas:
    "hero"
    "rapidos"
    "avisos";
  gap: 24px;
}

/* Escritorio (con menú lateral): designación y avisos lado a lado,
   los accesos rápidos debajo a todo el ancho. Los módulos van en el menú lateral */
@media (min-width: 992px) {
  .inicio-grid {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    grid-template-areas:
      "hero avisos"
      "rapidos rapidos";
  }
}

/* ============ PROXIMA DESIGNACION ============ */
.hero-categoria {
  align-self: flex-start;
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--o-chip, #f1f5f9);
  color: var(--o-texto-medio, #334155);
  padding: 2px 8px;
  border-radius: 8px;
}

.hero-funcion {
  font-size: 0.75rem;
  font-weight: 700;
  background: var(--o-rojo-fondo, #fef2f2);
  color: var(--o-rojo-texto, #b91c1c);
  padding: 2px 8px;
  border-radius: 8px;
}

.otras-designaciones {
  display: block;
  margin-top: 10px;
  text-align: center;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--o-texto-medio, #475569);
  text-decoration: none;
}
.otras-designaciones:hover { color: var(--o-texto, #0f172a); text-decoration: underline; }

/* ============ SIGUIENTES DESIGNACIONES (escritorio) ============ */
.siguientes { margin-top: 14px; }
.siguiente {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 11px 2px;
  border-top: 1px solid var(--o-borde, #e2e8f0);
  color: var(--o-texto, #0f172a);
  text-decoration: none;
}
.siguiente:hover { background: var(--o-superficie, #f8fafc); }
.siguiente-fecha { width: 88px; font-size: 0.8rem; font-weight: 700; color: var(--o-texto-medio, #475569); flex-shrink: 0; }
.siguiente-partido { flex: 1; min-width: 0; font-size: 0.85rem; font-weight: 600; }
.siguiente-dato { font-size: 0.8rem; color: var(--o-texto-medio, #475569); white-space: nowrap; }
.siguiente .bi { color: var(--o-texto-suave, #94a3b8); font-size: 0.75rem; }

/* ============ AVISOS ============ */
/* ============ EVENTOS ============ */
.badge-coordina {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--o-chip, #f1f5f9);
  color: var(--o-texto-medio, #334155);
  padding: 2px 8px;
  border-radius: 50rem;
}

.texto-recordatorio { white-space: pre-line; }

/* ============ PARTIDO SUSPENDIDO ============ */
.aviso-suspendido {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 16px;
  background: var(--o-rojo-fondo, #fef2f2);
  border: 1px solid var(--o-rojo-borde, #fecaca);
  border-left: 4px solid #dc2626;
  color: var(--o-rojo-texto, #7f1d1d);
  text-decoration: none;
  font-size: 0.9rem;
}
.aviso-suspendido > .bi:first-child { font-size: 1.5rem; color: var(--o-rojo-texto, #dc2626); }
.aviso-suspendido:hover { background: var(--o-rojo-fondo, #fee2e2); color: var(--o-rojo-texto, #7f1d1d); }
/* Pendiente del coordinador: mismo formato que el aviso de suspendido, en ámbar */
.aviso-pendiente {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 16px;
  background: var(--o-ambar-fondo, #fffbeb);
  border: 1px solid var(--o-ambar-borde, #fde68a);
  border-left: 4px solid #d97706;
  color: var(--o-ambar-texto, #92400e);
  text-decoration: none;
  font-size: 0.9rem;
}
.aviso-pendiente > .bi:first-child { font-size: 1.5rem; color: var(--o-ambar-texto, #d97706); }
.aviso-pendiente:hover { color: var(--o-ambar-texto, #92400e); filter: brightness(0.98); }
.reminder-pill {
  background: var(--o-ambar-fondo, #fffbeb);
  color: var(--o-ambar-texto, #92400e);
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 0.8rem;
  margin: 8px 0;
}

</style>
