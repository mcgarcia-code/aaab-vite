<template>
  <div class="d-flex flex-column gap-3 contenedor-preparar">

    <!-- Tiempo finalizado que no se pudo guardar (sin internet, por ejemplo) -->
    <div v-if="pendienteGuardar" class="alert alert-warning d-flex flex-column flex-sm-row align-items-sm-center gap-2 mb-0" role="alert">
      <div class="flex-grow-1 small">
        <strong>{{ etiquetaEvento(sesion) }}</strong> no se guardó todavía ({{ sesion.tags.length }} {{ sesion.tags.length === 1 ? 'tag' : 'tags' }}).
      </div>
      <div class="d-flex gap-2">
        <button type="button" class="btn btn-sm btn-light border fw-bold" :disabled="guardando" @click="confirmarDescarte">Descartar</button>
        <button type="button" class="btn btn-sm btn-danger fw-bold" :disabled="guardando" @click="guardarTiempo">
          <span v-if="guardando" class="spinner-border spinner-border-sm" aria-hidden="true"></span> Guardar
        </button>
      </div>
    </div>

    <!-- ============ PREPARAR: partido, fecha y tiempo ============ -->
    <form class="card card-body shadow-sm border-light-subtle rounded-3 p-3 gap-3" novalidate @submit.prevent="iniciar">
      <div>
        <label for="vivo-partido" class="form-label small fw-bold mb-1">Partido</label>
        <input id="vivo-partido" v-model="form.partido" type="text" maxlength="80" class="form-control" :class="{ 'is-invalid': errores.partido }"
               placeholder="Ej: River vs. Ferro — Liga de Honor" autocomplete="off">
        <div class="invalid-feedback">{{ errores.partido }}</div>
      </div>

      <div class="row g-2">
        <div class="col-7">
          <label for="vivo-fecha" class="form-label small fw-bold mb-1">Fecha</label>
          <input id="vivo-fecha" v-model="form.fecha" type="date" class="form-control" :class="{ 'is-invalid': errores.fecha }">
          <div class="invalid-feedback">{{ errores.fecha }}</div>
        </div>
        <div class="col-5">
          <span id="vivo-tiempo" class="form-label small fw-bold mb-1 d-block">Tiempo</span>
          <div class="btn-group w-100" role="group" aria-labelledby="vivo-tiempo">
            <template v-for="t in [1, 2]" :key="t">
              <input :id="`vivo-tiempo-${t}`" v-model="form.tiempo" type="radio" class="btn-check" name="vivo-tiempo" :value="t" autocomplete="off">
              <label class="btn fw-bold" :class="errores.tiempo ? 'btn-outline-danger' : 'btn-outline-secondary'" :for="`vivo-tiempo-${t}`">{{ ordinal(t) }}</label>
            </template>
          </div>
          <div v-if="errores.tiempo" class="small text-danger mt-1">{{ errores.tiempo }}</div>
        </div>
      </div>

      <div>
        <button type="submit" class="btn btn-danger btn-lg rounded-pill fw-bold w-100" :disabled="pendienteGuardar || !botones.length">
          <i class="bi bi-play-fill" aria-hidden="true"></i> Iniciar en vivo
        </button>
        <p class="small text-muted text-center mt-2 mb-0">
          <template v-if="!botones.length">Primero armá tus botones en “Mi panel”.</template>
          <template v-else>Tocalo con el pitazo inicial{{ form.tiempo ? ` del ${ordinal(form.tiempo)} tiempo` : '' }}.</template>
        </p>
      </div>

      <div class="text-center">
        <button type="button" class="btn btn-link btn-sm text-danger fw-semibold text-decoration-none p-0" :aria-expanded="verAyuda" aria-controls="vivo-ayuda" @click="verAyuda = !verAyuda">
          <i class="bi bi-question-circle" aria-hidden="true"></i> ¿Cómo funciona?
        </button>
        <ol v-if="verAyuda" id="vivo-ayuda" class="ayuda small text-start mt-2 mb-0">
          <li>Un evento por tiempo.</li>
          <li>Dejalo correr también en los tiempos muertos. Si por algo necesitás frenarlo, usá Pausar: los clips se ubican igual con la hora real desde el pitazo.</li>
          <li>Al terminar el tiempo, “Finalizar” lo guarda. Lo marcado queda en el dispositivo aunque se corte internet.</li>
        </ol>
      </div>
    </form>

    <!-- Eventos guardados hoy -->
    <section v-if="guardadosHoy.length" aria-labelledby="vivo-guardados">
      <h2 id="vivo-guardados" class="titulo-seccion mb-2">Guardados hoy</h2>
      <ul class="list-group shadow-sm">
        <li v-for="ev in guardadosHoy" :key="ev.id" class="list-group-item d-flex align-items-center gap-2 py-2">
          <div class="flex-grow-1 min-w-0">
            <div class="fw-bold text-truncate">{{ ev.partido || 'Partido sin nombre' }}</div>
            <div class="small text-muted">{{ ev.tiempo ? `${ordinal(ev.tiempo)} tiempo · ` : '' }}{{ ev.cantidadTags }} {{ ev.cantidadTags === 1 ? 'tag' : 'tags' }}</div>
          </div>
          <button type="button" class="btn btn-sm btn-light border fw-bold" :disabled="!!abriendo" @click="revisarEvento(ev)">
            <span v-if="abriendo === ev.id" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
            <i v-else class="bi bi-film" aria-hidden="true"></i> Revisar
          </button>
        </li>
      </ul>
    </section>

    <!-- ============ EN VIVO: pantalla completa mientras corre el tiempo ============ -->
    <Teleport to="body">
      <div v-if="enVivo" class="vivo" role="dialog" aria-modal="true" aria-label="Marcando en vivo">
        <header class="vivo-barra">
          <div class="flex-grow-1 min-w-0">
            <div class="estado-vivo" :class="{ pausado: sesion.pausado }"><span class="punto" aria-hidden="true"></span> {{ sesion.pausado ? 'EN PAUSA' : 'EN VIVO' }}{{ sesion.tiempo ? ` · ${ordinal(sesion.tiempo)} TIEMPO` : '' }}</div>
            <div class="reloj" aria-live="off">{{ formatearTiempo(segundosReloj) }}</div>
            <div class="partido text-truncate">{{ sesion.partido }}</div>
          </div>
          <button v-if="!sesion.pausado" type="button" class="btn btn-vivo btn-pausa rounded-pill" aria-label="Pausar" title="Pausar" @click="pausar">
            <i class="bi bi-pause-fill" aria-hidden="true"></i>
          </button>
          <button type="button" class="btn btn-finalizar rounded-pill fw-bold" @click="pedirFinalizar">
            <i class="bi bi-stop-fill" aria-hidden="true"></i> Finalizar
          </button>
        </header>

        <!-- Botones de "Mi panel": llenan la pantalla. En escritorio, con su atajo 1 a 9 -->
        <div class="zona-pad">
        <!-- En pausa: no se marca hasta Reanudar -->
        <div v-if="sesion.pausado" class="capa-pausa">
          <i class="bi bi-pause-circle fs-1" aria-hidden="true"></i>
          <p class="fw-bold mb-0">El reloj está en pausa</p>
          <p class="small mb-2">Los clips se ubican igual con la hora real desde el pitazo.</p>
          <button type="button" class="btn btn-danger btn-lg rounded-pill fw-bold px-4" @click="reanudar">
            <i class="bi bi-play-fill" aria-hidden="true"></i> Reanudar
          </button>
        </div>
        <div class="pad" :aria-hidden="sesion.pausado">
          <button v-for="(b, i) in botones" :key="b.id" type="button" class="boton-tag" :class="{ destello: destelloId === b.id }"
                  :style="{ background: colorTag(b.color).solido }" :disabled="sesion.pausado" :aria-keyshortcuts="i < 9 ? String(i + 1) : undefined" @click="marcar(b)">
            <span v-if="i < 9" class="atajo d-none d-md-inline-flex" aria-hidden="true">{{ i + 1 }}</span>
            <span v-if="cuentas[b.id]" class="cuenta" :aria-label="`${cuentas[b.id]} marcados`">{{ cuentas[b.id] }}</span>
            <span class="nombre" lang="es" :title="b.nombre">{{ conCortesDeSilaba(b.nombre) }}</span>
          </button>
        </div>
        </div>

        <footer class="vivo-pie">
          <span class="ultimo text-truncate" aria-live="polite">
            <template v-if="ultimoTag">Último: <strong>{{ ultimoTag.nombre }}</strong> · {{ formatearTiempo(segundoDe(ultimoTag)) }}</template>
            <template v-else>Tocá una situación para marcarla</template>
          </span>
          <button type="button" class="btn btn-sm btn-vivo" :disabled="!ultimoTag" @click="deshacer">
            <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Deshacer
          </button>
          <button type="button" class="btn btn-sm btn-vivo" :aria-expanded="verHoja" aria-controls="vivo-hoja" :aria-label="`Ver los ${sesion.tags.length} tags marcados`" @click="verHoja = !verHoja">
            <i class="bi bi-list-ul" aria-hidden="true"></i> <span class="badge rounded-pill text-bg-light">{{ sesion.tags.length }}</span>
          </button>
        </footer>

        <!-- Hoja inferior: tags marcados y reinicio del reloj -->
        <template v-if="verHoja">
          <div class="velo" aria-hidden="true" @click="verHoja = false"></div>
          <section id="vivo-hoja" class="hoja" aria-label="Tags marcados">
            <div class="hoja-cabeza">
              <span class="fw-bold">Tags marcados · {{ sesion.tags.length }}</span>
              <button type="button" class="btn btn-sm btn-vivo" aria-label="Cerrar" @click="verHoja = false"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <ul class="list-unstyled m-0 hoja-lista">
              <li v-for="t in tagsRecientes" :key="t.id" class="d-flex align-items-center gap-2">
                <span class="hora">{{ formatearTiempo(segundoDe(t)) }}</span>
                <span class="color" :style="{ background: colorTag(t.color).solido }" aria-hidden="true"></span>
                <span class="flex-grow-1 text-truncate">{{ t.nombre }}</span>
                <button type="button" class="btn btn-sm btn-vivo" :aria-label="`Borrar ${t.nombre} del ${formatearTiempo(segundoDe(t))}`" @click="borrarTag(t.id)">
                  <i class="bi bi-trash3" aria-hidden="true"></i>
                </button>
              </li>
              <li v-if="!sesion.tags.length" class="texto-suave">Todavía no marcaste nada.</li>
            </ul>
            <div class="hoja-pie">
              <button type="button" class="btn btn-sm btn-reiniciar" @click="confirmarReinicio">
                <i class="bi bi-arrow-repeat" aria-hidden="true"></i> Reiniciar el reloj
              </button>
              <span class="small texto-suave">Si tocaste Iniciar antes del pitazo.</span>
            </div>
          </section>
        </template>
      </div>
    </Teleport>

    <!-- Confirmar el fin del tiempo -->
    <ModalBase :show="mostrarConfirmar" :titulo="`¿Finalizar el ${sesion.tiempo ? ordinal(sesion.tiempo) + ' ' : ''}tiempo?`" icono="bi-stop-circle"
               color-icono="bg-danger-subtle text-danger" max-width="420px" :z-index="1050" @close="mostrarConfirmar = false">
      <p class="text-center mb-0">
        Se detiene el reloj en <strong>{{ formatearTiempo(segundosAlFinalizar) }}</strong> y se guarda el evento con
        <strong>{{ sesion.tags.length }} {{ sesion.tags.length === 1 ? 'tag' : 'tags' }}</strong>.
      </p>
      <template #footer>
        <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold" @click="mostrarConfirmar = false">Seguir marcando</button>
        <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold" @click="finalizar">Finalizar y guardar</button>
      </template>
    </ModalBase>

    <!-- Tiempo guardado: resumen y siguiente paso -->
    <ModalBase :show="!!guardado" :titulo="guardado ? `${guardado.tiempo ? ordinal(guardado.tiempo) + ' tiempo' : 'Evento'} guardado` : ''" icono="bi-check-lg"
               color-icono="bg-success-subtle text-success" max-width="420px" :z-index="1050" @close="listo">
      <template v-if="guardado">
        <p class="text-center text-muted mb-3">{{ guardado.partido }} · {{ formatearTiempo(guardado.duracion) }} · {{ guardado.cantidad }} {{ guardado.cantidad === 1 ? 'tag' : 'tags' }}</p>
        <div class="d-flex flex-wrap justify-content-center gap-1">
          <span v-for="r in guardado.resumen" :key="r.nombre" class="estado-pill" :style="{ background: colorTag(r.color).fondo, color: colorTag(r.color).texto }">
            {{ r.nombre }} {{ r.cantidad }}
          </span>
        </div>
      </template>
      <template #footer>
        <button v-if="guardado?.tiempo === 1" type="button" class="btn btn-danger rounded-pill px-4 fw-bold" @click="prepararSegundo">
          <i class="bi bi-play-fill" aria-hidden="true"></i> Preparar 2º tiempo
        </button>
        <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold" @click="revisarGuardado">
          <i class="bi bi-film" aria-hidden="true"></i> Revisar con el video
        </button>
        <button type="button" class="btn btn-link text-secondary fw-bold text-decoration-none" @click="listo">Listo</button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, inject, onMounted, onBeforeUnmount } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import { useAaabTv, colorTag, formatearTiempo } from '@/composables/useAaabTv'
