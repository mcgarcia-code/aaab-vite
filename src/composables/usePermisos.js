import { ref, readonly } from 'vue'
import { api } from '@/api/api'
import { auth } from '@/api/auth'
import { PERMISOS_ADMIN } from '@/config/modulosAdmin'

const modulos = ref([])
const rol = ref(null)
let tokenCargado = null
let cargaEnCurso = null

const tokenActual = () => auth.getToken()

const cargarPermisos = async (forzar = false) => {
  const token = tokenActual()
  if (!token) {
    modulos.value = []
    rol.value = null
    tokenCargado = null
    return modulos.value
  }
  if (!forzar && tokenCargado === token) return modulos.value
  if (!forzar && cargaEnCurso) return cargaEnCurso

  cargaEnCurso = (async () => {
    try {
      const res = await api.get({ entity: 'usuarios_admin', action: 'misPermisos', payload: {} })
      if (res?.ok) {
        modulos.value = Array.isArray(res.payload?.modulos) ? res.payload.modulos : []
        rol.value = res.payload?.rol ?? auth.getUser()?.rol ?? null
        tokenCargado = token
      } else {
        modulos.value = []
        rol.value = auth.getUser()?.rol ?? null
      }
    } catch (err) {
      console.error('Error al cargar permisos:', err)
      modulos.value = []
      rol.value = auth.getUser()?.rol ?? null
    } finally {
      cargaEnCurso = null
    }
    return modulos.value
  })()
  return cargaEnCurso
}

// modulo: un ítem (ej. 'licencias'), un módulo (ej. 'secretaria': alcanza con uno de sus ítems)
// o una lista de claves (alcanza con tener una)
const tienePermiso = (modulo) => {
  if (Array.isArray(modulo)) return modulo.length === 0 || modulo.some(m => tienePermiso(m))
  if (!modulo) return true
  if (rol.value === 'admin') return true
  if (modulos.value.includes(modulo)) return true
  return PERMISOS_ADMIN.some(p => p.modulo === modulo && modulos.value.includes(p.clave))
}

// Como tienePermiso, pero también pasa si el rol del usuario está en rolesAdmin (ej. 'coordinador general')
const tieneAcceso = (modulo, rolesAdmin = []) =>
  tienePermiso(modulo) || (Array.isArray(rolesAdmin) && rolesAdmin.includes(rol.value))

export function usePermisos() {
  return {
    modulos: readonly(modulos),
    rol: readonly(rol),
    cargarPermisos,
    tienePermiso,
    tieneAcceso
  }
}
