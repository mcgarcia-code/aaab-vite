<template>
  <!-- Las columnas se arman según el lugar que tiene la pantalla (va dentro de los paneles árbitro y admin, con menú lateral) -->
  <div class="analisis">
    <!-- Selector del video (Revisar evento) -->
    <input ref="inputVideo" type="file" accept="video/*" class="d-none" aria-hidden="true" tabindex="-1" @change="elegirVideo">

    <!-- ============ REVISAR: elegir el evento guardado ============ -->
    <section v-if="(eligiendoEvento || !haySesion)" class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mb-3">
      <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3 pb-2 border-bottom border-2 border-danger">
        <h6 class="fw-bold m-0 text-dark text-uppercase d-flex align-items-center gap-2">
          <i class="bi bi-folder2-open text-danger fs-5" aria-hidden="true"></i> Elegí un evento
        </h6>
        <div class="d-flex flex-wrap gap-2">
          <button v-if="eventosFiltrados.length > 1" type="button" class="btn btn-sm btn-light border fw-bold" @click="unificando = true">
            <i class="bi bi-intersect" aria-hidden="true"></i> Unificar eventos
          </button>
          <button v-if="haySesion" type="button" class="btn btn-sm btn-light border fw-bold" @click="eligiendoEvento = false">
            <i class="bi bi-arrow-left" aria-hidden="true"></i> Volver al evento abierto
          </button>
        </div>
      </div>
      <p class="small text-muted mb-3">
        Los partidos que marcaste en vivo y guardaste. Abrí uno, cargá el video y sincronizalo para ver, ajustar y {{ puedePublicar ? 'publicar' : 'descargar' }} los clips.
        <template v-if="AAAB_TV_CON_SERVIDOR">Los ves desde cualquier dispositivo en el que entres con tu usuario.</template>
        <template v-else>Por ahora quedan guardados en este dispositivo.</template>
        Si marcaste cada tiempo por separado, unificalos para tener las estadísticas del partido completo.
      </p>

      <!-- Se abre siempre en el mes y año actual -->
      <div v-if="eventos.length && !errorEventos" class="d-flex flex-wrap align-items-end gap-2 mb-3">
        <div>
          <label for="eventos-mes" class="form-label small fw-bold mb-1">Mes</label>
          <select id="eventos-mes" v-model="periodoEventos.mes" class="form-select form-select-sm">
            <option value="">Todo el año</option>
            <option v-for="(m, i) in MESES" :key="m" :value="String(i + 1).padStart(2, '0')">{{ m }}</option>
          </select>
        </div>
        <div>
          <label for="eventos-anio" class="form-label small fw-bold mb-1">Año</label>
          <select id="eventos-anio" v-model="periodoEventos.anio" class="form-select form-select-sm">
            <option v-for="a in aniosEventos" :key="a" :value="a">{{ a }}</option>
          </select>
        </div>
        <span class="small text-muted pb-1" role="status">{{ eventosFiltrados.length }} de {{ eventos.length }} {{ eventos.length === 1 ? 'evento' : 'eventos' }}</span>
      </div>

      <EstadoCargando v-if="cargandoEventos && !eventos.length" texto="Cargando tus eventos" />

      <div v-else-if="errorEventos" class="text-center py-3">
        <p class="small text-danger fw-semibold mb-2">{{ errorEventos }}</p>
        <button type="button" class="btn btn-sm btn-light border fw-bold" @click="recargarEventos">Reintentar</button>
      </div>

      <EstadoVacio v-else-if="!eventos.length" icono="bi-folder2" titulo="Todavía no guardaste eventos" mensaje="Marcá un tiempo en la pestaña En vivo: al tocar “Finalizar” se guarda acá." />

      <EstadoVacio v-else-if="!eventosFiltrados.length" icono="bi-calendar3" :titulo="`No tenés eventos en ${textoPeriodo}`" mensaje="Elegí otro mes o año para ver los anteriores.">
        <button v-if="periodoEventos.mes" type="button" class="btn btn-sm btn-light border fw-bold mt-2" @click="periodoEventos.mes = ''">Ver todo {{ periodoEventos.anio }}</button>
      </EstadoVacio>

      <ul v-else class="list-unstyled row g-2 m-0">
        <li v-for="ev in eventosFiltrados" :key="ev.id" class="col-12 col-md-6 col-xxl-4">
          <div class="card card-body shadow-sm border-light-subtle rounded-3 py-2 px-3 h-100" :class="{ 'border-danger border-2': ev.id === sesion.idEvento }">
            <!-- El nombre ocupa todo el ancho (hasta dos renglones); abajo, el estado y los datos a la izquierda y los botones a la derecha -->
            <div class="fw-bold nombre-evento" :title="ev.partido || undefined">{{ ev.partido || 'Partido sin nombre' }}</div>
            <div class="d-flex align-items-end gap-2 flex-grow-1">
            <div class="flex-grow-1 min-w-0">
              <span class="estado-pill estado-evento mt-1" :class="estadoEvento(ev).clase">
                <i :class="['bi', estadoEvento(ev).icono]" aria-hidden="true"></i> {{ estadoEvento(ev).texto }}
              </span>
              <div class="small text-muted mt-1">
                {{ fechaArg(ev.fecha) }} · {{ ev.cantidadTags }} {{ ev.cantidadTags === 1 ? 'clip' : 'clips' }}
              </div>
              <div class="small text-muted">Guardado el {{ fechaGuardado(ev.guardadoEl) }}</div>
            </div>
            <div class="d-flex gap-1 flex-shrink-0">
              <button type="button" class="btn btn-sm btn-danger rounded-pill fw-bold" :disabled="!!eventoOcupado" @click="ev.id === sesion.idEvento ? (eligiendoEvento = false) : pedirAbrirEvento(ev)">
                <span v-if="eventoOcupado === ev.id" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                {{ ev.id === sesion.idEvento ? 'Continuar' : 'Abrir' }}
              </button>
              <button type="button" class="btn btn-sm btn-light border text-danger" :disabled="!!eventoOcupado" :aria-label="`Borrar evento ${ev.partido}`" title="Borrar" @click="pedirBorrarEvento(ev)">
                <i class="bi bi-trash3" aria-hidden="true"></i>
              </button>
            </div>
            </div>
          </div>
        </li>
      </ul>
    </section>

    <template v-if="haySesion && !eligiendoEvento">
    <!-- ============ ENCABEZADO DEL EVENTO: una línea + los pasos ============ -->
    <section class="card shadow-sm border-light-subtle rounded-3 mb-3 encabezado-evento" aria-label="Evento abierto">
      <div class="d-flex flex-wrap align-items-center gap-2 gap-lg-3 px-3 py-2">
        <button type="button" class="btn btn-link btn-sm p-0 fw-semibold text-decoration-none" @click="cambiarEvento">
          <i class="bi bi-chevron-left" aria-hidden="true"></i> Mis eventos
        </button>
        <div class="vr d-none d-md-block"></div>
        <!-- Partido y fecha: se editan acá mismo -->
        <div class="min-w-0 me-auto me-lg-0 datos-evento">
          <input id="tv-partido" v-model="sesion.partido" type="text" maxlength="80" class="form-control form-control-sm fw-bold input-plano titulo-evento"
                 placeholder="Nombre del partido" aria-label="Partido">
          <div class="d-flex flex-wrap align-items-center gap-1 small text-muted">
            <input id="tv-fecha" v-model="sesion.fecha" type="date" class="form-control form-control-sm input-plano input-fecha" aria-label="Fecha">
            <span v-if="esUnificado" class="estado-pill estado-azul text-nowrap"><i class="bi bi-intersect" aria-hidden="true"></i> Partido completo</span>
            <span class="text-nowrap">· {{ sesion.tags.length }} {{ sesion.tags.length === 1 ? 'clip' : 'clips' }} · {{ hayUnidos ? `${cantidadValorados} de ${situaciones.length} situaciones valoradas` : `${cantidadValorados} valorados` }}</span>
          </div>
        </div>
        <!-- Árbitros del partido: se eligen una vez y cada clip arranca con ellos al valorarlo -->
        <div class="d-flex align-items-center gap-1 flex-wrap">
          <span class="small fw-bold text-muted text-uppercase">Árbitros</span>
          <span v-for="a in sesion.arbitros" :key="a.id" class="badge rounded-pill text-bg-dark fw-semibold">{{ a.nombre }}</span>
          <span v-if="!sesion.arbitros.length" class="small text-muted">sin elegir</span>
          <ElegirArbitrosFlotante id="tv-arbitros-partido" v-model="arbitrosPartido" class="ms-1" :texto="sesion.arbitros.length ? 'Cambiar' : 'Elegir'"
                                  titulo="Árbitros del partido" ayuda="Cada clip los toma al valorarlo; si en una jugada fue otro, lo cambiás en ese clip." />
        </div>
        <div class="ms-lg-auto d-flex align-items-center gap-2">
          <span v-if="hayCambiosSinGuardar" class="small fw-semibold text-warning-emphasis"><i class="bi bi-exclamation-circle" aria-hidden="true"></i> Sin guardar</span>
          <span v-else-if="sesion.idEvento" class="small fw-semibold text-success"><i class="bi bi-check2" aria-hidden="true"></i> Guardado</span>
          <button v-if="hayCambiosSinGuardar || !sesion.idEvento" type="button" class="btn btn-sm btn-outline-dark rounded-pill fw-bold" :disabled="!sesion.tags.length || guardandoEvento" @click="guardarEventoActual">
            <span v-if="guardandoEvento" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
            Guardar
          </button>
        </div>
      </div>

      <!-- Pasos: preparar → revisar y valorar → descargar y publicar -->
      <nav class="pasos border-top" aria-label="Pasos del evento">
        <button v-for="p in PASOS" :key="p.numero" type="button" class="paso" :class="{ actual: paso === p.numero, hecho: p.numero === 1 && preparado && paso !== 1 }"
                :aria-current="paso === p.numero ? 'step' : undefined" @click="paso = p.numero">
          <span class="circulo" aria-hidden="true">
            <i v-if="p.numero === 1 && preparado && paso !== 1" class="bi bi-check-lg"></i>
            <template v-else>{{ p.numero }}</template>
          </span>
          {{ p.nombre }}
          <span v-if="p.numero === 1 && sesion.sincronizacion !== null && paso !== 1" class="d-none d-md-inline fw-normal text-muted">· arranca en {{ formatearTiempo(sesion.sincronizacion) }}</span>
        </button>
      </nav>
    </section>

    <!-- Partido completo: algún tiempo cambió después de unificar -->
    <div v-if="esUnificado && desactualizados.length" class="alert alert-warning d-flex flex-wrap align-items-center gap-2 py-2 mb-3" role="alert">
      <i class="bi bi-arrow-repeat" aria-hidden="true"></i>
      <span class="small flex-grow-1">
        <strong>{{ desactualizados.length === 1 ? `Cambió el ${desactualizados[0].nombre}` : `Cambiaron ${desactualizados.map(d => d.nombre).join(', ')}` }}</strong>
        después de armar el partido completo. Actualizalo para sumar esos cambios: lo que valoraste acá no se pierde.
      </span>
      <button type="button" class="btn btn-sm btn-warning fw-bold rounded-pill" :disabled="actualizandoCompleto || hayCambiosSinGuardar" :title="hayCambiosSinGuardar ? 'Guardá primero los cambios del partido completo' : ''" @click="actualizarCompleto">
        <span v-if="actualizandoCompleto" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
        Actualizar partido completo
      </button>
    </div>

    <div class="area-revisar" :class="{ 'sin-video': paso === 3 }">
      <!-- ============ VIDEO / EN VIVO ============ -->
      <div v-show="paso !== 3" class="min-w-0">

        <!-- Video del partido: se carga después, para sincronizar y revisar los clips -->
        <section class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mb-3">
          <!-- Partido unificado: cada parte tiene su video (el del evento original, ya sincronizado) -->
          <div v-if="esUnificado && partesUnificado.length" class="d-flex flex-wrap align-items-center gap-2 mb-3">
            <span class="small fw-bold text-muted text-uppercase">Video</span>
            <div class="btn-group btn-group-sm flex-wrap" role="group" aria-label="Parte del partido que se ve">
              <button v-for="pt in partesUnificado" :key="pt.parte" type="button" class="btn fw-bold"
                      :class="parteVideo === pt.parte ? 'btn-dark' : 'btn-light border'" :aria-pressed="parteVideo === pt.parte"
                      @click="elegirParteVideo(pt.parte)">
                {{ PARTES_PARTIDO[pt.parte]?.nombre || pt.nombre }} <span class="fw-normal">· {{ cantidadPorParte[pt.parte] || 0 }}</span>
              </button>
            </div>
          </div>

          <div v-if="!video.url" class="zona-video-vacia">
            <i class="bi bi-camera-video" aria-hidden="true"></i>
            <p class="fw-bold mb-1">{{ esUnificado && parteVideo ? `Cargá el video del ${PARTES_PARTIDO[parteVideo].nombre}` : 'Cargá el video del partido' }}</p>
            <template v-if="videoRecordado">
              <p class="small text-muted mb-3">{{ esUnificado ? 'El que usaste en el evento de esa parte:' : 'El que usaste la última vez en este evento:' }}</p>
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
                {{ esUnificado ? 'El mismo video que usaste en el evento de esa parte: los clips ya quedan ubicados, sin sincronizar.' : 'Cargá el video del tiempo de este evento (MP4).' }}
                <template v-if="recordarDisponible"><br>La próxima vez que abras este evento se abre solo.</template>
              </p>
              <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="abrirSelectorVideo">
                <i class="bi bi-upload" aria-hidden="true"></i> Elegir video
              </button>
            </template>
          </div>

          <template v-else>
            <!-- Zoom: Ctrl + rueda o pellizcar; con zoom se arrastra para moverse y doble clic vuelve a 1x -->
            <div ref="marcoVideo" class="marco-video" :class="{ 'con-zoom': conZoom }" @wheel="alGirarRuedaVideo"
                 @pointerdown="alApretarZoom" @pointermove="alMoverZoom" @pointerup="alSoltarZoom" @pointercancel="alSoltarZoom" @dblclick="restablecerZoom">
              <div class="capa-zoom" :style="estiloCapa">
                <!-- Con zoom se sacan los controles del navegador (se agrandarían con la imagen): quedan los de abajo -->
                <video ref="videoRef" :src="video.url" :controls="!conZoom" playsinline preload="metadata"
                       @loadedmetadata="alCargarMetadatos" @timeupdate="alAvanzarVideo" @play="reproduciendo = true" @pause="reproduciendo = false"
                       @error="formatoNoCompatible = true"></video>
              </div>
              <span v-if="finPrevia !== null" class="aviso-previa">Viendo clip · {{ tramosPrevia.length ? 'esta parte termina' : 'termina' }} en {{ formatearTiempo(finPrevia) }}</span>
              <span v-if="conZoom" class="aviso-zoom">Zoom {{ textoZoom }} · arrastrá para moverte · doble clic vuelve</span>
            </div>

            <!-- Barra del partido: en el paso 2 la reemplaza la línea de tiempo por situación -->
            <div v-if="paso === 1 || !clipsDescargables.length" class="linea-tiempo mt-2" :class="{ arrastrando: !!arrastreLinea }" role="slider" tabindex="0" aria-label="Línea de tiempo del partido"
                 :aria-valuemin="0" :aria-valuemax="video.duracion" :aria-valuenow="Math.floor(tiempoActual)"
                 :aria-valuetext="formatearTiempo(tiempoActual)"
                 @pointerdown="empezarArrastreLinea" @pointermove="moverArrastreLinea" @pointerup="terminarArrastreLinea" @pointercancel="terminarArrastreLinea"
                 @wheel.prevent="moverConRueda">
              <span v-for="m in marcasLinea" :key="m.clave" class="marca-clip" :class="{ activa: m.id === idClipActivo }" :style="m.estilo" :title="m.titulo"></span>
              <span class="cabezal" :style="{ left: porcentaje(tiempoActual) + '%' }"></span>
            </div>

            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2">
              <div class="d-flex flex-wrap align-items-center gap-1 controles-video">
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
                <span class="tiempo">{{ formatearTiempo(tiempoActual) }}<span class="d-none d-sm-inline"> / {{ formatearTiempo(video.duracion) }}</span></span>
                <!-- Celular: zoom, velocidad y lo demás se abren con este botón, para que los controles entren en un renglón -->
                <button type="button" class="btn btn-sm d-sm-none ms-auto" :class="masControles ? 'btn-dark' : 'btn-light border'" :aria-expanded="masControles"
                        aria-label="Más controles: zoom y velocidad" @click="masControles = !masControles">
                  <template v-if="velocidad !== 1">{{ velocidad }}x</template><i v-else class="bi bi-sliders" aria-hidden="true"></i>
                </button>
              </div>
              <div class="flex-wrap align-items-center gap-1 d-sm-flex" :class="masControles ? 'd-flex' : 'd-none'">
                <div class="btn-group btn-group-sm" role="group" aria-label="Zoom del video">
                  <button type="button" class="btn btn-light border" :disabled="!conZoom" aria-label="Alejar" title="Alejar (Ctrl + rueda)" @click="alejar">
                    <i class="bi bi-zoom-out" aria-hidden="true"></i>
                  </button>
                  <button type="button" class="btn btn-light border valor-zoom" :disabled="!conZoom" title="Volver al tamaño normal" @click="restablecerZoom">{{ textoZoom }}</button>
                  <button type="button" class="btn btn-light border" :disabled="escalaZoom >= ZOOM_MAXIMO" aria-label="Acercar" title="Acercar (Ctrl + rueda)" @click="acercar">
                    <i class="bi bi-zoom-in" aria-hidden="true"></i>
                  </button>
                </div>
                <div class="btn-group btn-group-sm" role="group" aria-label="Velocidad">
                  <button v-for="v in VELOCIDADES" :key="v" type="button" class="btn" :class="velocidad === v ? 'btn-dark' : 'btn-light border'" @click="cambiarVelocidad(v)">{{ v }}x</button>
                </div>
                <button type="button" class="btn btn-sm btn-light border" title="Cambiar video" aria-label="Cambiar video" @click="abrirSelectorVideo">
                  <i class="bi bi-arrow-repeat" aria-hidden="true"></i>
                </button>
              </div>
            </div>
            <p v-if="paso === 1" class="small text-muted mt-1 mb-0 text-truncate"><i class="bi bi-file-earmark-play" aria-hidden="true"></i> {{ video.nombre }}</p>
            <p v-if="paso === 1" class="small text-muted mb-0 d-none d-md-block">
              <i class="bi bi-mouse" aria-hidden="true"></i> Arrastrá sobre la barra para mover el tiempo (con <kbd>Shift</kbd>, más lento).
              La rueda del mouse sobre el video o la barra avanza cuadro a cuadro (con <kbd>Shift</kbd>, de a 1 s).
            </p>
            <div v-if="formatoNoCompatible" class="alert alert-warning small py-2 mt-2 mb-0" role="alert">
              <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
              Este navegador no puede reproducir este video (pasa con algunos videos de iPhone o WhatsApp, en HEVC o .mov).
              Probá abrirlo desde Chrome en el celular, o convertilo a MP4 (H.264) antes de analizarlo.
            </div>

            <!-- Línea de tiempo por situación: ver, mover y ajustar cada clip -->
            <!-- En el celular no va: se navega con la lista de clips y el panel queda pegado al video -->
            <LineaTiempoPistas v-if="paso === 2 && video.duracion && clipsDescargables.length" class="d-none d-md-block" :duracion="video.duracion" :tiempo="tiempoActual"
                               :tags="clipsDescargables" :parte="parteVideo" :botones="botones" :activo="idClipActivo" :numeros="numerosClip"
                               @saltar="irAlSegundo" @ver="verClip" />
          </template>
        </section>

        <!-- Sincronizar los tags marcados en vivo con el video (el pitazo con el que se inició el en vivo) -->
        <section v-if="paso === 1 && tagsEnVivo.length && !esUnificado" class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mb-3">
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

        <!-- Paso 1 listo: a revisar -->
        <div v-if="paso === 1" class="d-flex flex-column flex-sm-row align-items-sm-center gap-2 mb-3">
          <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="!sesion.tags.length" @click="empezarARevisar">
            Empezar a revisar {{ sesion.tags.length === 1 ? 'el clip' : `los ${sesion.tags.length} clips` }} <i class="bi bi-arrow-right" aria-hidden="true"></i>
          </button>
          <span v-if="!preparado && !esUnificado" class="small text-muted">
            {{ !video.url ? 'Cargá el video y sincronizalo para ver los clips.' : 'Sincronizá el video para ubicar los clips marcados en vivo.' }}
          </span>
        </div>

        <!-- Otras cámaras del mismo partido (con la principal cargada) -->
        <CamarasPartido v-if="paso === 1 && video.url && !esUnificado" :principal="videoRef" :reproduciendo="reproduciendo"
                        :tiempo="tiempoActual" :velocidad="velocidad" />
      </div>

      <!-- ============ CLIPS DEL EVENTO (tags), al costado: revisar, ajustar, descargar y publicar ============ -->
      <aside class="min-w-0 gap-3" :class="paso === 3 ? 'aside-publicar' : 'd-flex flex-column'">
        <!-- Clip actual: se valora acá y se pasa al siguiente -->
        <div v-if="paso === 2 && clipPanel" ref="panelClip">
          <ClipActual ref="clipActual" :id-tag="clipPanel.id" :numero="numerosClip[clipPanel.id] || null"
                      :posicion="posicionPanel" :total="tagsOrdenados.length" :momento="momentoTexto(clipPanel)"
                      :hay-video="!!video.url && enVideo(clipPanel)" :arbitros-partido="sesion.arbitros" :guardando="guardandoClip" :recortando="recortando"
                      @anterior="irAClipVecino(-1)" @siguiente="guardarYSeguir" @ver="verClip(clipPanel)"
                      @cambiar-situacion="t => cambiandoSituacion = t" @descargar="descargarClips([clipPanel])" @borrar="borrarClipPanel()" @separar="separarClip(clipPanel)" />
        </div>

        <section class="card card-body shadow-sm border-light-subtle rounded-3 p-3">
          <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
            <h6 class="fw-bold m-0 small text-uppercase text-muted">Todos los clips · {{ sesion.tags.length }}</h6>
            <button v-if="paso === 3 && clipsElegibles.length" type="button" class="btn btn-link btn-sm p-0 text-decoration-none" @click="alternarTodos">
              {{ todosSeleccionados ? 'Quitar todos' : 'Elegir todos' }}
            </button>
            <span v-else-if="sesion.tags.length" class="small text-muted">{{ cantidadValorados }} de {{ situaciones.length }} {{ hayUnidos ? 'situaciones valoradas' : 'valorados' }}</span>
          </div>

          <div v-if="paso !== 2 && tagsSinSincronizar.length && !esUnificado" class="alert alert-warning small py-2 mb-2">
            {{ tagsSinSincronizar.length }} {{ tagsSinSincronizar.length === 1 ? 'clip marcado en vivo' : 'clips marcados en vivo' }} sin sincronizar con el video.
          </div>

          <EstadoVacio v-if="!sesion.tags.length" icono="bi-bookmark" titulo="Todavía no marcaste nada" :mensaje="`Cada toque genera un clip de ${VENTANA_SEGUNDOS * 2} segundos.`" />

          <!-- Índice compacto: una fila por clip; tocarla lleva el panel (y el video) a ese clip -->
          <ul v-else ref="listaClips" class="list-unstyled m-0 d-flex flex-column gap-1 clips">
            <li v-for="t in tagsOrdenados" :key="t.id" :data-clip="t.id" class="d-flex align-items-center gap-2">
              <input v-if="paso === 3" :id="'sel-' + t.id" v-model="t.seleccionado" type="checkbox" class="form-check-input m-0 flex-shrink-0"
                     :disabled="!clipsElegibles.includes(t)" :aria-label="`Elegir ${t.titulo}`">
              <button type="button" class="fila-clip" :class="{ activa: paso === 2 && t.id === clipPanel?.id, publicado: t.publicado }"
                      :style="{ '--color-tag': colorTag(t.color).solido }" :aria-current="paso === 2 && t.id === clipPanel?.id ? 'true' : undefined" @click="irAClip(t)">
                <span v-if="numerosClip[t.id]" class="numero-clip">{{ numerosClip[t.id] }}</span>
                <span v-else-if="esUnificado && PARTES_PARTIDO[t.parte]" class="numero-clip sin-numero" :title="`Del ${PARTES_PARTIDO[t.parte].nombre}`">{{ PARTES_PARTIDO[t.parte].corto }}</span>
                <span v-else class="numero-clip sin-numero" title="Sin sincronizar">–</span>
                <span class="nombre-fila text-truncate">{{ t.titulo || t.nombre }}</span>
                <!-- Segundo renglón, debajo del título: la lista es angosta también en computadora -->
                <span class="datos-fila">
                  <span v-if="esClipUnido(t)" class="estado-pill estado-azul estado-fila">Secuencia de {{ t.unidos.length }}</span>
                  <i v-if="t.comentario?.trim()" class="bi bi-chat-left-text text-muted flex-shrink-0" title="Tiene comentario" aria-label="Tiene comentario"></i>
                  <!-- Solo el ícono, para que los datos entren en un renglón -->
                  <span v-if="t.publicado" class="estado-pill estado-verde estado-fila pill-publicado" title="Publicado">
                    <i class="bi bi-broadcast" aria-hidden="true"></i><span class="visually-hidden">Publicado</span>
                  </span>
                  <span class="tiempo-fila"><template v-if="esUnificado && PARTES_PARTIDO[t.parte]">{{ PARTES_PARTIDO[t.parte].corto }}&nbsp;</template>{{ esUnificado || t.segundo === null ? formatearTiempo(t.segundoReloj) : formatearTiempo(limitesDeTag(t, video.duracion).inicio) }}</span>
                  <span v-if="t.decision" class="estado-pill estado-fila" :class="DECISIONES[t.decision].clase">{{ DECISIONES[t.decision].etiqueta }}</span>
                  <!-- Un clip unido no tiene decisión: la tiene cada una de sus situaciones -->
                  <span v-else-if="esClipUnido(t)" class="estado-fila text-muted" title="Situaciones valoradas">{{ t.unidos.length - sinValorar([t]) }}/{{ t.unidos.length }}<span class="visually-hidden"> situaciones valoradas</span></span>
                  <span v-else class="estado-fila text-muted">Sin valorar</span>
                </span>
              </button>
            </li>
          </ul>
        </section>

        <!-- Paso 3: lo que se hace con los clips -->
        <section v-if="paso === 3 && sesion.tags.length" class="card card-body shadow-sm border-light-subtle rounded-3 p-3 d-flex flex-column gap-3" :aria-label="PASOS[2].nombre">
          <!-- Unir: los clips elegidos pasan a ser uno solo en el evento -->
          <div class="d-flex flex-column gap-2 border-bottom pb-3">
            <h6 class="fw-bold m-0 small text-uppercase text-muted">Unir clips</h6>
            <span class="small text-muted">
              Tildá dos o más, también de distintos tiempos si es el partido completo: pasan a ser una secuencia, un solo clip para {{ puedePublicar ? 'publicarlo, descargarlo o subirlo a la observación' : 'verlo o descargarlo' }}. En las estadísticas cada situación cuenta por separado. Lo podés separar cuando quieras.
            </span>
            <button type="button" class="btn btn-sm btn-outline-dark fw-bold align-self-start" :disabled="elegidosDescarga.length < 2 || uniendo || recortando" @click="unirClips">
              <span v-if="uniendo" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
              <i v-else class="bi bi-collection-play" aria-hidden="true"></i>
              {{ elegidosDescarga.length < 2 ? 'Unir clips' : `Unir los ${elegidosDescarga.length} clips en uno` }}
            </button>
          </div>

          <!-- Publicar: coordinadores y observadores -->
          <div v-if="puedePublicar" class="d-flex flex-column gap-2">
            <h6 class="fw-bold m-0 small text-uppercase text-muted">Publicar en AAAB TV</h6>
            <span class="small text-muted">
              {{ seleccionados.length ? `${seleccionados.length} ${seleccionados.length === 1 ? 'clip elegido' : 'clips elegidos'}` : 'Tildá en la lista los clips a publicar' }} ·
              {{ publicaAutorizado ? 'salen autorizados' : 'quedan pendientes hasta que los autorice el coordinador general' }}
              <template v-if="esUnificado"><br>Cada parte se sube con su video (el que usaste en su evento).</template>
            </span>
            <button type="button" class="btn btn-danger rounded-pill fw-bold w-100" :disabled="!seleccionados.length" @click="abrirPublicar">
              <i class="bi bi-broadcast" aria-hidden="true"></i> Publicar {{ seleccionados.length ? `${seleccionados.length} ${seleccionados.length === 1 ? 'clip' : 'clips'}` : '' }}
            </button>
            <!-- Elegidos que ya se publicaron: si el clip se borró de AAAB TV, se puede publicar otra vez -->
            <div v-if="publicadosElegidos.length" class="alert alert-secondary small py-2 mb-0 d-flex flex-wrap align-items-center gap-2" role="status">
              <span class="flex-grow-1">
                {{ publicadosElegidos.length === 1 ? '1 clip elegido ya se publicó' : `${publicadosElegidos.length} clips elegidos ya se publicaron` }}.
                Si {{ publicadosElegidos.length === 1 ? 'lo borraste' : 'los borraste' }} de AAAB TV, podés publicar otra vez.
              </span>
              <button type="button" class="btn btn-sm btn-outline-dark fw-bold" :disabled="liberando" @click="volverAPublicar">
                <span v-if="liberando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>Volver a publicar
              </button>
            </div>
          </div>

          <!-- Descargar: para todos (cada árbitro se lleva sus clips para analizarlos) -->
          <div class="d-flex flex-column gap-2" :class="{ 'border-top pt-3': puedePublicar }">
            <h6 class="fw-bold m-0 small text-uppercase text-muted">Descargar</h6>
            <div v-if="recortando" class="d-flex align-items-center gap-2 small fw-semibold" role="status">
              <span class="spinner-border spinner-border-sm" aria-hidden="true"></span> {{ progreso }}
            </div>
            <div class="d-flex flex-wrap gap-2">
              <button type="button" class="btn btn-sm btn-dark fw-bold" :disabled="!elegidosDescarga.length || (!video.url && !esUnificado) || recortando" @click="descargarClips(elegidosDescarga)">
                <i class="bi bi-file-earmark-zip" aria-hidden="true"></i>
                {{ !elegidosDescarga.length ? 'Clips (ZIP)' : elegidosDescarga.length === 1 ? 'El clip elegido' : `Los ${elegidosDescarga.length} clips elegidos (ZIP)` }}
              </button>
              <button type="button" class="btn btn-sm btn-outline-dark fw-bold" :disabled="generandoPdf" @click="descargarEstadisticas">
                <span v-if="generandoPdf" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                <i v-else class="bi bi-file-earmark-pdf" aria-hidden="true"></i> Estadísticas (PDF)
              </button>
            </div>
            <div v-if="primeroSinValorar" class="alert alert-warning small py-2 mb-0 d-flex flex-wrap align-items-center gap-2" role="status">
              <span class="flex-grow-1">
                <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
                {{ cantidadSinValorar === 1 ? 'Queda 1 situación sin valorar' : `Quedan ${cantidadSinValorar} situaciones sin valorar` }}: no cuentan en el porcentaje de correctas del PDF ni de la observación.
              </span>
              <button type="button" class="btn btn-sm btn-outline-dark fw-bold" @click="irAClip(primeroSinValorar)">Valorar</button>
            </div>
            <span class="small text-muted">
              {{ !video.url && !esUnificado ? 'Cargá el video del partido para descargar los clips.' : !elegidosDescarga.length ? 'Tildá en la lista los clips a descargar, o “Elegir todos”.' : 'Los clips se recortan en tu dispositivo, sin subir el video.' }}
              <template v-if="esUnificado"> Cada parte se recorta de su video (el que usaste en su evento).</template>
            </span>
          </div>

          <!-- Resumen del evento: cuántas veces se marcó cada situación -->
          <div v-if="resumenEvento.length" class="border-top pt-3">
            <h6 class="fw-bold mb-2 small text-uppercase text-muted">Situaciones del partido</h6>
            <div class="resumen-evento" aria-label="Resumen del evento">
              <div v-for="r in resumenEvento" :key="r.nombre" class="fila-resumen" :title="`${r.nombre}: ${r.cantidad}`">
                <span class="nombre-resumen text-truncate">{{ r.nombre }}</span>
                <span class="pista-resumen"><span class="barra-resumen" :style="{ width: (r.cantidad / maximoResumen) * 100 + '%' }"></span></span>
                <span class="cantidad-resumen">{{ r.cantidad }}</span>
              </div>
            </div>
          </div>
          <p v-if="!puedePublicar" class="small text-muted border-top pt-2 mb-0">
            <i class="bi bi-info-circle" aria-hidden="true"></i> Valorá cada situación para que salga en tus estadísticas. Publicar en AAAB TV es solo para coordinadores y observadores.
          </p>
        </section>
      </aside>
    </div>
    </template>

    <!-- ============ CAMBIAR LA SITUACIÓN DE UN TAG ============ -->
    <UnificarEventos :mostrar="unificando" :eventos="eventosFiltrados" @cerrar="unificando = false" @unificado="unificando = false" />

    <CambiarSituacion :mostrar="!!cambiandoSituacion" :actual="cambiandoSituacion || undefined" :botones="botones"
                      :aviso="cambiandoSituacion?.publicado ? avisoTagPublicado : ''"
                      @cerrar="cambiandoSituacion = null" @elegir="elegirSituacion" />

    <!-- ============ PUBLICAR ============ -->
    <!-- Publicar en AAAB TV: datos del partido, canales y cada clip -->
    <PublicarClips :mostrar="mostrarPublicar" :clips="seleccionados" :camaras="esUnificado ? [] : camarasSincronizadas"
                   :videos-por-parte="esUnificado ? videosPorParte : null"
                   @cerrar="mostrarPublicar = false" @publicado="emit('publicado')" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, inject, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { fechaArg, MESES } from '@/utils/fechas'
