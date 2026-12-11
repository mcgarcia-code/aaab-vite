<template>
  <div>
    <!-- Selector del video (Revisar evento) -->
    <input ref="inputVideo" type="file" accept="video/*" class="d-none" aria-hidden="true" tabindex="-1" @change="elegirVideo">

    <!-- ============ REVISAR: elegir el evento guardado ============ -->
    <section v-if="(eligiendoEvento || !haySesion)" class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mb-3">
      <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3 pb-2 border-bottom border-2 border-danger">
        <h6 class="fw-bold m-0 text-dark text-uppercase d-flex align-items-center gap-2">
          <i class="bi bi-folder2-open text-danger fs-5" aria-hidden="true"></i> Elegí un evento
        </h6>
        <button v-if="haySesion" type="button" class="btn btn-sm btn-light border fw-bold" @click="eligiendoEvento = false">
          <i class="bi bi-arrow-left" aria-hidden="true"></i> Volver al evento abierto
        </button>
      </div>
      <p class="small text-muted mb-3">
        Los partidos que marcaste en vivo y guardaste. Abrí uno, cargá el video y sincronizalo para ver, ajustar y publicar los clips.
        <template v-if="AAAB_TV_CON_SERVIDOR">Los ves desde cualquier dispositivo en el que entres con tu usuario.</template>
        <template v-else>Por ahora quedan guardados en este dispositivo.</template>
      </p>

      <EstadoCargando v-if="cargandoEventos && !eventos.length" texto="Cargando tus eventos" />

      <div v-else-if="errorEventos" class="text-center py-3">
        <p class="small text-danger fw-semibold mb-2">{{ errorEventos }}</p>
        <button type="button" class="btn btn-sm btn-light border fw-bold" @click="recargarEventos">Reintentar</button>
      </div>

      <EstadoVacio v-else-if="!eventos.length" icono="bi-folder2" titulo="Todavía no guardaste eventos" mensaje="Marcá un tiempo en la pestaña En vivo: al tocar “Finalizar” se guarda acá." />

      <ul v-else class="list-unstyled row g-2 m-0">
        <li v-for="ev in eventos" :key="ev.id" class="col-12 col-md-6 col-xxl-4">
          <div class="card card-body shadow-sm border-light-subtle rounded-3 py-2 px-3 h-100 d-flex flex-row align-items-center gap-2" :class="{ 'border-danger border-2': ev.id === sesion.idEvento }">
            <div class="flex-grow-1 min-w-0">
              <div class="fw-bold text-truncate">{{ ev.partido || 'Partido sin nombre' }}</div>
              <span class="estado-pill mt-1" :class="estadoEvento(ev).clase">
                <i :class="['bi', estadoEvento(ev).icono]" aria-hidden="true"></i> {{ estadoEvento(ev).texto }}
              </span>
              <div class="small text-muted mt-1">
                {{ fechaDMA(ev.fecha) }} · {{ ev.cantidadTags }} {{ ev.cantidadTags === 1 ? 'tag' : 'tags' }}
              </div>
              <div class="small text-muted">Guardado el {{ fechaGuardado(ev.guardadoEl) }}</div>
            </div>
            <div class="d-flex gap-1 flex-shrink-0">
              <button type="button" class="btn btn-sm btn-danger rounded-pill fw-bold" :disabled="!!eventoOcupado" @click="ev.id === sesion.idEvento ? (eligiendoEvento = false) : pedirAbrirEvento(ev)">
                <span v-if="eventoOcupado === ev.id" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                {{ ev.id === sesion.idEvento ? 'Abierto' : 'Abrir' }}
              </button>
              <button type="button" class="btn btn-sm btn-light border text-danger" :disabled="!!eventoOcupado" :aria-label="`Borrar evento ${ev.partido}`" title="Borrar" @click="pedirBorrarEvento(ev)">
                <i class="bi bi-trash3" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        </li>
      </ul>
    </section>

    <template v-if="haySesion && !eligiendoEvento">
    <!-- ============ EVENTO: todo gira alrededor de él (marcar → guardar → sincronizar → revisar y publicar) ============ -->
    <section class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mb-3" aria-labelledby="tv-titulo-evento">
      <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3 pb-2 border-bottom border-2 border-danger">
        <h6 id="tv-titulo-evento" class="fw-bold m-0 text-dark text-uppercase d-flex align-items-center gap-2">
          <i class="bi bi-calendar-event text-danger fs-5" aria-hidden="true"></i> {{ sesion.idEvento ? 'Evento abierto' : 'Evento nuevo' }}
        </h6>
        <span v-if="etapa" class="estado-pill" :class="etapa.clase"><i :class="['bi', etapa.icono]" aria-hidden="true"></i> {{ etapa.texto }}</span>
      </div>

      <div class="row g-2 align-items-end">
        <div class="col-12 col-md-8">
          <label for="tv-partido" class="form-label small fw-bold">Partido</label>
          <input id="tv-partido" v-model="sesion.partido" type="text" maxlength="80" class="form-control" placeholder="Ej: River vs. Ferro — Liga de Honor">
        </div>
        <div class="col-12 col-md-4">
          <label for="tv-fecha" class="form-label small fw-bold">Fecha</label>
          <input id="tv-fecha" v-model="sesion.fecha" type="date" class="form-control">
        </div>
        <!-- Árbitros del partido: se eligen una vez y cada clip arranca con ellos al valorarlo -->
        <div class="col-12">
          <label for="tv-arbitros-partido" class="form-label small fw-bold mb-1">Árbitros del partido</label>
          <SelectorArbitros id="tv-arbitros-partido" v-model="arbitrosPartido" />
          <span v-if="sesion.arbitros.length" class="form-text">Cada clip los toma al valorarlo; si en una jugada fue otro, lo cambiás en ese clip.</span>
        </div>
      </div>
      <p class="small text-muted mt-2 mb-0">
        Cargá el video del tiempo, sincronizalo con el pitazo y revisá, ajustá y publicá los clips.
      </p>

      <div class="d-flex flex-wrap align-items-center gap-2 mt-3">
        <button type="button" class="btn btn-sm btn-danger rounded-pill fw-bold" :disabled="!sesion.tags.length || guardandoEvento" @click="guardarEventoActual">
          <span v-if="guardandoEvento" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          <i v-else class="bi bi-floppy" aria-hidden="true"></i> {{ sesion.idEvento ? 'Guardar cambios' : 'Guardar evento' }}
        </button>
        <button type="button" class="btn btn-sm btn-light border fw-bold" @click="cambiarEvento">
          <i class="bi bi-folder2-open" aria-hidden="true"></i> Cambiar evento
        </button>
        <span v-if="hayCambiosSinGuardar" class="estado-pill estado-ambar"><i class="bi bi-exclamation-circle" aria-hidden="true"></i> Tags sin guardar</span>
        <span v-else-if="sesion.idEvento" class="estado-pill estado-verde"><i class="bi bi-check-circle" aria-hidden="true"></i> Evento guardado</span>
      </div>
    </section>

    <div class="row g-3">
      <!-- ============ VIDEO / EN VIVO ============ -->
      <div class="col-12 col-xl-8">

        <!-- Video del partido: se carga después, para sincronizar y revisar los clips -->
        <section class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mb-3">
          <div v-if="!video.url" class="zona-video-vacia">
            <i class="bi bi-camera-video" aria-hidden="true"></i>
            <p class="fw-bold mb-1">Cargá el video del partido</p>
            <template v-if="videoRecordado">
              <p class="small text-muted mb-3">El que usaste la última vez en este evento:</p>
              <div class="d-flex flex-column flex-sm-row justify-content-center gap-2">
                <button type="button" class="btn btn-danger rounded-pill fw-bold px-4 text-truncate" :disabled="abriendoVideo" @click="abrirVideoRecordado">
                  <span v-if="abriendoVideo" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                  <i v-else class="bi bi-play-circle" aria-hidden="true"></i> Abrir {{ videoRecordado.nombre }}
                </button>
                <button type="button" class="btn btn-light border rounded-pill fw-bold px-4" @click="abrirSelectorVideo">Elegir otro</button>
              </div>
            </template>
            <template v-else>
              <p class="small text-muted mb-3">
                Cargá el video del tiempo de este evento (MP4).
                <template v-if="recordarDisponible"><br>La próxima vez que abras este evento se abre solo.</template>
              </p>
              <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="abrirSelectorVideo">
                <i class="bi bi-upload" aria-hidden="true"></i> Elegir video
              </button>
            </template>
          </div>

          <template v-else>
            <div class="marco-video">
              <video ref="videoRef" :src="video.url" controls playsinline preload="metadata" @wheel="alGirarRuedaVideo"
                     @loadedmetadata="alCargarMetadatos" @timeupdate="alAvanzarVideo" @play="reproduciendo = true" @pause="reproduciendo = false"
                     @error="formatoNoCompatible = true"></video>
              <span v-if="finPrevia !== null" class="aviso-previa">Viendo clip · termina en {{ formatearTiempo(finPrevia) }}</span>
            </div>

            <!-- Línea de tiempo con los clips marcados -->
            <div class="linea-tiempo mt-2" :class="{ arrastrando: !!arrastreLinea }" role="slider" tabindex="0" aria-label="Línea de tiempo del partido"
                 :aria-valuemin="0" :aria-valuemax="video.duracion" :aria-valuenow="Math.floor(tiempoActual)"
                 :aria-valuetext="formatearTiempo(tiempoActual)"
                 @pointerdown="empezarArrastreLinea" @pointermove="moverArrastreLinea" @pointerup="terminarArrastreLinea" @pointercancel="terminarArrastreLinea"
                 @wheel.prevent="moverConRueda">
              <span v-for="m in marcasLinea" :key="m.id" class="marca-clip" :class="{ activa: m.id === idClipActivo }" :style="m.estilo" :title="m.titulo"></span>
              <span class="cabezal" :style="{ left: porcentaje(tiempoActual) + '%' }"></span>
            </div>

            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2">
              <div class="d-flex flex-wrap align-items-center gap-1">
                <button type="button" class="btn btn-sm btn-light border" title="Atrás 5 s (←)" @click="mover(-5)">-5s</button>
                <button type="button" class="btn btn-sm btn-light border" title="Cuadro anterior (,)" aria-label="Cuadro anterior" @click="pasoCuadro(-1)">
                  <i class="bi bi-skip-start-fill" aria-hidden="true"></i>
                </button>
                <button type="button" class="btn btn-sm btn-dark fw-bold px-3" :aria-label="reproduciendo ? 'Pausar' : 'Reproducir'" @click="alternarReproduccion">
                  <i :class="['bi', reproduciendo ? 'bi-pause-fill' : 'bi-play-fill']" aria-hidden="true"></i>
                </button>
                <button type="button" class="btn btn-sm btn-light border" title="Cuadro siguiente (.)" aria-label="Cuadro siguiente" @click="pasoCuadro(1)">
                  <i class="bi bi-skip-end-fill" aria-hidden="true"></i>
                </button>
                <button type="button" class="btn btn-sm btn-light border" title="Adelante 5 s (→)" @click="mover(5)">+5s</button>
                <span class="tiempo">{{ formatearTiempo(tiempoActual) }} / {{ formatearTiempo(video.duracion) }}</span>
              </div>
              <div class="d-flex align-items-center gap-1">
                <div class="btn-group btn-group-sm" role="group" aria-label="Velocidad">
                  <button v-for="v in VELOCIDADES" :key="v" type="button" class="btn" :class="velocidad === v ? 'btn-danger' : 'btn-outline-danger'" @click="cambiarVelocidad(v)">{{ v }}x</button>
                </div>
                <button type="button" class="btn btn-sm btn-light border" title="Cambiar video" aria-label="Cambiar video" @click="abrirSelectorVideo">
                  <i class="bi bi-arrow-repeat" aria-hidden="true"></i>
                </button>
              </div>
            </div>
            <p class="small text-muted mt-1 mb-0 text-truncate"><i class="bi bi-file-earmark-play" aria-hidden="true"></i> {{ video.nombre }}</p>
            <p class="small text-muted mb-0 d-none d-md-block">
              <i class="bi bi-mouse" aria-hidden="true"></i> Arrastrá sobre la barra para mover el tiempo (con <kbd>Shift</kbd>, más lento).
              La rueda del mouse sobre el video o la barra avanza cuadro a cuadro (con <kbd>Shift</kbd>, de a 1 s).
            </p>
            <div v-if="formatoNoCompatible" class="alert alert-warning small py-2 mt-2 mb-0" role="alert">
              <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
              Este navegador no puede reproducir este video (pasa con algunos videos de iPhone o WhatsApp, en HEVC o .mov).
              Probá abrirlo desde Chrome en el celular, o convertilo a MP4 (H.264) antes de analizarlo.
            </div>

            <!-- Línea de tiempo por situación: ver, mover y ajustar cada clip -->
            <LineaTiempoPistas v-if="video.duracion && clipsDescargables.length" :duracion="video.duracion" :tiempo="tiempoActual"
                               :tags="tagsOrdenados" :botones="botones" :activo="idClipActivo" :numeros="numerosClip"
                               @saltar="irAlSegundo" @ver="verClip" />
          </template>
        </section>

        <!-- Sincronizar los tags marcados en vivo con el video (el pitazo con el que se inició el en vivo) -->
        <section v-if="tagsEnVivo.length" class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mb-3">
          <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3 pb-2 border-bottom border-2 border-danger">
            <h6 class="fw-bold m-0 text-dark text-uppercase d-flex align-items-center gap-2"><i class="bi bi-link-45deg text-danger fs-5" aria-hidden="true"></i> Sincronizar con el video</h6>
            <span v-if="sesion.sincronizacion !== null" class="estado-pill estado-verde">
              <i class="bi bi-check2-circle" aria-hidden="true"></i> El en vivo arranca en el {{ formatearTiempo(sesion.sincronizacion) }} del video
            </span>
          </div>
          <ol class="small mb-3 ps-3">
            <li>Cargá el video del tiempo que marcaste en este evento.</li>
            <li>Llevalo hasta el pitazo inicial con el que iniciaste el en vivo.</li>
            <li>Tocá <strong>“Sincronizar acá”</strong>, o escribí ese momento a mano.</li>
          </ol>
          <div class="d-flex flex-wrap gap-2 align-items-center">
            <button type="button" class="btn btn-sm btn-success fw-bold" :disabled="!video.url" @click="sincronizarAca">
              <i class="bi bi-link-45deg" aria-hidden="true"></i> Sincronizar acá ({{ formatearTiempo(tiempoActual) }})
            </button>
            <div class="d-flex align-items-center gap-1">
              <label for="tv-sync-manual" class="small">o en</label>
              <input id="tv-sync-manual" v-model="syncManual" type="text" inputmode="numeric" class="form-control form-control-sm input-tiempo" placeholder="mm:ss">
              <button type="button" class="btn btn-sm btn-light border fw-bold" @click="sincronizarManual">Aplicar</button>
            </div>
          </div>
          <p v-if="errorSync" class="text-danger small fw-semibold mt-2 mb-0" role="alert">{{ errorSync }}</p>
        </section>

        <!-- Otras cámaras del mismo partido (con la principal cargada) -->
        <CamarasPartido v-if="video.url" :principal="videoRef" :reproduciendo="reproduciendo"
                        :tiempo="tiempoActual" :velocidad="velocidad" />


      </div>

      <!-- ============ CLIPS DEL EVENTO (tags), al costado: revisar, ajustar, descargar y publicar ============ -->
      <aside class="col-12 col-xl-4">
        <section class="card card-body shadow-sm border-light-subtle rounded-3 p-3 lista-clips">
          <div class="d-flex align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom border-2 border-danger">
            <h6 class="fw-bold m-0 text-dark text-uppercase d-flex align-items-center gap-2"><i class="bi bi-collection-play text-danger fs-5" aria-hidden="true"></i> Clips del evento <span class="badge rounded-pill bg-dark">{{ sesion.tags.length }}</span></h6>
          </div>

          <!-- Resumen del evento: cuántas veces se marcó cada situación -->
          <div v-if="resumenEvento.length" class="resumen-evento mb-2" aria-label="Resumen del evento">
            <div v-for="r in resumenEvento" :key="r.nombre" class="fila-resumen" :title="`${r.nombre}: ${r.cantidad}`">
              <span class="nombre-resumen text-truncate">{{ r.nombre }}</span>
              <span class="pista-resumen"><span class="barra-resumen" :style="{ width: (r.cantidad / maximoResumen) * 100 + '%' }"></span></span>
              <span class="cantidad-resumen">{{ r.cantidad }}</span>
            </div>
          </div>

          <div v-if="tagsSinSincronizar.length" class="alert alert-warning small py-2 mb-2">
            {{ tagsSinSincronizar.length }} {{ tagsSinSincronizar.length === 1 ? 'tag marcado en vivo' : 'tags marcados en vivo' }} sin sincronizar con el video.
          </div>

          <EstadoVacio v-if="!sesion.tags.length" icono="bi-bookmark" titulo="Todavía no marcaste nada" :mensaje="`Cada tag genera un clip de ${VENTANA_SEGUNDOS * 2} segundos.`" />

          <ul v-else ref="listaClips" class="list-unstyled m-0 d-flex flex-column gap-2 clips">
            <li v-for="t in tagsOrdenados" :key="t.id" :data-clip="t.id">
            <div class="card shadow-sm border-light-subtle rounded-3 p-2 h-100 clip" :class="{ publicado: t.publicado, activo: t.id === idClipActivo }"
                 :style="{ '--color-tag': colorTag(t.color).solido }" :aria-current="t.id === idClipActivo ? 'true' : undefined">
              <div class="d-flex align-items-start gap-2">
                <input v-if="puedePublicar" :id="'sel-' + t.id" v-model="t.seleccionado" type="checkbox" class="form-check-input mt-1"
                       :disabled="t.publicado || t.segundo === null" :aria-label="`Seleccionar ${t.titulo}`">
                <div class="flex-grow-1 min-w-0">
                  <div class="d-flex align-items-center gap-1 flex-wrap">
                    <span v-if="numerosClip[t.id]" class="numero-clip" :title="`Clip ${numerosClip[t.id]} (el mismo número que en la línea de tiempo)`">{{ numerosClip[t.id] }}</span>
                    <span v-if="t.id === idClipActivo" class="estado-pill estado-rojo"><i class="bi bi-play-circle-fill" aria-hidden="true"></i> En el video</span>
                    <!-- Tocar la situación la cambia (si se marcó un botón por otro) -->
                    <button type="button" class="estado-pill border-0 boton-situacion" :style="{ background: colorTag(t.color).fondo, color: colorTag(t.color).texto }"
                            :aria-label="`Cambiar la situación ${t.nombre}`" title="Cambiar situación" @click="cambiandoSituacion = t">
                      {{ t.nombre }} <i class="bi bi-pencil-fill" aria-hidden="true"></i>
                    </button>
                    <span v-if="t.publicado" class="estado-pill estado-verde">Publicado</span>
                  </div>
                  <div class="tiempo-clip">
                    <template v-if="t.segundo !== null">
                      {{ formatearTiempo(limitesDeTag(t, video.duracion).inicio) }} – {{ formatearTiempo(limitesDeTag(t, video.duracion).fin) }}
                    </template>
                    <template v-else>En vivo {{ formatearTiempo(t.segundoReloj) }} · sin sincronizar</template>
                  </div>
                  <input v-model="t.titulo" type="text" maxlength="100" class="form-control form-control-sm mt-1" :aria-label="`Título del clip ${t.nombre}`" placeholder="Título">
                </div>
              </div>
              <div class="d-flex align-items-center gap-1 mt-2">
                <button type="button" class="btn btn-sm btn-dark" :disabled="!video.url || t.segundo === null" :aria-label="`Ver clip ${t.titulo}`" title="Ver clip" @click="verClip(t)">
                  <i class="bi bi-play-fill" aria-hidden="true"></i>
                </button>
                <button type="button" class="btn btn-sm btn-light border" :disabled="t.segundo === null" aria-label="Mover el momento 1 segundo antes" title="Mover 1 s antes" @click="moverTag(t.id, -1)">-1s</button>
                <button type="button" class="btn btn-sm btn-light border" :disabled="t.segundo === null" aria-label="Mover el momento 1 segundo después" title="Mover 1 s después" @click="moverTag(t.id, 1)">+1s</button>
                <button type="button" class="btn btn-sm" :class="ajustando === t.id ? 'btn-dark' : 'btn-light border'" :disabled="t.segundo === null"
                        :aria-expanded="ajustando === t.id" title="Ajustar inicio y fin" @click="ajustando = ajustando === t.id ? null : t.id">
                  <i class="bi bi-scissors" aria-hidden="true"></i><span class="visually-hidden">Ajustar inicio y fin</span>
                </button>
                <button type="button" class="btn btn-sm btn-light border ms-auto" :disabled="!video.url || t.segundo === null || recortando"
                        :aria-label="`Descargar clip ${t.titulo}`" title="Descargar clip" @click="descargarClips([t])">
                  <i class="bi bi-download" aria-hidden="true"></i>
                </button>
                <button type="button" class="btn btn-sm btn-light border text-danger" :aria-label="`Borrar ${t.titulo}`" title="Borrar" @click="borrarTag(t.id)">
                  <i class="bi bi-trash3" aria-hidden="true"></i>
                </button>
              </div>
              <!-- Ajuste del inicio y del fin del clip (segundos antes y después del momento marcado) -->
              <div v-if="ajustando === t.id && t.segundo !== null" class="ajuste-clip bg-light rounded-3 p-2 mt-2">
                <div v-for="campo in CAMPOS_AJUSTE" :key="campo.clave" class="d-flex align-items-center gap-1">
                  <span class="small fw-bold etiqueta-ajuste">{{ campo.nombre }}</span>
                  <button type="button" class="btn btn-sm btn-light border" :disabled="ventanaDeTag(t, campo.clave) <= AJUSTE_MINIMO"
                          :aria-label="`${campo.nombre}: 1 segundo menos`" @click="ajustarTag(t.id, campo.clave, -1)">−</button>
                  <span class="valor-ajuste">{{ ventanaDeTag(t, campo.clave) }} s</span>
                  <button type="button" class="btn btn-sm btn-light border" :disabled="ventanaDeTag(t, campo.clave) >= AJUSTE_MAXIMO"
                          :aria-label="`${campo.nombre}: 1 segundo más`" @click="ajustarTag(t.id, campo.clave, 1)">+</button>
                </div>
                <span class="small text-muted">Dura {{ formatearTiempo(limitesDeTag(t, video.duracion).duracion) }}</span>
              </div>
              <!-- Valoración: decisión, árbitros y datos de la jugada (para todos: salen en las estadísticas) -->
              <div class="d-flex align-items-center gap-2 flex-wrap mt-2">
                <button type="button" class="btn btn-sm btn-outline-dark fw-bold" :aria-label="`Valorar ${t.titulo}`" @click="valorando = t">
                  <i class="bi bi-clipboard-check" aria-hidden="true"></i> Valorar
                </button>
                <span v-if="t.decision" class="estado-pill" :class="DECISIONES[t.decision].clase">{{ DECISIONES[t.decision].etiqueta }}</span>
                <span v-if="arbitroDeJugada(t.jugada, t.arbitros)" class="small text-muted">Decidió {{ arbitroDeJugada(t.jugada, t.arbitros) }}</span>
                <span v-else-if="!t.decision" class="small text-muted">Sin valorar</span>
              </div>
            </div>
            </li>
          </ul>

          <div v-if="sesion.tags.length" class="row g-2 mt-1">
          <!-- Descargar: para todos (cada árbitro se lleva sus clips para analizarlos) -->
          <div class="col-12">
          <div class="d-flex flex-column gap-2 border-top pt-3">
            <div v-if="recortando" class="d-flex align-items-center gap-2 small fw-semibold" role="status">
              <span class="spinner-border spinner-border-sm" aria-hidden="true"></span> {{ progreso }}
            </div>
            <button type="button" class="btn btn-dark fw-bold w-100" :disabled="!clipsDescargables.length || !video.url || recortando" @click="descargarClips(clipsDescargables)">
              <i class="bi bi-file-earmark-zip" aria-hidden="true"></i> Descargar {{ clipsDescargables.length === 1 ? 'el clip' : `los ${clipsDescargables.length} clips` }} (ZIP)
            </button>
            <span v-if="!video.url" class="small text-muted">Cargá el video del partido para descargar los clips.</span>
            <span v-else class="small text-muted">Se recortan en tu dispositivo, sin subir el video. La primera vez descarga la herramienta de recorte (unos 30 MB).</span>
          </div>
          </div>

          <!-- Estadísticas del partido en PDF: salen de todos los tags, no hace falta el video -->
          <div class="col-12">
          <div class="d-flex flex-column gap-2 border-top pt-3">
            <button type="button" class="btn btn-outline-dark fw-bold w-100" :disabled="generandoPdf" @click="descargarEstadisticas">
              <span v-if="generandoPdf" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
              <i v-else class="bi bi-file-earmark-pdf" aria-hidden="true"></i> Estadísticas del partido (PDF)
            </button>
            <span v-if="tagsSinSincronizar.length" class="small text-muted">
              {{ tagsSinSincronizar.length === 1 ? 'Un tag no tiene' : `${tagsSinSincronizar.length} tags no tienen` }} minuto: sincronizá el video para que figure.
            </span>
          </div>
          </div>

          <div v-if="puedePublicar" class="col-12">
          <div class="d-flex flex-column gap-2 border-top pt-3">
            <span class="small text-muted">
              {{ seleccionados.length }} para publicar ·
              {{ publicaAutorizado ? 'salen autorizados' : 'quedan pendientes hasta que los autorice el coordinador general' }}
            </span>
            <button type="button" class="btn btn-danger rounded-pill fw-bold w-100" :disabled="!seleccionados.length" @click="abrirPublicar">
              <i class="bi bi-broadcast" aria-hidden="true"></i> Publicar en AAAB TV
            </button>
          </div>
          </div>
          </div>
          <p v-if="sesion.tags.length && !puedePublicar" class="small text-muted border-top pt-2 mt-3 mb-0">
            <i class="bi bi-info-circle" aria-hidden="true"></i> Valorá cada situación para que salga en tus estadísticas. Publicar en AAAB TV es solo para coordinadores y observadores.
          </p>
        </section>
      </aside>
    </div>
    </template>

    <!-- ============ VALORAR UN TAG ============ -->
    <ValorarTag :tag="valorando" :momento="valorando ? momentoTexto(valorando) : ''" :arbitros-partido="sesion.arbitros" @cerrar="valorando = null" @guardar="guardarValoracion" />

    <!-- ============ CAMBIAR LA SITUACIÓN DE UN TAG ============ -->
    <CambiarSituacion :mostrar="!!cambiandoSituacion" :actual="cambiandoSituacion || undefined" :botones="botones"
                      :aviso="cambiandoSituacion?.publicado ? avisoTagPublicado : ''"
                      @cerrar="cambiandoSituacion = null" @elegir="elegirSituacion" />

    <!-- ============ PUBLICAR ============ -->
    <!-- Publicar en AAAB TV: datos del partido, canales y cada clip -->
    <PublicarClips :mostrar="mostrarPublicar" :clips="seleccionados" :camaras="camarasSincronizadas"
                   @cerrar="mostrarPublicar = false" @publicado="emit('publicado')" />
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { fechaDMA } from '@/utils/fechas'
import { crearZip, descargarBlob } from '@/utils/zip'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import {
  useAaabTv, VENTANA_SEGUNDOS, colorTag, formatearTiempo, limitesDeTag, ventanaDeTag, AJUSTE_MINIMO, AJUSTE_MAXIMO,
  slug, nombreArchivoClip
} from '@/composables/useAaabTv'
import { useRecorteClips } from '@/composables/useRecorteClips'
import { usePdfEstadisticas } from '@/composables/usePdfEstadisticas'
import { estadisticasDeTags, arbitroDeJugada, DECISIONES } from '@/utils/aaabTv'
import { auth } from '@/api/auth'
import { recordarDisponible, claveVideo, elegirConSelector, recordar, consultarRecordado, abrirRecordado } from '@/composables/useVideosRecordados'
import { useCuadrosPorSegundo } from '@/composables/useCuadrosPorSegundo'
import { AAAB_TV_CON_SERVIDOR, AAAB_TV_CAMBIAR_SITUACION } from '@/api/aaabTvEventos'
import CamarasPartido from '@/components/panel-arbitro/aaab-tv/CamarasPartido.vue'
import LineaTiempoPistas from '@/components/panel-arbitro/aaab-tv/LineaTiempoPistas.vue'
import PublicarClips from '@/components/panel-arbitro/aaab-tv/PublicarClips.vue'
import ValorarTag from '@/components/panel-arbitro/aaab-tv/ValorarTag.vue'
import CambiarSituacion from '@/components/panel-arbitro/aaab-tv/CambiarSituacion.vue'
import SelectorArbitros from '@/components/SelectorArbitros.vue'