import { conCortesDeSilaba } from '@/utils/texto'

// En vivo de AAAB TV: un evento por tiempo. Se prepara (partido, fecha, 1º o 2º tiempo), se inicia con el
// pitazo inicial y se marca a pantalla completa sin pausar. "Finalizar" detiene el reloj y guarda el evento.
const emit = defineEmits(['ir-revisar'])
const toast = inject('toast')
const notificar = inject('notificar')

const {
  botones, sesion, segundosReloj, marcarTag, borrarTag, iniciarReloj, pausarReloj, reiniciarReloj,
  nuevaSesion, hayCambiosSinGuardar, guardarEvento, eventos, cargarEventos, abrirEvento
} = useAaabTv()

const hoy = () => new Date().toISOString().slice(0, 10)
const ordinal = (t) => `${t}º`
const etiquetaEvento = (s) => `${s.partido || 'Partido sin nombre'}${s.tiempo ? ` · ${ordinal(s.tiempo)} tiempo` : ''}`
// Momento del tag desde el pitazo (los eventos viejos solo tienen el del cronómetro)
// Momento del tag en el reloj de la pantalla (con pausas, el video se ubica igual con la hora real)
const segundoDe = (t) => t.segundoReloj ?? t.segundoReal ?? 0

// Pantalla completa: corriendo o en pausa (hasta Finalizar)
const enVivo = computed(() => sesion.reloj.corriendo || sesion.pausado)
// Tiempo terminado con tags que todavía no se guardaron
const pendienteGuardar = computed(() => !enVivo.value && hayCambiosSinGuardar.value)

