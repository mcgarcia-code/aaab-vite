<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Usuarios del panel y sus roles · Total: {{ usuariosFiltrados.length }} usuarios · {{ cantidadActivos }} activos</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="filtros" class="d-md-none" :solo-icono-en-celular="false" @click="mostrarFiltrosMobile = !mostrarFiltrosMobile" />

            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />

            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerUsuarios" />

            <BotonHerramienta tipo="nuevo" texto="Nuevo usuario" icono="bi-person-plus" @click="abrirModalNuevo" />
          </div>
        </div>

        <!-- PANEL DE FILTROS -->
        <div :class="['bg-light p-3 border-bottom', mostrarFiltrosMobile ? 'd-block' : 'd-none d-md-block']">
          <div class="d-flex justify-content-between align-items-center d-md-none mb-3">
            <span class="small fw-bold text-dark text-uppercase">Filtrar Usuarios</span>
            <button type="button" aria-label="Cerrar filtros" title="Cerrar filtros" @click="mostrarFiltrosMobile = false" class="btn-close btn-sm"></button>
          </div>

          <div class="row g-2">
            <div class="col-12 col-md-6">
              <input aria-label="Nombre o email" v-model="filtros.busqueda" class="form-control form-control-sm shadow-none" placeholder="Nombre o email...">
            </div>
            <div class="col-6 col-md-3">
              <select aria-label="Filtrar por rol" v-model="filtros.rol" class="form-select form-select-sm shadow-none text-dark">
                <option value="">Cargo</option>
                <option v-for="r in rolesEnLista" :key="r" :value="r">{{ etiquetaRol(r) }}</option>
              </select>
            </div>
            <div class="col-6 col-md-3">
              <select aria-label="Filtrar por estado" v-model="filtros.estado" class="form-select form-select-sm shadow-none text-dark">
                <option value="">Estado</option>
                <option value="1">Activos</option>
                <option value="0">Desactivados</option>
              </select>
            </div>
            <div class="col-12 d-md-none mt-2">
              <button @click="mostrarFiltrosMobile = false" class="btn btn-danger rounded-pill w-100 btn-sm fw-bold shadow-sm py-2">Aplicar Filtros</button>
            </div>
          </div>
        </div>

        <div class="card-body p-0 p-md-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando usuarios" />

          <template v-else>
            <!-- TABLA (Solo Escritorio) -->
            <div class="d-none d-md-block table-responsive border rounded shadow-sm">
              <table class="table table-hover align-middle mb-0 texto-075">
                <thead class="table-light">
                  <tr>
                    <th class="py-3 ps-3 text-uppercase text-muted texto-075" style="width: 1px;">ID</th>
                    <th class="py-3 text-center text-uppercase text-muted texto-075">Acciones</th>
                    <th class="py-3 text-uppercase text-muted texto-075">Nombre</th>
                    <th class="py-3 text-uppercase text-muted texto-075">Usuario</th>
                    <th class="py-3 text-center text-uppercase text-muted texto-075">Cargo</th>
                    <th class="py-3 text-center text-uppercase text-muted texto-075">Estado</th>
                    <th class="py-3 pe-3 text-uppercase text-muted texto-075">Categorías que ve</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="u in usuariosPaginados" :key="u.id" :class="{ 'opacity-50': !esActivo(u) }">
                    <td class="ps-3 text-muted fw-bold font-monospace">{{ u.id }}</td>
                    <td class="text-center">
                      <div v-if="puedeGestionar(u)" class="d-flex justify-content-center gap-1">
                        <button @click="abrirModalEdicion(u)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-dark" title="Editar Usuario">
                          <i class="bi bi-pencil texto-16px"></i>
                        </button>
                        <button @click="abrirModalPassword(u)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-warning" title="Cambiar Contraseña">
                          <i class="bi bi-key texto-16px"></i>
                        </button>
                        <button v-if="!esUsuarioActual(u)" @click="confirmarCambioEstado(u)" :class="['btn btn-light btn-sm border shadow-sm rounded p-1', esActivo(u) ? 'text-danger' : 'text-success']" :title="esActivo(u) ? 'Desactivar' : 'Activar'">
                          <i class="texto-16px" :class="['bi', esActivo(u) ? 'bi-person-x' : 'bi-person-plus']"></i>
                        </button>
                      </div>
                      <span v-else class="text-muted small fw-bold">SOLO ADMIN</span>
                    </td>
                    <td class="fw-bold text-uppercase text-dark">
                      {{ u.nombre || 'Sin nombre' }}
                      <span v-if="esUsuarioActual(u)" class="badge-status-sm vos ms-1">VOS</span>
                    </td>
                    <td class="text-muted">{{ u.usuario }}</td>
                    <td class="text-center">
                      <span class="badge-status-sm rol">{{ etiquetaRol(u.rol).toUpperCase() }}</span>
                    </td>
                    <td class="text-center">
                      <span :class="['estado-pill', esActivo(u) ? 'estado-verde' : 'estado-gris']">{{ esActivo(u) ? 'ACTIVO' : 'INACTIVO' }}</span>
                    </td>
                    <td class="pe-3 text-muted">{{ categoriasDeUsuario(u).join(' · ') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- CARDS (Solo Celular) -->
            <div class="d-md-none p-3 bg-light">
              <div v-for="u in usuariosPaginados" :key="'mob-' + u.id" class="card shadow-sm mb-3 border-light-subtle rounded-3" :class="{ 'opacity-50': !esActivo(u) }">

                <div class="card-header bg-white border-bottom-0 pb-1 px-3 pt-3 d-flex justify-content-between align-items-start gap-2">
                  <div class="text-uppercase text-dark fw-bold text-break texto-105">
                    {{ u.nombre || 'Sin nombre' }}
                    <span v-if="esUsuarioActual(u)" class="badge-status-sm vos ms-1">VOS</span>
                  </div>
                  <div class="small text-muted fw-bold font-monospace">#{{ u.id }}</div>
                </div>

                <div class="card-body pt-0 px-3 pb-3">
                  <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                    <span class="text-muted small text-break">{{ u.usuario }}</span>
                    <span class="texto-07" :class="['estado-pill', esActivo(u) ? 'estado-verde' : 'estado-gris']">{{ esActivo(u) ? 'ACTIVO' : 'INACTIVO' }}</span>
                  </div>

                  <div class="bg-light p-2 rounded border small mb-3">
                    <div class="d-flex justify-content-between gap-2 mb-1">
                      <span class="text-muted">Cargo:</span>
                      <span class="fw-bold text-dark text-end">{{ etiquetaRol(u.rol) }}</span>
                    </div>
                    <div class="d-flex justify-content-between gap-2">
                      <span class="text-muted">Ve:</span>
                      <span class="fw-bold text-dark text-end">{{ categoriasDeUsuario(u).join(' · ') }}</span>
                    </div>
                  </div>

                  <div v-if="puedeGestionar(u)" class="d-flex gap-2">
                    <button @click="abrirModalEdicion(u)" class="btn btn-sm btn-outline-secondary flex-grow-1 shadow-sm d-flex justify-content-center align-items-center gap-1 fw-bold">
                      <i class="bi bi-pencil texto-16px"></i> Editar
                    </button>
                    <button @click="abrirModalPassword(u)" class="btn btn-sm btn-outline-warning shadow-sm px-3 d-flex justify-content-center align-items-center" title="Cambiar Contraseña">
                      <i class="bi bi-key texto-18px"></i>
                    </button>
                    <button v-if="!esUsuarioActual(u)" @click="confirmarCambioEstado(u)" :class="['btn btn-sm shadow-sm px-3 d-flex justify-content-center align-items-center', esActivo(u) ? 'btn-outline-danger' : 'btn-outline-success']" :title="esActivo(u) ? 'Desactivar' : 'Activar'">
                      <i class="texto-18px" :class="['bi', esActivo(u) ? 'bi-person-x' : 'bi-person-plus']"></i>
                    </button>
                  </div>
                  <div v-else class="text-muted small fw-bold text-center">SOLO UN ADMIN PUEDE MODIFICARLO</div>
                </div>

              </div>
            </div>

            <!-- EMPTY STATE -->
            <EstadoVacio v-if="usuariosPaginados.length === 0" :error="errorCarga" @reintentar="obtenerUsuarios" icono="bi-search" titulo="No se encontraron usuarios" />

            <!-- PAGINACIÓN -->
            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>
        </div>
      </div>
    </div>

    <!-- MODAL ALTA / EDICION -->
    <ModalBase
      :show="mostrarModal"
      :hay-cambios="hayCambios"
      @close="mostrarModal = false"
      :icono="modoEdicion ? 'edit' : 'person_add'"
      :colorIcono="modoEdicion ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'"
      maxWidth="600px"
    >
      <template #header>
        <span class="fw-bold fs-5">{{ modoEdicion ? 'Editar usuario' : 'Nuevo usuario' }}</span>
      </template>

      <form id="formUsuarioAdmin" @submit.prevent="confirmarGuardado" class="text-start" novalidate>
        <div class="row g-3">
          <div class="col-12">
            <label class="small fw-bold text-dark mb-1">Nombre *</label>
            <input aria-label="Nombre" v-model.trim="form.nombre" type="text" maxlength="100" class="form-control shadow-none border-secondary-subtle" :class="{ 'is-invalid': errores.nombre }" placeholder="Ej: Tesorería, Comisión de Ética...">
            <div class="invalid-feedback">{{ errores.nombre }}</div>
          </div>

          <div class="col-12">
            <label class="small fw-bold text-dark mb-1">Usuario (email) *</label>
            <input aria-label="Usuario (email)" v-model.trim="form.usuario" type="email" maxlength="100" autocomplete="off" class="form-control shadow-none border-secondary-subtle" :class="{ 'is-invalid': errores.usuario }" placeholder="nombre@aaab.com.ar">
            <div class="invalid-feedback">{{ errores.usuario }}</div>
            <span class="text-muted small">Tiene que terminar en @aaab.com.ar para que entre al panel de gestión.</span>
          </div>

          <div v-if="soyAdmin" class="col-12">
            <div class="form-check form-switch">
              <input id="esAdminUsuario" v-model="form.esAdmin" @change="alCambiarAdmin" type="checkbox" class="form-check-input" :disabled="editandoseASiMismo">
              <label for="esAdminUsuario" class="form-check-label small fw-bold text-dark">Administrador (ve todo y gestiona a otros administradores)</label>
            </div>
          </div>

          <div v-if="!form.esAdmin" class="col-12">
            <label class="small fw-bold text-dark mb-1">Cargo *</label>
            <input aria-label="Cargo" v-model="form.rol" type="text" maxlength="40" list="cargosExistentes" autocomplete="off" class="form-control shadow-none border-secondary-subtle" :class="{ 'is-invalid': errores.rol }" :disabled="editandoseASiMismo" placeholder="Ej: Tesorero, Contador...">
            <datalist id="cargosExistentes">
              <option v-for="c in cargosExistentes" :key="c" :value="c">{{ etiquetaRol(c) }}</option>
            </datalist>
            <div class="invalid-feedback">{{ errores.rol }}</div>
            <span v-if="editandoseASiMismo" class="text-muted small">No podés cambiar tu propio cargo.</span>
            <span v-else class="text-muted small">Es solo el nombre que se muestra. Lo que puede hacer depende de los permisos de abajo.</span>
          </div>

          <div class="col-12">
            <div class="border rounded-3 p-2 p-sm-3" :class="errores.modulos ? 'border-danger' : ''">
              <span class="small fw-bold text-dark d-block mb-2">Permisos</span>

              <p v-if="form.esAdmin" class="small text-muted mb-2">El administrador ve todos los ítems.</p>
              <p v-else-if="editandoseASiMismo" class="small text-muted mb-2">No podés cambiar tus propios permisos.</p>

              <div v-if="!modulosBloqueados && usuariosParaCopiar.length" class="mb-3">
                <label class="small text-muted mb-1">Copiar permisos de otro usuario (después podés ajustarlos a mano)</label>
                <select aria-label="Copiar permisos de otro usuario (después podés ajustarlos a mano)" v-model="copiarDe" @change="copiarPermisos" class="form-select form-select-sm shadow-none border-secondary-subtle">
                  <option value="">Elegí un usuario...</option>
                  <option v-for="u in usuariosParaCopiar" :key="u.id" :value="u.id">{{ u.nombre || u.usuario }} · {{ etiquetaRol(u.rol) }}</option>
                </select>
              </div>

              <fieldset v-for="(grupo, g) in modulosPorCategoria" :key="grupo.categoria" class="categoria-permisos border-top pt-2 mb-2">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                  <legend class="small text-uppercase text-muted fw-bold mb-0 texto-07 w-auto float-none">
                    {{ grupo.categoria }} · {{ cantidadMarcados(grupo) }}/{{ grupo.modulos.length }}
                  </legend>
                  <div class="form-check mb-0">
                    <input
                      :id="`categoria-${g}`"
                      :checked="estadoCategoria(grupo) === 'todos'"
                      :indeterminate.prop="estadoCategoria(grupo) === 'algunos'"
                      :disabled="modulosBloqueados"
                      type="checkbox"
                      class="form-check-input"
                      @change="marcarCategoria(grupo, $event.target.checked)"
                    >
                    <label :for="`categoria-${g}`" class="form-check-label small fw-bold">Toda la categoría</label>
                  </div>
                </div>
                <div class="row g-0">
                  <div v-for="m in grupo.modulos" :key="m.clave" class="col-12 col-sm-6">
                    <div class="form-check">
                      <input
                        :id="`modulo-${m.clave}`"
                        v-model="form.modulos"
                        :value="m.clave"
                        :disabled="moduloDeshabilitado(m.clave)"
                        type="checkbox"
                        class="form-check-input"
                      >
                      <label :for="`modulo-${m.clave}`" class="form-check-label small">{{ m.etiqueta }}</label>
                    </div>
                  </div>
                </div>
              </fieldset>
              <div v-if="errores.modulos" class="small text-danger">{{ errores.modulos }}</div>
            </div>
          </div>

          <template v-if="!modoEdicion">
            <div class="col-12 col-sm-6">
              <label class="small fw-bold text-dark mb-1">Contraseña *</label>
              <InputPassword id="usuario-admin-password" v-model="form.password" aria-label="Contraseña" autocomplete="new-password" class="form-control shadow-none border-secondary-subtle" :class="{ 'is-invalid': errores.password }" :error="errores.password || ''" />
            </div>
            <div class="col-12 col-sm-6">
              <label class="small fw-bold text-dark mb-1">Repetir contraseña *</label>
              <InputPassword id="usuario-admin-password2" v-model="form.confirmacion" aria-label="Repetir contraseña" autocomplete="new-password" class="form-control shadow-none border-secondary-subtle" :class="{ 'is-invalid': errores.confirmacion }" :error="errores.confirmacion || ''" />
            </div>
          </template>
        </div>
      </form>

      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="submit" form="formUsuarioAdmin" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="procesando">
          <span v-if="procesando" class="spinner-border spinner-border-sm me-1"></span>
          {{ procesando ? 'Guardando...' : (modoEdicion ? 'Guardar cambios' : 'Crear usuario') }}
        </button>
      </template>
    </ModalBase>

    <!-- MODAL CONTRASEÑA -->
    <ModalBase
      :show="mostrarModalPassword"
      @close="mostrarModalPassword = false"
      icono="key"
      colorIcono="bg-warning-subtle text-warning"
      maxWidth="480px"
    >
      <template #header>
        <span class="fw-bold fs-5">Cambiar contraseña</span>
      </template>

      <p class="text-muted small mb-3">{{ formPassword.nombre }} · {{ formPassword.usuario }}</p>

      <form id="formPasswordAdmin" @submit.prevent="guardarPassword" class="text-start" novalidate>
        <div class="row g-3">
          <div class="col-12">
            <label class="small fw-bold text-dark mb-1">Nueva contraseña *</label>
            <InputPassword id="cambiar-password-admin" v-model="formPassword.password" aria-label="Nueva contraseña" autocomplete="new-password" class="form-control shadow-none border-secondary-subtle" :class="{ 'is-invalid': erroresPassword.password }" :error="erroresPassword.password || ''" />
          </div>
          <div class="col-12">
            <label class="small fw-bold text-dark mb-1">Repetir contraseña *</label>
            <InputPassword id="cambiar-password-admin2" v-model="formPassword.confirmacion" aria-label="Repetir contraseña" autocomplete="new-password" class="form-control shadow-none border-secondary-subtle" :class="{ 'is-invalid': erroresPassword.confirmacion }" :error="erroresPassword.confirmacion || ''" />
          </div>
        </div>
      </form>

      <template #footer>
        <button type="button" @click="mostrarModalPassword = false" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="submit" form="formPasswordAdmin" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="procesando">
          <span v-if="procesando" class="spinner-border spinner-border-sm me-1"></span>
          {{ procesando ? 'Guardando...' : 'Cambiar contraseña' }}
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { hayFiltrosPuestos } from '@/utils/filtros'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, reactive, computed, inject, onMounted, watch } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { normalizarTexto } from '@/utils/texto'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import { auth } from '@/api/auth'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import InputPassword from '@/components/comunes/InputPassword.vue'
import { PERMISOS_ADMIN, ROL_ADMIN, etiquetaRol } from '@/config/modulosAdmin'

useHead({
  title: 'Permisos | AAAB',
  meta: [{ name: 'description', content: 'Usuarios del panel de gestión y sus roles.' }],
})

const notificar = inject('notificar')
const toast = inject('toast')

const usuarioActual = auth.getUser()
const soyAdmin = usuarioActual?.rol === ROL_ADMIN

const LARGO_MINIMO_PASSWORD = 6
const DOMINIO = '@aaab.com.ar'

const listaUsuarios = ref([])
const cargando = ref(false)
const procesando = ref(false)

const filtros = reactive({ busqueda: '', rol: '', estado: '1' })

const mostrarModal = ref(false)
const modoEdicion = ref(false)
const crearFormBase = () => ({ id: null, nombre: '', usuario: '', esAdmin: false, rol: '', password: '', confirmacion: '', modulos: [] })
const form = reactive(crearFormBase())
const { hayCambios } = useCambiosSinGuardar(form, mostrarModal)
const copiarDe = ref('')
const tieneModuloPermisosOriginal = ref(false)
const errores = reactive({})

const mostrarModalPassword = ref(false)
const formPassword = reactive({ id: null, nombre: '', usuario: '', password: '', confirmacion: '' })
const erroresPassword = reactive({})

const cargosExistentes = computed(() => {
  const cargos = listaUsuarios.value.map(u => u.rol).filter(r => r && r !== ROL_ADMIN)
  return [...new Set(cargos)].sort((a, b) => etiquetaRol(a).localeCompare(etiquetaRol(b)))
})

const rolesEnLista = computed(() => {
  const roles = [...new Set(listaUsuarios.value.map(u => u.rol).filter(Boolean))]
  return roles.sort((a, b) => etiquetaRol(a).localeCompare(etiquetaRol(b)))
})

const usuariosParaCopiar = computed(() => listaUsuarios.value.filter(u =>
  Number(u.id) !== Number(form.id) && (u.modulos || []).length > 0
))

const editandoseASiMismo = computed(() => modoEdicion.value && Number(form.id) === Number(usuarioActual?.id))

const esActivo = (u) => Number(u.activo) === 1
const esUsuarioActual = (u) => Number(u.id) === Number(usuarioActual?.id)
const puedeGestionar = (u) => soyAdmin || u.rol !== ROL_ADMIN

// Un permiso por ítem del menú (form.modulos guarda las claves de los ítems)
const TODOS_LOS_MODULOS = PERMISOS_ADMIN.map(m => m.clave)

// "Secretaría General (3/7)": categorías con al menos un ítem, y cuántos tiene
const categoriasDeUsuario = (u) => {
  const modulos = u.rol === ROL_ADMIN ? TODOS_LOS_MODULOS : (u.modulos || [])
  return modulosPorCategoria.value
    .map(g => ({ ...g, marcados: g.modulos.filter(m => modulos.includes(m.clave)).length }))
    .filter(g => g.marcados > 0)
    .map(g => g.marcados === g.modulos.length ? g.categoria : `${g.categoria} (${g.marcados}/${g.modulos.length})`)
}

const cantidadMarcados = (grupo) => grupo.modulos.filter(m => form.modulos.includes(m.clave)).length

// 'todos', 'algunos' o 'ninguno'
const estadoCategoria = (grupo) => {
  const marcados = cantidadMarcados(grupo)
  if (marcados === 0) return 'ninguno'
  return marcados === grupo.modulos.length ? 'todos' : 'algunos'
}

// Marca o desmarca todos los ítems de la categoría (respeta los que no se pueden tocar, ej. Permisos)
const marcarCategoria = (grupo, marcar) => {
  const editables = grupo.modulos.map(m => m.clave).filter(clave => !moduloDeshabilitado(clave))
  const resto = form.modulos.filter(clave => !editables.includes(clave))
  form.modulos = marcar ? [...resto, ...editables] : resto
  delete errores.modulos
}

const modulosPorCategoria = computed(() => {
  const grupos = []
  for (const m of PERMISOS_ADMIN) {
    let grupo = grupos.find(g => g.categoria === m.categoria)
    if (!grupo) {
      grupo = { categoria: m.categoria, modulos: [] }
      grupos.push(grupo)
    }
    grupo.modulos.push(m)
  }
  return grupos
})

const modulosBloqueados = computed(() => form.esAdmin || editandoseASiMismo.value)

const moduloDeshabilitado = (clave) => modulosBloqueados.value || (clave === 'permisos' && !soyAdmin)

const copiarPermisos = () => {
  const origen = listaUsuarios.value.find(u => Number(u.id) === Number(copiarDe.value))
  if (!origen) return
  let modulos = [...(origen.modulos || [])]
  if (!soyAdmin) {
    modulos = modulos.filter(m => m !== 'permisos')
    if (tieneModuloPermisosOriginal.value) modulos.push('permisos')
  }
  form.modulos = modulos
  if (!form.rol && origen.rol !== ROL_ADMIN) form.rol = origen.rol
  delete errores.modulos
  copiarDe.value = ''
  toast({ titulo: 'Permisos copiados', mensaje: `Se copiaron los permisos de ${origen.nombre || origen.usuario}. Podés ajustarlos marcando o desmarcando.`, tipo: 'success' })
}

const alCambiarAdmin = () => {
  form.modulos = form.esAdmin ? [...TODOS_LOS_MODULOS] : []
  delete errores.modulos
}

const cantidadActivos = computed(() => listaUsuarios.value.filter(esActivo).length)

const usuariosFiltrados = computed(() => {
  const busqueda = normalizarTexto(filtros.busqueda)
  return listaUsuarios.value.filter(u => {
    if (busqueda && !normalizarTexto(`${u.nombre} ${u.usuario}`).includes(busqueda)) return false
    if (filtros.rol && u.rol !== filtros.rol) return false
    if (filtros.estado !== '' && String(Number(u.activo)) !== filtros.estado) return false
    return true
  })
})

const mostrarFiltrosMobile = ref(false)
const paginaActual = ref(1)
const registrosPorPagina = 15

const { totalPaginas, paginados: usuariosPaginados } = usePaginacion(usuariosFiltrados, registrosPorPagina, paginaActual)


watch(filtros, () => {
  paginaActual.value = 1
}, { deep: true })



const hayFiltros = computed(() => hayFiltrosPuestos(filtros))
const limpiarFiltros = () => {
  Object.assign(filtros, { busqueda: '', rol: '', estado: '' })
}

const limpiarErrores = (obj) => Object.keys(obj).forEach(k => delete obj[k])

const validarPassword = (password, confirmacion, destino) => {
  if (!password || password.length < LARGO_MINIMO_PASSWORD) {
    destino.password = `Mínimo ${LARGO_MINIMO_PASSWORD} caracteres.`
  } else if (password.length > 72) {
    destino.password = 'Máximo 72 caracteres.'
  }
  if (password !== confirmacion) destino.confirmacion = 'Las contraseñas no coinciden.'
}

const validarFormulario = () => {
  limpiarErrores(errores)
  const usuario = form.usuario.toLowerCase()
  if (!form.nombre) errores.nombre = 'Ingresá un nombre.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(usuario) || !usuario.endsWith(DOMINIO)) {
    errores.usuario = `Ingresá un email que termine en ${DOMINIO}.`
  } else if (listaUsuarios.value.some(u => u.usuario.toLowerCase() === usuario && Number(u.id) !== Number(form.id))) {
    errores.usuario = 'Ya existe un usuario con ese email.'
  }
  if (!form.esAdmin) {
    const cargo = cargoNormalizado()
    if (cargo.length < 2 || cargo.length > 40) errores.rol = 'Ingresá un cargo de entre 2 y 40 caracteres.'
    else if (cargo === ROL_ADMIN) errores.rol = soyAdmin ? 'Para un administrador usá la opción "Administrador".' : 'No podés asignar el cargo admin.'
  }
  if (!modulosBloqueados.value && form.modulos.length === 0) errores.modulos = 'Marcá al menos un permiso.'
  if (!modoEdicion.value) validarPassword(form.password, form.confirmacion, errores)
  return Object.keys(errores).length === 0
}