// Revisar evento: abrir un evento guardado, cargar el video, sincronizar, revisar y publicar los clips.
// El marcado en vivo está en EnVivoPantallaCompleta.vue
const emit = defineEmits(['publicado'])
const toast = inject('toast')
const notificar = inject('notificar')

const {
  botones, sesion, video, archivoCamara, tagsOrdenados, tagsSinSincronizar,
  cargarVideo, soltarVideo, archivoDelVideo, borrarTag, moverTag, ajustarTag, cambiarSituacionTag, puedePublicar,
  sincronizar, publicaAutorizado, fijarArbitrosPartido,
  eventos, cargandoEventos, cargarEventos, hayCambiosSinGuardar, guardarEvento, abrirEvento, borrarEvento
} = useAaabTv()

const { recortando, progreso, recortar } = useRecorteClips()

// ─── Estadísticas del partido (PDF) ──────────────────────────
const { generando: generandoPdf, descargarPdfEstadisticas } = usePdfEstadisticas()
const nombreDelUsuario = () => {
  const u = auth.getUser() || {}
  return [u.nombre, u.apellido].filter(Boolean).join(' ') || u.usuario || ''
}
const descargarEstadisticas = async () => {
  const res = await descargarPdfEstadisticas({
    partido: sesion.partido.trim(),
    fecha: sesion.fecha,
    observador: nombreDelUsuario(),
    estadisticas: estadisticasDeTags(sesion.tags, sesion.sincronizacion)
  })
  if (!res.ok) toast({ tipo: 'danger', titulo: 'No se pudo generar el PDF', mensaje: res.message })
}