// ─── Preparar ───────────────────────────────────────────────
const form = reactive({ partido: sesion.partido, fecha: sesion.fecha || hoy(), tiempo: sesion.tiempo })
const errores = reactive({ partido: '', fecha: '', tiempo: '' })
const verAyuda = ref(false)

const validar = () => {
  errores.partido = form.partido.trim() ? '' : 'Escribí el partido para encontrar el evento después.'
  errores.fecha = form.fecha ? '' : 'Elegí la fecha del partido.'
  errores.tiempo = [1, 2].includes(form.tiempo) ? '' : 'Elegí 1º o 2º.'
  return !errores.partido && !errores.fecha && !errores.tiempo
}

const iniciar = () => {
  if (pendienteGuardar.value || !botones.value.length || !validar()) return
  // Cada inicio es un evento nuevo: se descarta lo que haya quedado de un tiempo ya guardado
  nuevaSesion()
  Object.assign(sesion, { partido: form.partido.trim(), fecha: form.fecha, tiempo: form.tiempo })
  iniciarReloj()
}

// ─── Marcar ─────────────────────────────────────────────────
const destelloId = ref(null)
let temporizadorDestello = null
const ultimoTag = computed(() => sesion.tags.at(-1) || null)
const tagsRecientes = computed(() => [...sesion.tags].reverse())
const cuentas = computed(() => sesion.tags.reduce((acc, t) => ({ ...acc, [t.idBoton]: (acc[t.idBoton] || 0) + 1 }), {}))
const verHoja = ref(false)