const errorCarga = ref(false)
const obtenerUsuarios = async () => {
  errorCarga.value = false
  cargando.value = true
  try {
    const res = await api.get({ entity: 'usuarios_admin', action: 'listarUsuariosAdmin', payload: {} })
    if (res.ok) {
      const usuarios = Array.isArray(res.payload) ? res.payload : res.payload?.usuarios
      listaUsuarios.value = Array.isArray(usuarios) ? usuarios : []
    } else {
      errorCarga.value = true
    }
  } catch {
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

const cargoNormalizado = () => form.rol.trim().replace(/\s+/g, ' ').toLowerCase()

const abrirModalNuevo = () => {
  Object.assign(form, crearFormBase())
  copiarDe.value = ''
  tieneModuloPermisosOriginal.value = false
  limpiarErrores(errores)
  modoEdicion.value = false
  mostrarModal.value = true
}

const abrirModalEdicion = (u) => {
  const esAdmin = u.rol === ROL_ADMIN
  const modulos = esAdmin ? [...TODOS_LOS_MODULOS] : [...(u.modulos || [])]
  Object.assign(form, { ...crearFormBase(), id: u.id, nombre: u.nombre || '', usuario: u.usuario, esAdmin, rol: esAdmin ? '' : (u.rol || ''), modulos })
  copiarDe.value = ''
  tieneModuloPermisosOriginal.value = modulos.includes('permisos')
  limpiarErrores(errores)
  modoEdicion.value = true
  mostrarModal.value = true
}

const confirmarGuardado = () => {
  if (!validarFormulario()) return
  notificar({
    titulo: modoEdicion.value ? '¿Guardar cambios?' : '¿Crear usuario?',
    mensaje: form.esAdmin
      ? `${form.nombre} quedará como administrador.`
      : `${form.nombre} quedará con el cargo ${etiquetaRol(cargoNormalizado())} y ${form.modulos.length} ${form.modulos.length === 1 ? 'permiso' : 'permisos'}.`,
    tipo: 'success',
    alConfirmar: guardarUsuario
  })
}

const guardarUsuario = async () => {
  procesando.value = true
  try {
    const payload = { nombre: form.nombre, usuario: form.usuario.toLowerCase(), rol: form.esAdmin ? ROL_ADMIN : cargoNormalizado() }
    if (modoEdicion.value) payload.id = form.id
    else payload.password = form.password
    if (!editandoseASiMismo.value) payload.modulos = [...form.modulos]

    const res = await api.post({
      entity: 'usuarios_admin',
      action: modoEdicion.value ? 'editarUsuarioAdmin' : 'crearUsuarioAdmin',
      payload
    })
    if (res.ok) {
      mostrarModal.value = false
      toast({ titulo: 'Listo', mensaje: `Usuario ${modoEdicion.value ? 'actualizado' : 'creado'}.`, tipo: 'success' })
      await obtenerUsuarios()
    } else {
      toast({ titulo: 'Error', mensaje: res.message || 'El servidor rechazó la solicitud.', tipo: 'danger' })
    }
  } catch {
    toast({ titulo: 'Error', mensaje: 'Fallo de conexión.', tipo: 'danger' })
  } finally {
    procesando.value = false
  }
}

const abrirModalPassword = (u) => {
  Object.assign(formPassword, { id: u.id, nombre: u.nombre, usuario: u.usuario, password: '', confirmacion: '' })
  limpiarErrores(erroresPassword)
  mostrarModalPassword.value = true
}

const guardarPassword = async () => {
  limpiarErrores(erroresPassword)
  validarPassword(formPassword.password, formPassword.confirmacion, erroresPassword)
  if (Object.keys(erroresPassword).length > 0) return

  procesando.value = true
  try {
    const res = await api.post({
      entity: 'usuarios_admin',
      action: 'cambiarPasswordUsuarioAdmin',
      payload: { id: formPassword.id, password: formPassword.password }
    })
    if (res.ok) {
      mostrarModalPassword.value = false
      toast({ titulo: 'Listo', mensaje: 'Contraseña actualizada.', tipo: 'success' })
    } else {
      toast({ titulo: 'Error', mensaje: res.message || 'No se pudo cambiar la contraseña.', tipo: 'danger' })
    }
  } catch {
    toast({ titulo: 'Error', mensaje: 'Fallo de conexión.', tipo: 'danger' })
  } finally {
    procesando.value = false
  }
}

const confirmarCambioEstado = (u) => {
  const activar = !esActivo(u)
  notificar({
    titulo: activar ? '¿Activar usuario?' : '¿Desactivar usuario?',
    mensaje: activar
      ? `${u.nombre} va a poder volver a ingresar al panel.`
      : `${u.nombre} no va a poder ingresar al panel. Sus registros históricos se mantienen.`,
    tipo: activar ? 'success' : 'danger',
    alConfirmar: () => cambiarEstado(u, activar)
  })
}

const cambiarEstado = async (u, activar) => {
  try {
    const res = await api.post({
      entity: 'usuarios_admin',
      action: 'cambiarEstadoUsuarioAdmin',
      payload: { id: u.id, activo: activar ? 1 : 0 }
    })
    if (res.ok) {
      toast({ titulo: 'Listo', mensaje: `Usuario ${activar ? 'activado' : 'desactivado'}.`, tipo: 'success' })
      await obtenerUsuarios()
    } else {
      toast({ titulo: 'Error', mensaje: res.message || 'No se pudo cambiar el estado.', tipo: 'danger' })
    }
  } catch {
    toast({ titulo: 'Error', mensaje: 'Fallo de conexión.', tipo: 'danger' })
  }
}

onMounted(() => {
  obtenerUsuarios()
})
</script>

<style scoped>

.badge-status-sm {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.65rem;
  font-weight: 700;
  white-space: nowrap;
  display: inline-block;
}
.rol { background: var(--o-rojo-fondo, #fee2e2); color: var(--o-rojo-texto, #b91c1c); border: 1px solid var(--o-rojo-borde, #fecaca); }
.vos { background: var(--o-azul-fondo, #e0e7ff); color: var(--o-azul-texto, #4338ca); border: 1px solid var(--o-azul-borde, #c7d2fe); }

</style>