// ─── Árbitros del partido ─────────────────────────────────────
// Al cambiarlos, los toman los clips sin árbitros o con los anteriores del partido (no los cambiados a mano)
const arbitrosPartido = computed({
  get: () => sesion.arbitros,
  set: (lista) => {
    const cambiados = fijarArbitrosPartido(lista)
    if (cambiados && lista.length) {
      toast({ tipo: 'success', titulo: 'Árbitros del partido', mensaje: `${cambiados === 1 ? 'Un clip los tomó' : `${cambiados} clips los tomaron`}. Guardá el evento para no perder el cambio.` })
    }
  }
})

const VELOCIDADES = [0.25, 0.5, 1, 2]
// Cuadro a cuadro: se detectan los cuadros por segundo del video mientras se reproduce (30 hasta saberlo)
const { duracionCuadro, observar: observarCuadros } = useCuadrosPorSegundo()
const CAMPOS_AJUSTE = [
  { clave: 'antes', nombre: 'Antes' },
  { clave: 'despues', nombre: 'Después' }
]

// Tag cuyo inicio y fin se está ajustando (uno a la vez)
const ajustando = ref(null)
// Tag que se está valorando en el modal (decisión, árbitros y datos de la jugada)
const valorando = ref(null)
const momentoTexto = (t) => (t.segundo !== null
  ? `${formatearTiempo(limitesDeTag(t, video.duracion).inicio)} – ${formatearTiempo(limitesDeTag(t, video.duracion).fin)}`
  : `En vivo ${formatearTiempo(t.segundoReloj)}`)