import { conAnioActual } from '@/utils/anios'
import { hoyISO } from '@/utils/solicitudesInstitucionales'
import { crearZip, descargarBlob } from '@/utils/zip'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import {
  useAaabTv, VENTANA_SEGUNDOS, colorTag, formatearTiempo, limitesDeTag, faltaSancionEscrita,
  slug, nombreArchivoClip, tramosDeTag, textoTramos, corteDeTag, esClipUnido, errorUnion, situacionesDe, mesDeEvento, eventosDelPeriodo
} from '@/composables/useAaabTv'
import { useRecorteClips } from '@/composables/useRecorteClips'
import { usePdfEstadisticas } from '@/composables/usePdfEstadisticas'
import { estadisticasDeTags, DECISIONES, MODO_UNIFICADO, PARTES_PARTIDO, ordenDeParte, numerosDeClips, sinValorar } from '@/utils/aaabTv'
import { auth } from '@/api/auth'
import { recordarDisponible, claveVideo, elegirConSelector, recordar, consultarRecordado, abrirRecordado } from '@/composables/useVideosRecordados'
import { useCuadrosPorSegundo } from '@/composables/useCuadrosPorSegundo'
import { useZoomVideo, ZOOM_MAXIMO } from '@/composables/useZoomVideo'
import { AAAB_TV_CON_SERVIDOR, AAAB_TV_CAMBIAR_SITUACION } from '@/api/aaabTvEventos'
import CamarasPartido from '@/components/panel-arbitro/aaab-tv/CamarasPartido.vue'
import LineaTiempoPistas from '@/components/panel-arbitro/aaab-tv/LineaTiempoPistas.vue'
import PublicarClips from '@/components/panel-arbitro/aaab-tv/PublicarClips.vue'
import ClipActual from '@/components/panel-arbitro/aaab-tv/ClipActual.vue'
import CambiarSituacion from '@/components/panel-arbitro/aaab-tv/CambiarSituacion.vue'
import UnificarEventos from '@/components/panel-arbitro/aaab-tv/UnificarEventos.vue'
import ElegirArbitrosFlotante from '@/components/panel-arbitro/aaab-tv/ElegirArbitrosFlotante.vue'

