<template>
  <div>
    <p class="text-muted small mb-3">
      Elegí qué situaciones vas a marcar. Cada tag genera un clip de <strong>{{ VENTANA_SEGUNDOS }} segundos antes y {{ VENTANA_SEGUNDOS }} después</strong>;
      en "Revisar evento" podés ajustar el inicio y el fin de cada clip. En la computadora, cada botón se marca también con su tecla (0 a 9 y Q a P, en el orden de la lista).
    </p>

    <section class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mb-3">
      <header class="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-2 border-danger">
        <h6 class="fw-bold m-0 text-dark text-uppercase d-flex align-items-center gap-2"><i class="bi bi-ui-checks-grid text-danger fs-5" aria-hidden="true"></i> Mis botones</h6>
        <span class="badge rounded-pill bg-dark">{{ botones.length }}</span>
        <span v-if="estadoPanel === 'guardando'" class="small text-muted ms-auto">
          <span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Guardando...
        </span>
      </header>
      <div v-if="estadoPanel === 'error'" class="alert alert-danger small py-2 mb-3 d-flex flex-wrap align-items-center gap-2" role="alert">
        <i class="bi bi-exclamation-triangle" aria-hidden="true"></i> No se pudieron guardar los cambios del panel.
        <button type="button" class="btn btn-sm btn-danger fw-bold ms-auto" @click="guardarPanelAhora">Reintentar</button>
      </div>

      <!-- Tarjetitas: 3 por fila en celular, 4 en tablet y 5 en computadora. Tocar una la edita -->
      <ul v-if="botones.length" class="list-unstyled m-0 grilla-tarjetas">
        <li v-for="(b, i) in botones" :key="b.id">
          <button type="button" class="tarjeta-boton" :class="{ editando: editandoId === b.id }" :style="{ '--color-tag': colorTag(b.color).solido }"
                  :aria-label="`Editar ${b.nombre}${teclaDeBoton(i) ? `, tecla ${teclaDeBoton(i)}` : ''}`" :aria-pressed="editandoId === b.id" @click="empezarEdicion(b)">
            <!-- Atajo de teclado: la posición en la lista (0 a 9, Q a P) -->
            <kbd v-if="teclaDeBoton(i)" class="atajo" aria-hidden="true">{{ teclaDeBoton(i) }}</kbd>
            <span v-else class="atajo sin-atajo" aria-hidden="true" :title="`Sin tecla: solo los primeros ${TECLAS_ATAJO.length} tienen atajo`">–</span>
            <span class="nombre-tarjeta" lang="es">{{ conCortesDeSilaba(b.nombre) }}</span>
          </button>
        </li>
      </ul>
      <p v-if="botones.length" class="small text-muted mt-2 mb-0"><i class="bi bi-hand-index" aria-hidden="true"></i> Tocá un botón para editarlo o borrarlo.</p>
      <p v-else class="text-muted small m-0">Todavía no hay botones. Agregalos abajo o tocá "Restablecer botones".</p>
    </section>

    <!-- ============ ALTA / EDICIÓN ============ -->
    <form class="card card-body shadow-sm border-light-subtle rounded-3 p-3" novalidate @submit.prevent="guardarBoton">
      <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
        <h6 class="fw-bold m-0 text-dark text-uppercase d-flex align-items-center gap-2"><i :class="['bi', editandoId ? 'bi-pencil' : 'bi-plus-circle', 'text-danger', 'fs-5']" aria-hidden="true"></i> {{ editandoId ? 'Editar botón' : 'Nuevo botón' }}</h6>
      </div>
      <div class="row g-2 align-items-end">
        <div class="col-12 col-md-6">
          <label for="tv-boton-nombre" class="form-label small fw-bold">Situación</label>
          <input id="tv-boton-nombre" v-model="form.nombre" type="text" maxlength="40" class="form-control"
                 :class="{ 'is-invalid': error && !form.nombre.trim() }" placeholder="Ej: Cambio antirreglamentario">
        </div>
        <div class="col-12 col-md-6">
          <span class="form-label small fw-bold d-block">Color</span>
          <div class="d-flex flex-wrap gap-1" role="radiogroup" aria-label="Color del botón">
            <button v-for="(c, clave) in COLORES_TAG" :key="clave" type="button" class="muestra-color"
                    :class="{ elegido: form.color === clave }" :style="{ background: c.solido }"
                    role="radio" :aria-checked="form.color === clave" :aria-label="c.nombre" :title="c.nombre"
                    @click="form.color = clave"></button>
          </div>
        </div>
      </div>

      <p v-if="!editandoId" class="small text-muted mt-2 mb-0">
        <i class="bi bi-keyboard" aria-hidden="true"></i>&nbsp;
        <template v-if="teclaDeBoton(botones.length)">Se va a marcar también con la tecla <kbd class="atajo">{{ teclaDeBoton(botones.length) }}</kbd>.</template>
        <template v-else>Ya hay {{ TECLAS_ATAJO.length }} botones con tecla: este se marca solo tocándolo.</template>
      </p>
      <p v-if="error" class="text-danger small fw-semibold mt-2 mb-0" role="alert">{{ error }}</p>

      <div class="d-flex flex-wrap gap-2 mt-3">
        <button type="submit" class="btn btn-danger rounded-pill fw-bold px-4">
          <i :class="['bi', editandoId ? 'bi-check-lg' : 'bi-plus-lg']" aria-hidden="true"></i>
          {{ editandoId ? 'Guardar cambios' : 'Agregar botón' }}
        </button>
        <button v-if="editandoId" type="button" class="btn btn-light border rounded-pill px-4 fw-bold" @click="limpiarFormulario">Cancelar</button>
        <button v-if="editandoId" type="button" class="btn btn-outline-danger rounded-pill px-4 fw-bold ms-md-auto" @click="confirmarBorrado">
          <i class="bi bi-trash3" aria-hidden="true"></i> Borrar botón
        </button>
        <button v-else type="button" class="btn btn-light border rounded-pill px-4 fw-bold ms-md-auto" @click="restablecerBotones">
          <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Restablecer botones
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { reactive, ref, inject, nextTick } from 'vue'
import { useAaabTv, COLORES_TAG, VENTANA_SEGUNDOS, colorTag, TECLAS_ATAJO, teclaDeBoton } from '@/composables/useAaabTv'
import { conCortesDeSilaba } from '@/utils/texto'