const guardarValoracion = (datos) => {
  Object.assign(valorando.value, datos)
  valorando.value = null
}
// Tag cuya situación se está corrigiendo (se tocó un botón por otro)
const cambiandoSituacion = ref(null)
const avisoTagPublicado = AAAB_TV_CAMBIAR_SITUACION
  ? 'Este clip ya está publicado: acá cambia el evento. El clip publicado se cambia desde AAAB TV, en tus publicados.'
  : 'Este clip ya está publicado: acá cambia solo el evento, el clip publicado sigue igual.'
const elegirSituacion = (boton) => {
  const tag = cambiandoSituacion.value
  const anterior = tag.nombre
  cambiarSituacionTag(tag.id, boton)
  cambiandoSituacion.value = null
  toast({ tipo: 'success', titulo: 'Situación cambiada', mensaje: `“${anterior}” pasó a “${boton.nombre}”. Guardá el evento para no perder el cambio.` })
}
// El navegador no pudo leer el video elegido (formato no compatible)
const formatoNoCompatible = ref(false)
// Las que se publican: sincronizadas y con su archivo elegido
const camarasSincronizadas = computed(() => sesion.camaras.filter(c => c.desfase !== null && archivoCamara(c.id)))

// Resumen del evento: cuántas veces se marcó cada situación, de más a menos
const resumenEvento = computed(() => {
  const cuentas = new Map()
  sesion.tags.forEach(t => cuentas.set(t.nombre, (cuentas.get(t.nombre) || 0) + 1))
  return [...cuentas].map(([nombre, cantidad]) => ({ nombre, cantidad })).sort((a, b) => b.cantidad - a.cantidad)
})
const maximoResumen = computed(() => Math.max(1, ...resumenEvento.value.map(r => r.cantidad)))
// Los clips ubicados en el video (se pueden ver, descargar y publicar)
const clipsDescargables = computed(() => tagsOrdenados.value.filter(t => t.segundo !== null))