const marcar = (boton) => {
  if (!sesion.reloj.corriendo) return
  marcarTag(boton)
  destelloId.value = boton.id
  clearTimeout(temporizadorDestello)
  temporizadorDestello = setTimeout(() => { destelloId.value = null }, 350)
}

const deshacer = () => {
  if (ultimoTag.value) borrarTag(ultimoTag.value.id)
}

// Para cuando se tocó Iniciar antes del pitazo: el reloj vuelve a cero desde ahora y se borran los tags
const confirmarReinicio = () => {
  notificar({
    tipo: 'danger',
    titulo: 'Reiniciar el reloj',
    mensaje: 'El reloj vuelve a cero desde ahora. Los tags marcados hasta acá se borran porque quedarían mal ubicados en el video.',
    textoConfirmar: 'Reiniciar',
    alConfirmar: () => {
      sesion.tags = []
      sesion.pausado = false
      reiniciarReloj()
      iniciarReloj()
      verHoja.value = false
    }
  })
}

// ─── Finalizar y guardar ────────────────────────────────────
const mostrarConfirmar = ref(false)
const guardando = ref(false)
const guardado = ref(null)   // resumen del tiempo recién guardado (abre el modal)

const resumenTags = () => {
  const porNombre = new Map()
  sesion.tags.forEach(t => {
    const r = porNombre.get(t.nombre) || { nombre: t.nombre, color: t.color, cantidad: 0 }
    r.cantidad++
    porNombre.set(t.nombre, r)
  })
  return [...porNombre.values()].sort((a, b) => b.cantidad - a.cantidad)
}