// Revisar evento: abrir un evento guardado, cargar el video, sincronizar, revisar y publicar los clips.
// El marcado en vivo está en EnVivoPantallaCompleta.vue
const emit = defineEmits(['publicado'])
const toast = inject('toast')
const notificar = inject('notificar')

const {
  botones, sesion, video, archivoCamara, tagsOrdenados, tagsSinSincronizar,
  cargarVideo, soltarVideo, archivoDelVideo, borrarTag, unirTagsEvento, separarTag, cambiarSituacionTag, puedePublicar,
  sincronizar, publicaAutorizado, fijarArbitrosPartido,
  eventos, cargandoEventos, cargarEventos, hayCambiosSinGuardar, guardarEvento, abrirEvento, borrarEvento, liberarPublicados,
  tiemposDesactualizados, actualizarPartidoCompleto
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
    estadisticas: estadisticasDeTags(sesion.tags, sesion.sincronizacion),
    // La misma numeración que la lista de clips y los archivos descargados
    numeros: numerosClip.value
  })
  if (!res.ok) toast({ tipo: 'danger', titulo: 'No se pudo generar el PDF', mensaje: res.message })
}

// Clips sin decisión: avisan antes del PDF (no cuentan en el porcentaje de correctas)
const cantidadSinValorar = computed(() => sinValorar(sesion.tags))
const primeroSinValorar = computed(() => tagsOrdenados.value.find(t => sinValorar([t])) || null)