// ─── Video ──────────────────────────────────────────────────
const videoRef = ref(null)
const inputVideo = ref(null)
const tiempoActual = ref(0)
const reproduciendo = ref(false)
const velocidad = ref(1)
const finPrevia = ref(null)

// Carga un archivo como video del evento (devuelve false si no es un video)
const usarArchivoVideo = (archivo) => {
  if (!archivo) return false
  if (!archivo.type.startsWith('video/')) {
    toast({ tipo: 'warning', titulo: 'Archivo no válido', mensaje: 'Elegí un archivo de video (MP4).' })
    return false
  }
  formatoNoCompatible.value = false
  cargarVideo(archivo)
  tiempoActual.value = 0
  videoRecordado.value = null
  return true
}

// Selector común (celular y navegadores sin la API de archivos)
const elegirVideo = (e) => {
  const archivo = e.target.files?.[0]
  e.target.value = ''
  usarArchivoVideo(archivo)
}

// ─── Video recordado (Chrome y Edge de computadora): el evento recuerda su video ───
const videoRecordado = ref(null)   // { nombre, listo } del recordado, mientras no esté cargado
const abriendoVideo = ref(false)
const claveDelVideo = computed(() => (sesion.idEvento ? claveVideo(sesion.idEvento) : null))

const abrirSelectorVideo = async () => {
  if (!recordarDisponible || !claveDelVideo.value) {
    inputVideo.value?.click()
    return
  }
  try {
    const elegido = await elegirConSelector()
    if (elegido && usarArchivoVideo(elegido.archivo)) await recordar(claveDelVideo.value, elegido.referencia)
  } catch {
    inputVideo.value?.click()
  }
}

const abrirVideoRecordado = async () => {
  abriendoVideo.value = true
  try {
    const archivo = await abrirRecordado(claveDelVideo.value)
    if (archivo) usarArchivoVideo(archivo)
    else {
      videoRecordado.value = await consultarRecordado(claveDelVideo.value)
      toast({ tipo: 'warning', titulo: 'No se pudo abrir el video', mensaje: 'Puede que se haya movido o borrado, o que no hayas dado permiso. Elegilo de nuevo.' })
    }
  } finally {
    abriendoVideo.value = false
  }
}