const guardarTiempo = async () => {
  if (!sesion.tags.length) {
    toast({ tipo: 'warning', titulo: 'Tiempo finalizado', mensaje: 'No marcaste ninguna situación, así que no se guardó el evento.' })
    nuevaSesion()
    return
  }
  guardando.value = true
  try {
    const res = await guardarEvento()
    if (!res?.ok) throw new Error(res?.message)
    guardado.value = {
      partido: sesion.partido,
      tiempo: sesion.tiempo,
      duracion: segundosAlFinalizar.value || segundosReloj.value,
      cantidad: sesion.tags.length,
      resumen: resumenTags()
    }
  } catch (e) {
    toast({ tipo: 'danger', titulo: 'No se pudo guardar', mensaje: `${e.message || 'Intentá de nuevo.'} Los tags siguen en este dispositivo.` })
  } finally {
    guardando.value = false
  }
}

// El modal muestra el reloj detenido en el momento en que se tocó Finalizar
const segundosAlFinalizar = ref(0)
const pedirFinalizar = () => {
  segundosAlFinalizar.value = segundosReloj.value
  mostrarConfirmar.value = true
}

// Pausa: el reloj de la pantalla se frena y no se puede marcar. Los tags se ubican en el video con la hora real
const pausar = () => {
  pausarReloj()
  sesion.pausado = true
  verHoja.value = false
}
const reanudar = () => {
  sesion.pausado = false
  iniciarReloj()
}

const finalizar = async () => {
  mostrarConfirmar.value = false
  verHoja.value = false
  pausarReloj()
  sesion.pausado = false
  await guardarTiempo()
}

const confirmarDescarte = () => {
  notificar({
    tipo: 'danger',
    titulo: 'Descartar el tiempo',
    mensaje: `Se borran los ${sesion.tags.length} tags de ${etiquetaEvento(sesion)}. No se puede deshacer.`,
    textoConfirmar: 'Descartar',
    alConfirmar: () => nuevaSesion()
  })
}