// ─── Partido completo desactualizado ──────────────────────────
// Al abrir un partido completo se mira si algún tiempo cambió desde que se unificó
const desactualizados = ref([])
const actualizandoCompleto = ref(false)
watch(() => sesion.idEvento, async () => {
  desactualizados.value = []
  if (sesion.modo === MODO_UNIFICADO) desactualizados.value = await tiemposDesactualizados()
}, { immediate: true })
const actualizarCompleto = async () => {
  actualizandoCompleto.value = true
  try {
    const res = await actualizarPartidoCompleto()
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo actualizar', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    desactualizados.value = []
    const { agregados, quitados } = res.payload
    const cambios = [agregados && `${agregados} ${agregados === 1 ? 'clip nuevo' : 'clips nuevos'}`, quitados && `${quitados} ${quitados === 1 ? 'clip quitado' : 'clips quitados'}`].filter(Boolean)
    toast({ tipo: 'success', titulo: 'Partido completo actualizado', mensaje: cambios.length ? `${cambios.join(' y ')}. Lo valorado se mantuvo.` : 'Se actualizaron los momentos y recortes de los clips.' })
  } finally {
    actualizandoCompleto.value = false
  }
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
const momentoTexto = (t) => {
  if (esUnificado.value) {
    if (esClipUnido(t)) return t.unidos.map(s => `${PARTES_PARTIDO[s.parte]?.corto || ''} ${formatearTiempo(s.segundoReloj)}`.trim()).join(' + ')
    const parte = PARTES_PARTIDO[t.parte]?.corto
    return `Minuto ${formatearTiempo(t.segundoReloj)}${parte ? ` · ${parte}` : ''}`
  }
  return t.segundo !== null
    ? textoTramos(t, video.duracion)
    : `En vivo ${formatearTiempo(t.segundoReloj)}`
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
  situacionesDe(sesion.tags).forEach(t => cuentas.set(t.nombre, (cuentas.get(t.nombre) || 0) + 1))
  return [...cuentas].map(([nombre, cantidad]) => ({ nombre, cantidad })).sort((a, b) => b.cantidad - a.cantidad)
})
const maximoResumen = computed(() => Math.max(1, ...resumenEvento.value.map(r => r.cantidad)))
// ─── Partido unificado: cada parte se ve con su video ─────────
// Los clips guardan su lugar en el video de su parte (el del evento original): se elige qué parte ver
// y se abre el video que se usó en ese evento, sin volver a sincronizar
const esUnificado = computed(() => sesion.modo === MODO_UNIFICADO)
const partesUnificado = computed(() => (esUnificado.value && Array.isArray(sesion.reloj.partes)
  ? [...sesion.reloj.partes].sort((a, b) => ordenDeParte(a.parte) - ordenDeParte(b.parte))
  : []))