// Al abrir un evento: si el video cargado es de otro evento se saca, y se busca el recordado de este
// (si el navegador ya tiene permiso se abre solo; si no, queda el botón "Abrir …")
watch(claveDelVideo, async (clave) => {
  // Video elegido antes de que el evento tuviera id (se acaba de guardar): pasa a ser de este evento
  if (video.url && !video.idEvento) video.idEvento = sesion.idEvento
  else if (video.url && video.idEvento !== sesion.idEvento) soltarVideo()
  videoRecordado.value = null
  if (!clave || video.url) return
  const recordado = await consultarRecordado(clave)
  if (clave !== claveDelVideo.value || video.url) return
  if (recordado?.listo) {
    const archivo = await abrirRecordado(clave, { pedirPermiso: false })
    if (archivo && clave === claveDelVideo.value && !video.url && usarArchivoVideo(archivo)) return
  }
  videoRecordado.value = recordado
}, { immediate: true })

const alCargarMetadatos = () => {
  video.duracion = Math.floor(videoRef.value?.duration || 0)
  // Hay archivos que se abren pero el navegador no puede decodificar: sin duración ni imagen
  formatoNoCompatible.value = !video.duracion || !videoRef.value?.videoWidth
  if (videoRef.value) videoRef.value.playbackRate = velocidad.value
  observarCuadros(videoRef.value)
}

const pasoCuadro = (sentido) => {
  const v = videoRef.value
  if (!v) return
  v.pause()
  finPrevia.value = null
  v.currentTime = Math.min(Math.max(0, v.currentTime + sentido * duracionCuadro.value), v.duration || 0)
}

const alAvanzarVideo = () => {
  const v = videoRef.value
  if (!v) return
  tiempoActual.value = v.currentTime
  // Al ver un clip, se corta solo al llegar al final de la ventana
  if (finPrevia.value !== null && v.currentTime >= finPrevia.value) {
    v.pause()
    finPrevia.value = null
  }
}

const alternarReproduccion = () => {
  const v = videoRef.value
  if (!v) return
  if (v.paused) v.play().catch(() => {})
  else { v.pause(); finPrevia.value = null }
}

const mover = (segundos) => {
  const v = videoRef.value
  if (!v) return
  finPrevia.value = null
  v.currentTime = Math.min(Math.max(0, v.currentTime + segundos), v.duration || 0)
}

const cambiarVelocidad = (v) => {
  velocidad.value = v
  if (videoRef.value) videoRef.value.playbackRate = v
}

const porcentaje = (segundo) => (video.duracion ? Math.min(100, Math.max(0, (segundo / video.duracion) * 100)) : 0)

// ─── Mover el tiempo con el mouse ────────────────────────────
// Arrastrar sobre la barra lleva el video a ese punto mientras se mueve (se pausa para ver cada cuadro).
// Con Shift el arrastre va 10 veces más lento: cada píxel mueve una décima de lo normal, para afinar el momento
const FACTOR_LENTO = 0.1
const arrastreLinea = ref(null)
const acotarTiempo = (segundo) => Math.min(Math.max(0, segundo), videoRef.value?.duration || video.duracion || 0)

const empezarArrastreLinea = (e) => {
  const v = videoRef.value
  if (!v || !video.duracion || e.button > 0) return
  e.preventDefault()
  e.currentTarget.setPointerCapture?.(e.pointerId)
  v.pause()
  finPrevia.value = null
  const caja = e.currentTarget.getBoundingClientRect()
  arrastreLinea.value = { x: e.clientX, segundo: 0, segundosPorPixel: video.duracion / caja.width }
  // Sin Shift, el toque lleva directo a ese punto; con Shift, se arranca desde donde está
  if (!e.shiftKey) v.currentTime = acotarTiempo(((e.clientX - caja.left) / caja.width) * video.duracion)
  arrastreLinea.value.segundo = v.currentTime
}

const moverArrastreLinea = (e) => {
  const a = arrastreLinea.value
  const v = videoRef.value
  if (!a || !v) return
  const factor = e.shiftKey ? FACTOR_LENTO : 1
  a.segundo = acotarTiempo(a.segundo + (e.clientX - a.x) * a.segundosPorPixel * factor)
  a.x = e.clientX
  v.currentTime = a.segundo
}

const terminarArrastreLinea = (e) => {
  if (!arrastreLinea.value) return
  e.currentTarget.releasePointerCapture?.(e.pointerId)
  arrastreLinea.value = null
}

// Rueda del mouse: cuadro a cuadro (con Shift, de a 1 s)
const moverConRueda = (e) => {
  if (!videoRef.value || e.ctrlKey) return
  const delta = e.deltaY || e.deltaX
  if (!delta) return
  const sentido = delta > 0 ? 1 : -1
  if (e.shiftKey) mover(sentido)
  else pasoCuadro(sentido)
}
// Sobre el video la rueda mueve el tiempo (la página se sigue desplazando con la rueda fuera del video)
const alGirarRuedaVideo = (e) => {
  if (e.ctrlKey) return
  e.preventDefault()
  moverConRueda(e)
}

const marcasLinea = computed(() =>
  sesion.tags.filter(t => t.segundo !== null && video.duracion).map(t => {
    const { inicio, fin } = limitesDeTag(t, video.duracion)
    return {
      id: t.id,
      titulo: `${numerosClip.value[t.id]}. ${t.titulo} · ${formatearTiempo(inicio)} – ${formatearTiempo(fin)}`,
      estilo: { left: porcentaje(inicio) + '%', width: Math.max(0.6, porcentaje(fin) - porcentaje(inicio)) + '%', background: colorTag(t.color).solido }
    }
  })
)

// Desde la línea de tiempo: lleva el video a ese segundo
const irAlSegundo = (segundo) => {
  const v = videoRef.value
  if (!v) return
  finPrevia.value = null
  v.currentTime = segundo
}

const verClip = (t) => {
  const v = videoRef.value
  if (!v) return
  const { inicio, fin } = limitesDeTag(t, video.duracion)
  idClipElegido.value = t.id
  tiempoActual.value = inicio
  v.currentTime = inicio
  finPrevia.value = fin
  v.play().catch(() => {})
}

// ─── Clip que se está viendo: une la línea de tiempo con la lista de clips ───
// Es el clip en el que está el cabezal (si se superponen, el último que se tocó o el de momento más cercano).
// Se resalta en las dos líneas de tiempo y en la lista, que se desplaza hasta él
const idClipElegido = ref(null)
// Número de cada clip ubicado en el video (el mismo que en la línea de tiempo y en el nombre del archivo)
const numerosClip = computed(() => Object.fromEntries(clipsDescargables.value.map((t, i) => [t.id, i + 1])))
const idClipActivo = computed(() => {
  if (!video.url || !video.duracion) return null
  const ahora = tiempoActual.value
  const debajo = clipsDescargables.value.filter(t => {
    const { inicio, fin } = limitesDeTag(t, video.duracion)
    return ahora >= inicio && ahora <= fin
  })
  if (!debajo.length) return null
  if (debajo.some(t => t.id === idClipElegido.value)) return idClipElegido.value
  return debajo.reduce((a, b) => (Math.abs(b.segundo - ahora) < Math.abs(a.segundo - ahora) ? b : a)).id
})