// ─── Después de guardar ─────────────────────────────────────
const prepararSegundo = () => {
  Object.assign(form, { partido: sesion.partido, fecha: sesion.fecha, tiempo: 2 })
  nuevaSesion()
  guardado.value = null
}

// El evento guardado queda abierto: "Revisar evento" lo muestra con su video
const revisarGuardado = () => {
  guardado.value = null
  emit('ir-revisar')
}

const listo = () => {
  nuevaSesion()
  Object.assign(form, { partido: '', fecha: hoy(), tiempo: null })
  guardado.value = null
}

// ─── Guardados hoy ──────────────────────────────────────────
const guardadosHoy = computed(() => eventos.value.filter(ev => ev.fecha === hoy()).slice(0, 6))
const abriendo = ref(null)

const revisarEvento = async (ev) => {
  abriendo.value = ev.id
  try {
    const res = await abrirEvento(ev.id)
    if (!res.ok) throw new Error(res.message)
    emit('ir-revisar')
  } catch (e) {
    toast({ tipo: 'danger', titulo: 'No se pudo abrir', mensaje: e.message || 'Intentá de nuevo.' })
  } finally {
    abriendo.value = null
  }
}

// ─── Pantalla: sin scroll de fondo y sin apagarse mientras se marca ───
let bloqueoPantalla = null
const mantenerPantalla = async () => {
  try {
    if (enVivo.value && document.visibilityState === 'visible' && !bloqueoPantalla) {
      bloqueoPantalla = await navigator.wakeLock?.request('screen')
      bloqueoPantalla?.addEventListener('release', () => { bloqueoPantalla = null })
    }
  } catch {
    bloqueoPantalla = null
  }
}
const soltarPantalla = () => {
  bloqueoPantalla?.release().catch(() => {})
  bloqueoPantalla = null
}

watch(enVivo, (activo) => {
  document.body.classList.toggle('overflow-hidden', activo)
  activo ? mantenerPantalla() : soltarPantalla()
}, { immediate: true })

// Teclado (escritorio): 1 a 9 marcan el botón en esa posición de "Mi panel"
const alPresionarTecla = (e) => {
  if (!sesion.reloj.corriendo || mostrarConfirmar.value || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (!/^[1-9]$/.test(e.key) || e.target.closest?.('input, textarea, select')) return
  const boton = botones.value.at(Number(e.key) - 1)
  if (!boton) return
  e.preventDefault()
  marcar(boton)
}

onMounted(() => {
  window.addEventListener('keydown', alPresionarTecla)
  document.addEventListener('visibilitychange', mantenerPantalla)
  cargarEventos()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', alPresionarTecla)
  document.removeEventListener('visibilitychange', mantenerPantalla)
  document.body.classList.remove('overflow-hidden')
  soltarPantalla()
  clearTimeout(temporizadorDestello)
})
</script>

<style scoped>
.contenedor-preparar { max-width: 560px; margin: 0 auto; }
.min-w-0 { min-width: 0; }
.titulo-seccion {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--bs-secondary-color);
}
.ayuda {
  background: var(--bs-tertiary-bg);
  border: 1px solid var(--bs-border-color);
  border-radius: 10px;
  padding: 10px 12px 10px 30px;
}