const cantidadPorParte = computed(() => {
  const cuentas = {}
  sesion.tags.forEach(t => { if (t.parte) cuentas[t.parte] = (cuentas[t.parte] || 0) + 1 })
  return cuentas
})
const parteVideo = ref(null)
// Al abrir un evento unificado arranca por la primera parte con clips ubicados
watch(() => sesion.idEvento, () => {
  const conVideo = partesUnificado.value.find(pt => sesion.tags.some(t => t.parte === pt.parte && t.segundo !== null))
  parteVideo.value = esUnificado.value ? (conVideo || partesUnificado.value[0])?.parte ?? null : null
}, { immediate: true })
// El clip está en el video cargado (en un unificado, solo los de la parte que se está viendo)
// Un clip unido puede tener tramos de más de una parte
const enVideo = (t) => !!t && t.segundo !== null && t.segundo !== undefined &&
  (!esUnificado.value || situacionesDe([t]).some(s => s.parte === parteVideo.value))
const tramosEnVideo = (t) => tramosDeTag(t, video.duracion).filter(x => !esUnificado.value || x.parte === parteVideo.value)
// Archivos de video de cada parte abiertos en esta sesión (para descargar clips de varias partes juntos)
let archivosPartes = {}
watch(() => sesion.idEvento, () => { archivosPartes = {} })
// Clip que se pidió ver mientras se cambiaba al video de su parte: se reproduce cuando el video carga
const clipPendiente = ref(null)
const elegirParteVideo = (parte) => {
  if (parte === parteVideo.value) return
  finPrevia.value = null
  tramoPendiente = null
  clipPendiente.value = null
  parteVideo.value = parte
}

// Los clips ubicados en el video (se pueden ver, descargar y publicar)
const clipsDescargables = computed(() => tagsOrdenados.value.filter(enVideo))

// ─── Video ──────────────────────────────────────────────────
const videoRef = ref(null)
// Zoom del video para ver una jugada de cerca
const marcoVideo = ref(null)
const {
  escala: escalaZoom, conZoom, estiloCapa, acercar, alejar, restablecer: restablecerZoom, alGirarRueda,
  alApretar: alApretarZoom, alMover: alMoverZoom, alSoltar: alSoltarZoom
} = useZoomVideo(marcoVideo)
const textoZoom = computed(() => `${Math.round(escalaZoom.value * 10) / 10}x`)
// Otro video: vuelve a 1x
watch(() => video.url, () => restablecerZoom())
const inputVideo = ref(null)
const tiempoActual = ref(0)
const reproduciendo = ref(false)
const velocidad = ref(1)
// Celular: muestra zoom, velocidad y cambiar video
const masControles = ref(false)
const finPrevia = ref(null)
// Clip unido: las partes que faltan ver después de la actual
const tramosPrevia = ref([])
// Tramo que se reproduce cuando cargue el video de su parte
let tramoPendiente = null
// Reproduce un tramo; si es de otra parte del partido completo, primero pasa al video de esa parte
const reproducirTramo = (tramo) => {
  const v = videoRef.value
  if (esUnificado.value && tramo.parte !== parteVideo.value) {
    v?.pause()
    finPrevia.value = null
    tramoPendiente = tramo
    parteVideo.value = tramo.parte
    return
  }
  if (!v) return
  tiempoActual.value = tramo.inicio
  v.currentTime = tramo.inicio
  finPrevia.value = video.duracion ? Math.min(tramo.fin, video.duracion) : tramo.fin
  v.play().catch(() => {})
}