// La lista solo se desplaza por dentro (en escritorio); en el celular queda debajo del video y no se mueve la página.
// Si se está escribiendo en un clip, no se mueve
const listaClips = ref(null)
watch(idClipActivo, async (id) => {
  if (!id) return
  await nextTick()
  const lista = listaClips.value
  if (!lista || lista.scrollHeight <= lista.clientHeight || lista.contains(document.activeElement)) return
  const item = lista.querySelector(`[data-clip="${id}"]`)
  if (!item) return
  const arriba = item.offsetTop - lista.offsetTop
  const abajo = arriba + item.offsetHeight
  if (arriba < lista.scrollTop || abajo > lista.scrollTop + lista.clientHeight) {
    lista.scrollTo({ top: Math.max(0, arriba - 8), behavior: 'smooth' })
  }
})

// ─── Estado del evento ──────────────────────────────────────
// En qué paso está el evento abierto: marcar → sincronizar → revisar y publicar
const ETAPAS = {
  sincronizar: { texto: 'Falta sincronizar con el video', clase: 'estado-ambar', icono: 'bi-link-45deg' },
  sinVideo: { texto: 'Cargá el video para ver los clips', clase: 'estado-gris', icono: 'bi-camera-video' },
  listo: { texto: 'Listo para revisar y publicar', clase: 'estado-verde', icono: 'bi-check2-circle' }
}
const etapa = computed(() => {
  if (!sesion.tags.length) return null
  if (tagsSinSincronizar.value.length) return ETAPAS.sincronizar
  return video.url ? ETAPAS.listo : ETAPAS.sinVideo
})
// En Mis eventos no hay video cargado: se mira solo si falta sincronizar
const estadoEvento = (ev) => (ev.tagsSinSincronizar
  ? ETAPAS.sincronizar
  : { ...ETAPAS.listo, texto: 'Listo para revisar' })

// ─── Sincronización con el video ──────────────────────────
const syncManual = ref('')
const errorSync = ref('')

const aplicarSincronizacion = (segundo) => {
  sincronizar(segundo)
  errorSync.value = ''
  toast({ tipo: 'success', titulo: 'Tags sincronizados', mensaje: `El en vivo arranca en el ${formatearTiempo(segundo)} del video.` })
}

const sincronizarAca = () => aplicarSincronizacion(tiempoActual.value)

const sincronizarManual = () => {
  const m = String(syncManual.value).trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/)
  if (!m) {
    errorSync.value = 'Escribilo como minutos:segundos, por ejemplo 02:35.'
    return
  }
  const segundos = Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3])
  if (video.duracion && segundos > video.duracion) {
    errorSync.value = 'Ese momento es posterior al final del video.'
    return
  }
  aplicarSincronizacion(segundos)
}

// ─── Eventos guardados ──────────────────────────────────────
// Revisar: mostrando la lista de eventos para elegir otro (con uno ya abierto)
const eligiendoEvento = ref(false)
// Hay un evento abierto o tags sin guardar en pantalla
const haySesion = computed(() => sesion.tags.length > 0 || !!sesion.idEvento)
// Tags marcados en vivo: son los que se ubican en el video al sincronizar
const tagsEnVivo = computed(() => sesion.tags.filter(t => t.origen === 'vivo'))
const guardandoEvento = ref(false)
const errorEventos = ref('')
const eventoOcupado = ref(null)   // id del evento que se está abriendo o borrando


const fechaGuardado = (iso) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
}

const recargarEventos = async () => {
  errorEventos.value = ''
  const res = await cargarEventos()
  if (!res?.ok) errorEventos.value = res?.message || 'No se pudieron cargar tus eventos.'
}

// Se recarga cada vez que se abre: con servidor puede haber eventos guardados desde otro dispositivo
const cambiarEvento = () => {
  eligiendoEvento.value = true
  recargarEventos()
}

const guardarEventoActual = async () => {
  if (!sesion.partido.trim()) {
    toast({ tipo: 'warning', titulo: 'Falta el partido', mensaje: 'Escribí el nombre del partido para poder encontrar el evento después.' })
    document.getElementById('tv-partido')?.focus()
    return
  }
  guardandoEvento.value = true
  try {
    const res = await guardarEvento()
    if (!res?.ok) throw new Error(res?.message)
    const n = res.payload.tags.length
    toast({ tipo: 'success', titulo: 'Evento guardado', mensaje: `“${res.payload.partido}” quedó guardado con ${n} ${n === 1 ? 'tag' : 'tags'}. Abrilo en “Revisar evento” para cargar el video.` })
  } catch (e) {
    toast({ tipo: 'danger', titulo: 'No se pudo guardar', mensaje: `${e.message || 'Intentá de nuevo.'} Tus tags siguen en pantalla.` })
  } finally {
    guardandoEvento.value = false
  }
}

const abrirEventoElegido = async (ev) => {
  eventoOcupado.value = ev.id
  try {
    const res = await abrirEvento(ev.id)
    if (!res.ok) throw new Error(res.message)
    eligiendoEvento.value = false
    const evento = res.payload
    const sinSincronizar = evento.tags.filter(t => t.segundo === null).length
    toast({
      tipo: 'success',
      titulo: 'Evento abierto',
      mensaje: sinSincronizar
        ? `Cargá el video del partido y sincronizalo para ubicar ${sinSincronizar === 1 ? 'el tag marcado' : `los ${sinSincronizar} tags marcados`} en vivo.`
        : `${evento.partido}: ${evento.tags.length} ${evento.tags.length === 1 ? 'tag' : 'tags'}. Cargá el video para ver y descargar los clips.`
    })
  } catch (e) {
    toast({ tipo: 'danger', titulo: 'No se pudo abrir', mensaje: e.message || 'Intentá de nuevo.' })
  } finally {
    eventoOcupado.value = null
  }
}

const pedirAbrirEvento = (ev) => {
  if (!hayCambiosSinGuardar.value) return abrirEventoElegido(ev)
  notificar({
    tipo: 'danger',
    titulo: 'Tags sin guardar',
    mensaje: 'La sesión que tenés abierta tiene tags sin guardar. Si abrís otro evento, se pierden.',
    alConfirmar: () => abrirEventoElegido(ev)
  })
}

const pedirBorrarEvento = (ev) => {
  notificar({
    tipo: 'danger',
    titulo: 'Borrar evento',
    mensaje: `Se borra “${ev.partido || 'Partido sin nombre'}” de Mis eventos. Si lo tenés abierto, los tags siguen en pantalla.`,
    alConfirmar: async () => {
      eventoOcupado.value = ev.id
      const res = await borrarEvento(ev.id)
      eventoOcupado.value = null
      if (!res?.ok) toast({ tipo: 'danger', titulo: 'No se pudo borrar', mensaje: res?.message || 'Intentá de nuevo.' })
    }
  })
}

// ─── Descargar clips (para todos) ───────────────────────────

const nombreClip = (t, numero) => nombreArchivoClip(numero, t.titulo || t.nombre, limitesDeTag(t, video.duracion).inicio)