/* ── En vivo: siempre oscuro (se usa en la cancha), por encima de la barra inferior ── */
.vivo {
  position: fixed;
  inset: 0;
  z-index: 1045;
  display: flex;
  flex-direction: column;
  background: #0b1120;
  color: #f8fafc;
  padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
}
.vivo-barra {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 14px 10px;
}
.estado-vivo {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #fca5a5;
}
.punto {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ef4444;
  animation: latido 1.2s infinite;
}
@keyframes latido { 50% { opacity: 0.25; } }
.reloj {
  font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
  font-variant-numeric: tabular-nums;
  font-size: 1.8rem;
  font-weight: 700;
  line-height: 1.15;
}
.partido { font-size: 0.8rem; color: #94a3b8; }
.estado-vivo.pausado { color: #cbd5e1; }
.estado-vivo.pausado .punto { background: #94a3b8; animation: none; }
.btn-pausa { width: 40px; height: 38px; justify-content: center; font-size: 1.2rem; padding: 0; }
.capa-pausa {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: rgba(11, 17, 32, 0.72);
  color: #e2e8f0;
  text-align: center;
  padding: 16px;
}
.btn-finalizar {
  border: 1px solid #f87171;
  color: #fecaca;
  background: transparent;
  white-space: nowrap;
}
.btn-finalizar:hover, .btn-finalizar:focus-visible { background: rgba(248, 113, 113, 0.15); color: #fff; }

/* Grilla de botones: 3 columnas en celular, 4 en tablet y 5 en escritorio */
.zona-pad { position: relative; flex: 1; min-height: 0; display: flex; }
.pad {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: minmax(76px, 1fr);
  gap: 8px;
  padding: 4px 12px 12px;
}
@media (min-width: 768px) { .pad { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; padding: 4px 20px 16px; } }
@media (min-width: 1200px) { .pad { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
.boton-tag {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: 10px 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 16px;
  color: #fff;
  font-weight: 700;
  font-size: 0.9rem;
  line-height: 1.15;
  text-align: center;
  transition: transform 0.08s;
}
@media (min-width: 768px) { .boton-tag { font-size: 1rem; } }
.boton-tag:active:not(:disabled) { transform: scale(0.96); }
.boton-tag:disabled { opacity: 1; }
.boton-tag:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.boton-tag.destello { animation: destello 0.35s ease; }
@keyframes destello { from { filter: brightness(1.6); transform: scale(0.94); } to { filter: none; transform: none; } }
/* Los nombres largos se cortan entre sílabas (conCortesDeSilaba) */
.nombre { max-width: 100%; overflow-wrap: break-word; hyphens: manual; }
.atajo, .cuenta {
  position: absolute;
  top: 6px;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 50rem;
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
  background: rgba(0, 0, 0, 0.3);
}
.atajo { left: 8px; }
.cuenta { right: 8px; display: inline-flex; }

.vivo-pie {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px 14px;
  border-top: 1px solid #334155;
  background: #1e293b;
}
.ultimo { flex: 1; min-width: 0; font-size: 0.85rem; color: #94a3b8; }
.ultimo strong { color: #f8fafc; }
.btn-vivo {
  border: 1px solid #475569;
  color: #f8fafc;
  background: transparent;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.btn-vivo:hover, .btn-vivo:focus-visible { background: #334155; color: #fff; }
.btn-vivo:disabled { color: #f8fafc; border-color: #475569; opacity: 0.4; }

/* Hoja inferior */
.velo { position: absolute; inset: 0; background: rgba(2, 6, 23, 0.6); }
.hoja {
  position: absolute;
  inset: auto 0 0;
  max-height: 65%;
  display: flex;
  flex-direction: column;
  background: #1e293b;
  border-top: 1px solid #334155;
  border-radius: 18px 18px 0 0;
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
@media (min-width: 768px) { .hoja { left: 50%; right: auto; width: 460px; transform: translateX(-50%); } }
.hoja-cabeza {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid #334155;
}
.hoja-lista { overflow-y: auto; padding: 4px 14px; }
.hoja-lista li { padding: 8px 0; border-bottom: 1px solid #334155; font-size: 0.9rem; }
.hora { width: 48px; color: #94a3b8; font-family: ui-monospace, Consolas, monospace; font-variant-numeric: tabular-nums; }
.color { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }
.hoja-pie {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  padding: 10px 14px 14px;
}
/* Sobre el fondo oscuro de la hoja: rojo claro y gris claro para que se lean bien */
.btn-reiniciar {
  border: 1px solid #f87171;
  color: #fecaca;
  background: transparent;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.btn-reiniciar:hover, .btn-reiniciar:focus-visible { background: rgba(248, 113, 113, 0.15); color: #fff; }
.texto-suave { color: #cbd5e1; }

@media (prefers-reduced-motion: reduce) {
  .punto, .boton-tag.destello { animation: none; }
}
</style>