// Carga un archivo como video del evento (devuelve false si no es un video)
const usarArchivoVideo = (archivo) => {
  if (!archivo) return false
  if (!archivo.type.startsWith('video/')) {
    toast({ tipo: 'warning', titulo: 'Archivo no válido', mensaje: 'Elegí un archivo de video (MP4).' })
    return false
  }
  formatoNoCompatible.value = false
  cargarVideo(archivo, esUnificado.value ? parteVideo.value : null)
  if (esUnificado.value && parteVideo.value) archivosPartes[parteVideo.value] = archivo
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
// En un unificado, la del evento original de la parte que se ve (así se abre el mismo video, ya sincronizado)
const claveDelVideo = computed(() => {
  if (!sesion.idEvento) return null
  if (!esUnificado.value) return claveVideo(sesion.idEvento)
  const origen = partesUnificado.value.find(pt => pt.parte === parteVideo.value)
  return origen?.idEvento ? claveVideo(origen.idEvento) : null
})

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
  else if (video.url && (video.idEvento !== sesion.idEvento || (video.parte ?? null) !== parteVideo.value)) soltarVideo()
  videoRecordado.value = null
  if (!clave || video.url) return
  // Partido completo: el video de esta parte ya se eligió en esta sesión
  if (esUnificado.value && archivosPartes[parteVideo.value]) {
    usarArchivoVideo(archivosPartes[parteVideo.value])
    return
  }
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
  // Se había tocado un clip de esta parte: ahora que cargó su video, se reproduce
  const pendiente = sesion.tags.find(t => t.id === clipPendiente.value)
  clipPendiente.value = null
  const tramo = tramoPendiente
  tramoPendiente = null
  if (formatoNoCompatible.value) return
  if (pendiente && enVideo(pendiente)) verClip(pendiente)
  else if (tramo && tramo.parte === parteVideo.value) reproducirTramo(tramo)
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
    const siguiente = tramosPrevia.value.shift()
    if (siguiente) {
      reproducirTramo(siguiente)
      return
    }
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
// Ctrl + rueda (o pellizco del touchpad) hace zoom; la rueda sola, cuadro a cuadro
const alGirarRuedaVideo = (e) => {
  if (alGirarRueda(e)) return
  e.preventDefault()
  moverConRueda(e)
}

const marcasLinea = computed(() =>
  sesion.tags.filter(t => enVideo(t) && video.duracion).flatMap(t => tramosEnVideo(t).map(({ inicio, fin }, i) => {
    return {
      id: t.id,
      clave: `${t.id}-${i}`,
      titulo: `${numerosClip.value[t.id]}. ${t.titulo} · ${formatearTiempo(inicio)} – ${formatearTiempo(fin)}`,
      estilo: { left: porcentaje(inicio) + '%', width: Math.max(0.6, porcentaje(fin) - porcentaje(inicio)) + '%', background: colorTag(t.color).solido }
    }
  }))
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
  const [primero, ...resto] = tramosDeTag(t, esUnificado.value ? 0 : video.duracion)
  tramosPrevia.value = resto
  tramoPendiente = null
  idClipElegido.value = t.id
  idClipPanel.value = t.id
  reproducirTramo(primero)
}

// Partido completo: si el clip del panel no tiene nada en el video que se ve (al unir, separar o borrar), pasa al suyo
const verVideoDelClip = (t) => {
  if (esUnificado.value && t?.parte && t.segundo !== null && !enVideo(t)) elegirParteVideo(t.parte)
}

// ─── Clip que se está viendo: une la línea de tiempo con la lista de clips ───
// Es el clip en el que está el cabezal (si se superponen, el último que se tocó o el de momento más cercano).
// Se resalta en las dos líneas de tiempo y en la lista, que se desplaza hasta él
const idClipElegido = ref(null)
// Número de cada clip ubicado en el video (el mismo que en la línea de tiempo y en el nombre del archivo).
// En el partido completo, del 1 al último en orden de partido (todas las partes)
const numerosClip = computed(() => numerosDeClips(sesion.tags))
const idClipActivo = computed(() => {
  if (!video.url || !video.duracion) return null
  const ahora = tiempoActual.value
  const debajo = clipsDescargables.value.filter(t => {
    return tramosEnVideo(t).some(({ inicio, fin }) => ahora >= inicio && ahora <= fin)
  })
  if (!debajo.length) return null
  if (debajo.some(t => t.id === idClipElegido.value)) return idClipElegido.value
  return debajo.reduce((a, b) => (Math.abs(b.segundo - ahora) < Math.abs(a.segundo - ahora) ? b : a)).id
})

// ─── Pasos: 1 preparar (video, sincronización y árbitros), 2 revisar y valorar, 3 descargar y publicar ───
// El paso 3 dice "publicar" solo a quien puede publicar (coordinadores y observadores)
const PASOS = computed(() => [
  { numero: 1, nombre: 'Preparar' },
  { numero: 2, nombre: 'Revisar y valorar' },
  { numero: 3, nombre: puedePublicar.value ? 'Descargar y publicar' : 'Descargar' }
])
// Preparado: hay video y todos los clips están ubicados en él
const preparado = computed(() => !!video.url && !tagsSinSincronizar.value.length)
// Al abrir un evento arranca en Preparar, salvo que ya esté todo listo
const paso = ref(1)
// Un partido unificado no se sincroniza (cada parte usa la sincronización de su evento): se abre en Revisar
watch(() => sesion.idEvento, () => { paso.value = preparado.value || esUnificado.value ? 2 : 1 }, { immediate: true })
// Evento ya sincronizado: cuando se abre su video (el recordado se abre solo) pasa directo a revisar
watch(() => video.url, (url, antes) => {
  if (url && !antes && paso.value === 1 && preparado.value && sesion.huellaGuardada && !hayCambiosSinGuardar.value) paso.value = 2
})
const empezarARevisar = () => {
  paso.value = 2
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ─── Panel del clip actual ──────────────────────────────────
// El clip que se revisa en el panel: el que se eligió (lista, línea de tiempo, anterior/siguiente) o, si no, el primero.
// Cuando el cabezal entra en otro clip (al tocar la línea de tiempo o al reproducir), el panel lo sigue,
// salvo que se esté escribiendo en el panel
const idClipPanel = ref(null)
const panelClip = ref(null)
const clipActual = ref(null)
const guardandoClip = ref(false)
const clipPanel = computed(() => tagsOrdenados.value.find(t => t.id === idClipPanel.value) || tagsOrdenados.value[0] || null)
watch(() => clipPanel.value?.id, () => verVideoDelClip(clipPanel.value))
const posicionPanel = computed(() => tagsOrdenados.value.findIndex(t => t.id === clipPanel.value?.id) + 1)
// Las situaciones del partido (las de un clip unido se cuentan por separado)
const situaciones = computed(() => situacionesDe(sesion.tags))
const hayUnidos = computed(() => sesion.tags.some(esClipUnido))
const cantidadValorados = computed(() => situaciones.value.filter(t => t.decision).length)

watch(idClipActivo, (id) => {
  if (!id || id === idClipPanel.value) return
  if (panelClip.value?.contains(document.activeElement) && document.activeElement?.matches('input, select, textarea')) return
  idClipPanel.value = id
})

// Lleva el panel a un clip y, si está en el video, lo reproduce (desde los otros pasos, pasa a revisar)
const irAClip = (t) => {
  paso.value = 2
  idClipPanel.value = t.id
  // Unificado: un clip de otra parte cambia al video de esa parte y se reproduce cuando carga
  if (esUnificado.value && t.parte && t.parte !== parteVideo.value && t.segundo !== null) {
    finPrevia.value = null
    tramoPendiente = null
    parteVideo.value = t.parte
    clipPendiente.value = t.id
    return
  }
  if (video.url && enVideo(t)) verClip(t)
}
const irAClipVecino = (paso) => {
  const destino = tagsOrdenados.value[posicionPanel.value - 1 + paso]
  if (destino) irAClip(destino)
}

// "Guardar y siguiente": guarda el evento (si hay cambios) y pasa al próximo clip
const guardarYSeguir = async ({ guardar }) => {
  if (guardar) {
    if (clipPanel.value && situacionesDe([clipPanel.value]).some(t => faltaSancionEscrita(t.jugada))) {
      toast({ tipo: 'warning', titulo: 'Falta la sanción', mensaje: 'Elegiste "Otra": escribí cuál fue antes de seguir.' })
      return
    }
    if (hayCambiosSinGuardar.value) {
      if (!sesion.partido.trim()) {
        toast({ tipo: 'warning', titulo: 'Falta el partido', mensaje: 'Escribí el nombre del partido para poder guardar el evento.' })
        document.getElementById('tv-partido')?.focus()
        return
      }
      guardandoClip.value = true
      try {
        const res = await guardarEvento()
        if (!res?.ok) throw new Error(res?.message)
      } catch (e) {
        toast({ tipo: 'danger', titulo: 'No se pudo guardar', mensaje: `${e.message || 'Intentá de nuevo.'} Tus cambios siguen en pantalla.` })
        return
      } finally {
        guardandoClip.value = false
      }
    }
  }
  irAClipVecino(1)
}

// Al borrar el clip del panel, el panel pasa al siguiente (o al anterior si era el último)
const borrarClipPanel = (confirmado = false) => {
  const actual = clipPanel.value
  if (!actual) return
  if (esClipUnido(actual) && !confirmado) {
    notificar({
      tipo: 'danger',
      titulo: 'Borrar clip unido',
      mensaje: `Se borran también los ${actual.unidos.length} clips que lo forman. Si solo querés deshacer la unión, tocá “Separar”.`,
      alConfirmar: () => borrarClipPanel(true)
    })
    return
  }
  const vecino = tagsOrdenados.value[posicionPanel.value] || tagsOrdenados.value[posicionPanel.value - 2] || null
  borrarTag(actual.id)
  idClipPanel.value = vecino?.id ?? null
}

// La lista solo se desplaza por dentro (en escritorio); en el celular queda debajo del video y no se mueve la página.
// Si se está escribiendo en un clip, no se mueve
const listaClips = ref(null)
watch(() => clipPanel.value?.id, async (id) => {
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
// En Mis eventos no hay video cargado: se mira solo si falta sincronizar. El unificado es para las estadísticas
const UNIFICADO = { texto: 'Partido completo', clase: 'estado-azul', icono: 'bi-intersect' }
const estadoEvento = (ev) => {
  if (ev.modo === MODO_UNIFICADO) return UNIFICADO
  return ev.tagsSinSincronizar ? ETAPAS.sincronizar : { ...ETAPAS.listo, texto: 'Listo para revisar' }
}

// ─── Sincronización con el video ──────────────────────────
const syncManual = ref('')
const errorSync = ref('')

const aplicarSincronizacion = (segundo) => {
  sincronizar(segundo)
  errorSync.value = ''
  toast({ tipo: 'success', titulo: 'Clips sincronizados', mensaje: `El en vivo arranca en el ${formatearTiempo(segundo)} del video.` })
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
const unificando = ref(false)      // modal Unificar eventos

// Filtro de Mis eventos, por la fecha del partido. Cada vez que se abre la lista vuelve al mes y año actual
const mesActual = () => ({ anio: hoyISO().slice(0, 4), mes: hoyISO().slice(5, 7) })
const periodoEventos = reactive(mesActual())
const aniosEventos = computed(() => conAnioActual(eventos.value.map(ev => mesDeEvento(ev).slice(0, 4)).filter(Boolean)))
const eventosFiltrados = computed(() => eventosDelPeriodo(eventos.value, periodoEventos))
const textoPeriodo = computed(() => (periodoEventos.mes ? `${MESES[Number(periodoEventos.mes) - 1].toLowerCase()} de ${periodoEventos.anio}` : periodoEventos.anio))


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
  Object.assign(periodoEventos, mesActual())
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
    toast({ tipo: 'success', titulo: 'Evento guardado', mensaje: `“${res.payload.partido}” quedó guardado con ${n} ${n === 1 ? 'clip' : 'clips'}. Abrilo en “Revisar evento” para cargar el video.` })
  } catch (e) {
    toast({ tipo: 'danger', titulo: 'No se pudo guardar', mensaje: `${e.message || 'Intentá de nuevo.'} Tus clips siguen en pantalla.` })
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
      mensaje: evento.modo === MODO_UNIFICADO
        ? `${evento.partido}: partido completo con ${evento.tags.length} ${evento.tags.length === 1 ? 'situación' : 'situaciones'}. Valoralas, comentalas y descargá las estadísticas.`
        : sinSincronizar
        ? `Cargá el video del partido y sincronizalo para ubicar ${sinSincronizar === 1 ? 'el clip marcado' : `los ${sinSincronizar} clips marcados`} en vivo.`
        : `${evento.partido}: ${evento.tags.length} ${evento.tags.length === 1 ? 'clip' : 'clips'}. Cargá el video para ver y descargar los clips.`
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
    titulo: 'Clips sin guardar',
    mensaje: 'La sesión que tenés abierta tiene clips sin guardar. Si abrís otro evento, se pierden.',
    alConfirmar: () => abrirEventoElegido(ev)
  })
}

const pedirBorrarEvento = (ev) => {
  notificar({
    tipo: 'danger',
    titulo: 'Borrar evento',
    mensaje: `Se borra “${ev.partido || 'Partido sin nombre'}” de Mis eventos. Si lo tenés abierto, los clips siguen en pantalla.`,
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

// Partido completo: los clips de cada parte se recortan del video de esa parte (el abierto en esta sesión o
// el recordado de su evento original) y van todos juntos. Las partes sin video se avisan
const videoDeParte = async (parte) => {
  if (archivosPartes[parte]) return archivosPartes[parte]
  if (video.parte === parte && archivoDelVideo()) return archivoDelVideo()
  const origen = partesUnificado.value.find(pt => pt.parte === parte)
  const archivo = origen?.idEvento ? await abrirRecordado(claveVideo(origen.idEvento)) : null
  if (archivo) archivosPartes[parte] = archivo
  return archivo
}

// Para publicar: el video de cada parte pedida ({ parte: File }; las que no se encuentran no vienen)
const videosPorParte = async (partes) => {
  const archivos = {}
  for (const parte of partes) {
    const archivo = await videoDeParte(parte)
    if (archivo) archivos[parte] = archivo
  }
  return archivos
}

const descargarClipsPartes = async (lista) => {
  const partesDe = (tags) => [...new Set(tags.map(t => t.parte))].sort((a, b) => ordenDeParte(a) - ordenDeParte(b))
  const recortes = []
  // Un clip unido puede necesitar el video de más de una parte
  const necesarias = partesDe(situacionesDe(lista))
  const archivos = await videosPorParte(necesarias)
  const sinVideo = necesarias.filter(p => !archivos[p]).map(p => PARTES_PARTIDO[p]?.nombre || p)
  const listos = lista.filter(t => situacionesDe([t]).every(s => archivos[s.parte]))
  let tipo = 'video/mp4'
  try {
    for (const parte of partesDe(listos)) {
      const archivo = archivos[parte]
      tipo = archivo.type || tipo
      const clips = listos.filter(t => t.parte === parte).map(t => {
        return { nombre: nombreClip(t, numerosClip.value[t.id]), ...corteDeTag(t, !esClipUnido(t) && video.parte === parte ? video.duracion : 0, archivos) }
      })
      recortes.push(...await recortar(archivo, clips))
    }
  } catch (e) {
    console.error('Recorte de clips:', e)
    toast({ tipo: 'danger', titulo: 'No se pudieron descargar los clips', mensaje: 'Revisá tu conexión (la primera vez se descarga la herramienta de recorte) e intentá de nuevo.' })
    return
  }
  if (recortes.length === 1) descargarBlob(new Blob([recortes[0].datos], { type: tipo }), recortes[0].nombre)
  else if (recortes.length) descargarBlob(crearZip(recortes), `aaab-tv-${slug(sesion.partido) || 'clips'}-${sesion.fecha || 'sin-fecha'}.zip`)
  if (sinVideo.length) {
    toast({
      tipo: 'warning',
      titulo: recortes.length ? 'Faltaron algunos clips' : 'Falta el video',
      mensaje: `No se encontró el video de: ${sinVideo.join(', ')}. Elegí esa parte arriba del video, cargalo y volvé a descargar.`
    })
  }
}

const descargarClips = async (lista) => {
  if (esUnificado.value) return descargarClipsPartes(lista)
  const archivo = archivoDelVideo()
  if (!archivo || !video.url) {
    toast({ tipo: 'warning', titulo: 'Falta el video', mensaje: 'Cargá el video del partido para descargar los clips.' })
    return
  }
  const clips = lista.map(t => {
    const numero = clipsDescargables.value.findIndex(c => c.id === t.id) + 1
    return { nombre: nombreClip(t, numero), ...corteDeTag(t, video.duracion) }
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

// ─── Unir y separar clips ────────────────────────────────────
// El clip unido queda en el evento en lugar de los elegidos: se ve, se valora, se descarga, se publica y se suma
// a la observación como uno solo. Se guarda enseguida, para que la observación ya lo encuentre
const uniendo = ref(false)
const guardarUnion = async (toastOk) => {
  uniendo.value = true
  try {
    const res = await guardarEvento()
    if (!res?.ok) throw new Error(res?.message)
    toast({ tipo: 'success', ...toastOk })
  } catch (e) {
    toast({ tipo: 'warning', titulo: 'Falta guardar el evento', mensaje: `${e.message || 'No se pudo guardar.'} El cambio está en pantalla: tocá “Guardar”.` })
  } finally {
    uniendo.value = false
  }
}
const unirClips = async () => {
  const lista = [...elegidosDescarga.value]
  if (uniendo.value) return
  const error = errorUnion(lista, esUnificado.value ? 0 : video.duracion)
  if (error) {
    toast({ tipo: 'warning', titulo: 'No se pueden unir', mensaje: error })
    return
  }
  const unido = unirTagsEvento(lista)
  idClipPanel.value = unido.id
  await guardarUnion({
    titulo: 'Secuencia lista',
    mensaje: `Quedaron como un solo clip: ahora el evento tiene ${sesion.tags.length}. En las estadísticas cada situación sigue contando por separado.`
  })
}
const separarClip = (t) => {
  notificar({
    tipo: 'danger',
    titulo: 'Separar clips',
    mensaje: `Vuelven los ${t.unidos.length} clips originales, con la valoración de cada uno.${t.publicado ? ' El que ya publicaste sigue en AAAB TV.' : ''}`,
    alConfirmar: async () => {
      const originales = separarTag(t.id)
      idClipPanel.value = originales[0]?.id ?? null
      await guardarUnion({ titulo: 'Clips separados', mensaje: `Volvieron los ${originales.length} clips originales.` })
    }
  })
}

// ─── Publicar ───────────────────────────────────────────────
// Los seleccionados que se pueden publicar: ubicados en el video y todavía sin publicar
// En el partido completo, de todas las partes (cada una se publica con su video)
const seleccionados = computed(() => tagsOrdenados.value.filter(t => t.seleccionado && !t.publicado &&
  (esUnificado.value ? t.segundo !== null : enVideo(t))))
const mostrarPublicar = ref(false)
// Elegir o quitar todos de una vez. La misma selección sirve para descargar (todos los del video, también
// los publicados) y para publicar (los que todavía no se publicaron)
// En el partido completo se eligen los de todas las partes (cada una se recorta de su video)
const clipsElegibles = computed(() => (esUnificado.value ? tagsOrdenados.value.filter(t => t.segundo !== null) : clipsDescargables.value))
const elegidosDescarga = computed(() => clipsElegibles.value.filter(t => t.seleccionado))
const todosSeleccionados = computed(() => clipsElegibles.value.length > 0 && clipsElegibles.value.every(t => t.seleccionado))
const alternarTodos = () => {
  const elegir = !todosSeleccionados.value
  clipsElegibles.value.forEach(t => { t.seleccionado = elegir })
}

// Clips elegidos que figuran como publicados: vuelven a poder publicarse solo si ya no están en AAAB TV
const publicadosElegidos = computed(() => elegidosDescarga.value.filter(t => t.publicado))
const liberando = ref(false)
const volverAPublicar = async () => {
  liberando.value = true
  try {
    const res = await liberarPublicados([...publicadosElegidos.value])
    if (!res.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo comprobar', mensaje: `${res.message} Intentá de nuevo.` })
      return
    }
    const { liberados, siguen } = res.payload
    const quedan = siguen ? `${siguen === 1 ? '1 clip sigue' : `${siguen} clips siguen`} en AAAB TV: ${siguen === 1 ? 'editalo ahí o borralo antes de volver a publicarlo' : 'editalos ahí o borralos antes de volver a publicarlos'}.` : ''
    toast(liberados
      ? { tipo: 'success', titulo: 'Listo para publicar', mensaje: `${liberados === 1 ? '1 clip se puede' : `${liberados} clips se pueden`} publicar otra vez. ${quedan}`.trim() }
      : { tipo: 'warning', titulo: 'Todavía está en AAAB TV', mensaje: quedan })
  } catch (e) {
    toast({ tipo: 'danger', titulo: 'No se pudo comprobar', mensaje: e.message || 'Intentá de nuevo.' })
  } finally {
    liberando.value = false
  }
}

const abrirPublicar = () => {
  // En el partido completo cada parte usa su video (se busca al publicar)
  if (!video.url && !esUnificado.value) {
    toast({ tipo: 'warning', titulo: 'Falta el video', mensaje: 'Cargá el video del partido para poder publicar los clips.' })
    return
  }
  mostrarPublicar.value = true
}

// ─── Teclado: controles del video ───
const alPresionarTecla = (e) => {
  const destino = e.target
  if (mostrarPublicar.value || cambiandoSituacion.value || e.ctrlKey || e.metaKey || e.altKey) return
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
  // Panel del clip actual: 1 2 3 valoran, N siguiente, P anterior
  const decision = Object.keys(DECISIONES)[Number(e.key) - 1]
  if (decision && paso.value === 2 && clipPanel.value) { e.preventDefault(); clipActual.value?.elegirDecision(decision); return }
  if (e.key.toLowerCase() === 'n' && paso.value === 2 && clipPanel.value) { e.preventDefault(); irAClipVecino(1); return }
  if (e.key.toLowerCase() === 'p' && paso.value === 2 && clipPanel.value) { e.preventDefault(); irAClipVecino(-1); return }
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
/* Zoom: la capa se agranda adentro del marco; sin zoom el dedo sigue desplazando la página */
.marco-video { touch-action: pan-y; }
.marco-video.con-zoom { touch-action: none; cursor: grab; user-select: none; }
.marco-video.con-zoom:active { cursor: grabbing; }
.capa-zoom { will-change: transform; }
.aviso-zoom {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 5px 12px;
  border-radius: 50rem;
  background: rgba(15, 23, 42, 0.85);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  white-space: nowrap;
  pointer-events: none;
}
.valor-zoom { min-width: 3.2rem; font-variant-numeric: tabular-nums; }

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

/* Índice de clips: en escritorio scrollea por dentro */
@container revisar (min-width: 900px) {
  .clips { max-height: 40vh; overflow-y: auto; padding-right: 2px; }
}

/* Encabezado del evento y pasos */
/* Partido y fecha editables en el encabezado: parecen texto hasta que se tocan */
.datos-evento { flex: 1 1 16rem; max-width: 32rem; }
.input-plano { border-color: transparent; background: transparent; padding-left: 4px; padding-right: 4px; }
.input-plano:hover { border-color: var(--o-borde, #cbd5e1); }
.input-plano:focus { border-color: var(--o-borde, #cbd5e1); background: var(--o-tarjeta, #fff); }
.titulo-evento { font-size: 1rem; }
.input-fecha { width: auto; font-size: 0.8rem; color: inherit; }
.pasos { display: flex; gap: 4px; padding: 6px 10px; overflow-x: auto; }
.paso {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--o-texto-medio, #475569);
  font-size: 0.85rem;
  font-weight: 700;
  white-space: nowrap;
}
.paso:hover { background: var(--o-superficie, #f8fafc); }
.paso:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 1px; }
.paso.actual { color: var(--o-texto, #0f172a); background: var(--o-chip, #e2e8f0); }
.circulo {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.78rem;
  font-weight: 800;
  background: var(--o-chip, #e2e8f0);
}
.paso.hecho .circulo { background: #dcfce7; color: #166534; }
.paso.actual .circulo { background: #dc2626; color: #fff; }

/* Paso 3: la lista a la izquierda y lo que se hace con los clips a la derecha */
.aside-publicar { display: flex; flex-direction: column; }
@container revisar (min-width: 900px) {
  .aside-publicar { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); align-items: start; }
  .aside-publicar .clips { max-height: 70vh; }
}

/* Video y clips: una columna; con lugar, el panel del clip a un ancho fijo cómodo y el video con el resto.
   Se mide el lugar de la pantalla (no la ventana): en los paneles hay menú lateral y tarjeta */
.analisis { container: revisar / inline-size; }
.area-revisar { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; align-items: start; }
@container revisar (min-width: 900px) {
  .area-revisar { grid-template-columns: minmax(0, 1fr) 360px; }
}
@container revisar (min-width: 1200px) {
  .area-revisar { grid-template-columns: minmax(0, 1fr) 400px; }
}
.area-revisar.sin-video { grid-template-columns: minmax(0, 1fr); }

/* Índice: una fila por clip */
.fila-clip {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 4px 8px;
  border: 1px solid transparent;
  border-left: 4px solid var(--color-tag);
  border-radius: 8px;
  background: transparent;
  color: var(--o-texto, #0f172a);
  font-size: 0.82rem;
  text-align: left;
}
.fila-clip:hover { background: var(--o-superficie, #f8fafc); }
.fila-clip:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 1px; }
.fila-clip.activa { background: var(--o-chip, #e2e8f0); border-color: var(--color-tag); font-weight: 700; }
.fila-clip.publicado { opacity: 0.75; }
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
  flex-shrink: 0;
}
.numero-clip.sin-numero { background: var(--o-texto-suave, #64748b); }
.nombre-fila { flex: 1; min-width: 0; font-weight: 600; }
.tiempo-fila { font-variant-numeric: tabular-nums; color: var(--o-texto-medio, #475569); flex-shrink: 0; }
/* Gana sobre el ancho mínimo de .estado-fila (que va más abajo) */
.estado-fila.pill-publicado { min-width: 0; }
/* Fila de clip en dos renglones: el título entero arriba, los datos abajo */
.fila-clip { flex-wrap: wrap; row-gap: 4px; }
.nombre-fila { flex: 1 1 calc(100% - 2.4rem); white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere; }
.datos-fila { flex: 1 1 100%; display: flex; align-items: center; justify-content: flex-end; gap: 0.5rem; }
.estado-fila.pill-publicado { padding-left: 0.5em; padding-right: 0.5em; }
@media (max-width: 575.98px) {
  /* Controles del video en un solo renglón */
  .controles-video { width: 100%; }
  .controles-video .btn { padding-left: 0.45rem; padding-right: 0.45rem; white-space: nowrap; }
  .controles-video .btn-dark.px-3 { padding-left: 0.8rem !important; padding-right: 0.8rem !important; }
  .controles-video .tiempo { font-size: 0.8rem; white-space: nowrap; }
  /* Pasos: los tres a la vista, repartidos, con el nombre en dos renglones si hace falta */
  .pasos { overflow-x: visible; padding: 6px; }
  .paso { flex: 1 1 0; min-width: 0; flex-direction: column; gap: 2px; padding: 6px 4px; font-size: 0.75rem; white-space: normal; text-align: center; line-height: 1.15; border-radius: 12px; }
}
.estado-fila { flex-shrink: 0; font-size: 0.72rem; min-width: 4.8rem; text-align: right; }
.resumen-evento { display: flex; flex-direction: column; gap: 4px; }
.fila-resumen { display: grid; grid-template-columns: minmax(0, 7rem) 1fr 2rem; align-items: center; gap: 8px; font-size: 0.75rem; }
.nombre-resumen { color: var(--o-texto-medio, #475569); font-weight: 600; }
.pista-resumen { height: 8px; border-radius: 4px; background: var(--o-chip, #e2e8f0); overflow: hidden; }
.barra-resumen { display: block; height: 100%; border-radius: 0 4px 4px 0; background: var(--o-texto-medio, #475569); }
.cantidad-resumen { text-align: right; font-weight: 800; color: var(--o-texto, #0f172a); font-variant-numeric: tabular-nums; }

.min-w-0 { min-width: 0; }
/* Mis eventos: nombres largos en dos renglones y el estado sin pisar los botones */
.nombre-evento { line-height: 1.25; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.estado-evento { max-width: 100%; white-space: normal; text-align: left; }
</style>