const descargarClips = async (lista) => {
  const archivo = archivoDelVideo()
  if (!archivo || !video.url) {
    toast({ tipo: 'warning', titulo: 'Falta el video', mensaje: 'Cargá el video del partido para descargar los clips.' })
    return
  }
  const clips = lista.map(t => {
    const { inicio, duracion } = limitesDeTag(t, video.duracion)
    const numero = clipsDescargables.value.findIndex(c => c.id === t.id) + 1
    return { nombre: nombreClip(t, numero), inicio, duracion }
  })
  try {
    const recortes = await recortar(archivo, clips)
    if (recortes.length === 1) {
      descargarBlob(new Blob([recortes[0].datos], { type: archivo.type || 'video/mp4' }), recortes[0].nombre)
    } else {
      descargarBlob(crearZip(recortes), `aaab-tv-${slug(sesion.partido) || 'clips'}-${sesion.fecha || 'sin-fecha'}.zip`)
    }
  } catch (e) {
    console.error('Recorte de clips:', e)
    toast({ tipo: 'danger', titulo: 'No se pudieron descargar los clips', mensaje: 'Revisá tu conexión (la primera vez se descarga la herramienta de recorte) e intentá de nuevo.' })
  }
}

// ─── Publicar ───────────────────────────────────────────────
// Los seleccionados que se pueden publicar: ubicados en el video y todavía sin publicar
const seleccionados = computed(() => tagsOrdenados.value.filter(t => t.seleccionado && !t.publicado && t.segundo !== null))
const mostrarPublicar = ref(false)

const abrirPublicar = () => {
  if (!video.url) {
    toast({ tipo: 'warning', titulo: 'Falta el video', mensaje: 'Cargá el video del partido para poder publicar los clips.' })
    return
  }
  mostrarPublicar.value = true
}

// ─── Teclado: controles del video ───
const alPresionarTecla = (e) => {
  const destino = e.target
  if (mostrarPublicar.value || e.ctrlKey || e.metaKey || e.altKey) return
  if (destino.closest?.('input, textarea, select, [contenteditable="true"]')) return

  if (e.code === 'Space' && videoRef.value) {
    if (destino === videoRef.value) return
    e.preventDefault()
    alternarReproduccion()
    return
  }
  // Flechas: de a 5 s; con Shift, de a 1 s
  if (e.key === 'ArrowLeft' && videoRef.value) { e.preventDefault(); mover(e.shiftKey ? -1 : -5); return }
  if (e.key === 'ArrowRight' && videoRef.value) { e.preventDefault(); mover(e.shiftKey ? 1 : 5); return }
  // Cuadro a cuadro: coma atrás, punto adelante
  if (e.key === ',' && videoRef.value) { e.preventDefault(); pasoCuadro(-1); return }
  if (e.key === '.' && videoRef.value) { e.preventDefault(); pasoCuadro(1) }
}

onMounted(() => {
  window.addEventListener('keydown', alPresionarTecla)
  // Revisar: la lista de eventos se trae al entrar (con servidor puede haber eventos de otro dispositivo)
  recargarEventos()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', alPresionarTecla)
})
</script>

<style scoped>
.min-w-0 { min-width: 0; }
/* Situación del tag: se toca para cambiarla */
.boton-situacion { cursor: pointer; }
.boton-situacion .bi { font-size: 0.65em; opacity: 0.7; }
.boton-situacion:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 2px; }
/* Video */
.zona-video-vacia {
  text-align: center;
  padding: 36px 16px;
  border: 2px dashed var(--o-borde, #cbd5e1);
  border-radius: 12px;
  background: var(--o-superficie, #f8fafc);
}
.zona-video-vacia > .bi { font-size: 2.5rem; color: var(--o-rojo-texto, #dc2626); }

.marco-video {
  position: relative;
  background: #000;
  border-radius: 12px;
  overflow: hidden;
}
.marco-video video { display: block; width: 100%; max-height: 62vh; background: #000; }

.aviso-previa {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  padding: 6px 14px;
  border-radius: 50rem;
  color: #fff;
  font-size: 0.8rem;
  font-weight: 800;
  white-space: nowrap;
  pointer-events: none;
}
.aviso-previa { top: 12px; background: rgba(15, 23, 42, 0.85); }

.linea-tiempo {
  position: relative;
  height: 26px;
  border-radius: 8px;
  background: var(--o-chip, #e2e8f0);
  cursor: pointer;
  overflow: hidden;
}
.linea-tiempo { touch-action: none; user-select: none; }
.linea-tiempo.arrastrando { cursor: ew-resize; }
.linea-tiempo:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 2px; }
.marca-clip {
  position: absolute;
  top: 5px;
  bottom: 5px;
  border-radius: 4px;
  opacity: 0.85;
  pointer-events: none;
}
/* El clip que se está viendo: más alto y con borde, igual que en la lista */
.marca-clip.activa { top: 1px; bottom: 1px; opacity: 1; box-shadow: 0 0 0 2px var(--o-texto, #0f172a); z-index: 1; }
.cabezal {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #0f172a;
  transform: translateX(-1px);
}
.tiempo {
  font-variant-numeric: tabular-nums;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--o-texto, #0f172a);
  padding: 0 6px;
}

.input-tiempo { width: 80px; text-align: center; }

/* Clips del evento al costado: en escritorio quedan fijos y la lista scrollea por dentro */
@media (min-width: 1200px) {
  .lista-clips { position: sticky; top: 12px; }
  .clips { max-height: 55vh; overflow-y: auto; padding-right: 2px; }
}

/* Clips */
/* Borde izquierdo con el color del tag (variable: border-light-subtle y el atajo border-left pisaban el color en línea) */
.clip { border-left: 4px solid var(--color-tag) !important; }
.clip.publicado { background: var(--o-superficie, #f8fafc); opacity: 0.8; }
/* El clip que se está viendo en el video (el mismo resaltado en la línea de tiempo) */
.clip.activo { box-shadow: 0 0 0 2px var(--color-tag), 0 4px 12px rgba(15, 23, 42, 0.15) !important; opacity: 1; }
.numero-clip {
  min-width: 1.6rem;
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--color-tag);
  color: #fff;
  font-size: 0.72rem;
  font-weight: 800;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.tiempo-clip { font-size: 0.8rem; font-weight: 700; color: var(--o-texto-medio, #475569); margin-top: 4px; font-variant-numeric: tabular-nums; }
.ajuste-clip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
}
.etiqueta-ajuste { min-width: 52px; color: var(--o-texto-medio, #475569); }
.valor-ajuste { min-width: 36px; text-align: center; font-weight: 800; font-variant-numeric: tabular-nums; }
.resumen-evento { display: flex; flex-direction: column; gap: 4px; }
.fila-resumen { display: grid; grid-template-columns: minmax(0, 7rem) 1fr 2rem; align-items: center; gap: 8px; font-size: 0.75rem; }
.nombre-resumen { color: var(--o-texto-medio, #475569); font-weight: 600; }
.pista-resumen { height: 8px; border-radius: 4px; background: var(--o-chip, #e2e8f0); overflow: hidden; }
.barra-resumen { display: block; height: 100%; border-radius: 0 4px 4px 0; background: var(--o-texto-medio, #475569); }
.cantidad-resumen { text-align: right; font-weight: 800; color: var(--o-texto, #0f172a); font-variant-numeric: tabular-nums; }

.min-w-0 { min-width: 0; }
</style>