const toast = inject('toast')
const notificar = inject('notificar')

const { botones, agregarBoton, editarBoton, borrarBoton, restablecerBotones, estadoPanel, guardarPanelAhora } = useAaabTv()

const formVacio = () => ({ nombre: '', color: 'rojo' })
const form = reactive(formVacio())
const editandoId = ref(null)
const error = ref('')

const limpiarFormulario = () => {
  Object.assign(form, formVacio())
  editandoId.value = null
  error.value = ''
}

// Al tocar una tarjeta: se carga en el formulario de abajo, que queda a la vista
const empezarEdicion = async (b) => {
  Object.assign(form, { nombre: b.nombre, color: b.color })
  editandoId.value = b.id
  error.value = ''
  await nextTick()
  const campo = document.getElementById('tv-boton-nombre')
  campo?.closest('form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  campo?.focus({ preventScroll: true })
}

const confirmarBorrado = () => {
  const id = editandoId.value
  const nombre = botones.value.find(b => b.id === id)?.nombre || 'este botón'
  notificar({
    tipo: 'danger',
    titulo: 'Borrar botón',
    mensaje: `Se saca “${nombre}” de tu panel. Los botones que siguen cambian de tecla.`,
    textoConfirmar: 'Borrar',
    alConfirmar: () => {
      borrarBoton(id)
      limpiarFormulario()
    }
  })
}

const guardarBoton = () => {
  if (!form.nombre.trim()) {
    error.value = 'Escribí el nombre de la situación.'
    return
  }
  if (editandoId.value) editarBoton(editandoId.value, { ...form })
  else {
    const tecla = teclaDeBoton(botones.value.length)
    agregarBoton({ ...form })
    toast({ tipo: 'success', titulo: 'Botón agregado', mensaje: tecla ? `“${form.nombre.trim()}” se marca también con la tecla ${tecla}.` : `“${form.nombre.trim()}” quedó en tu panel.` })
  }
  limpiarFormulario()
}
</script>

<style scoped>
/* Tarjetitas: 3 por fila en celular, 4 desde tablet y 5 en computadora */
.grilla-tarjetas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
@media (min-width: 768px) { .grilla-tarjetas { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; } }
@media (min-width: 1200px) { .grilla-tarjetas { grid-template-columns: repeat(5, minmax(0, 1fr)); } }

/* Cada tarjeta: franja de arriba con el color del tag, la tecla y abajo el nombre */
.tarjeta-boton {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  width: 100%;
  height: 100%;
  min-height: 56px;
  padding: 5px 7px 7px;
  text-align: left;
  background: var(--o-tarjeta, #fff);
  color: var(--o-texto, #0f172a);
  border: 1px solid var(--o-borde, #e2e8f0);
  border-top: 4px solid var(--color-tag);
  border-radius: 10px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
  transition: transform 0.08s, border-color 0.15s;
}
.tarjeta-boton:hover { border-color: var(--color-tag); border-top-color: var(--color-tag); }
.tarjeta-boton:active { transform: scale(0.97); }
.tarjeta-boton:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 2px; }
.tarjeta-boton.editando { border-color: var(--color-tag); box-shadow: 0 0 0 2px var(--color-tag); }
.nombre-tarjeta {
  font-size: 0.8rem;
  font-weight: 700;
  line-height: 1.15;
  /* Los nombres largos se cortan entre sílabas (conCortesDeSilaba), nunca por la mitad de una letra */
  overflow-wrap: break-word;
  hyphens: manual;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.muestra-color {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid var(--o-tarjeta, #fff);
  box-shadow: 0 0 0 1px #cbd5e1;
}
.muestra-color.elegido { box-shadow: 0 0 0 2px var(--o-texto, #0f172a); }
.muestra-color:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 2px; }

.min-w-0 { min-width: 0; }

/* Número de la tecla que marca el botón */
.atajo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 6px;
  background: var(--o-chip, #0f172a);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  font-family: inherit;
  flex-shrink: 0;
}
.atajo.sin-atajo { background: transparent; color: var(--o-texto-suave, #94a3b8); }
</style>
