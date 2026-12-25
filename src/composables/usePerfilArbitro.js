// Datos actuales del árbitro, pedidos al servidor (los de la sesión quedan como estaban al iniciarla).
// Los usan Datos personales, Disponibilidad y la Credencial.
import { api } from '@/api/api'
import { auth } from '@/api/auth'

export const CAMPOS_CONTACTO = [
  'email', 'celular', 'direccion', 'provincia', 'localidad', 'telefonocontacto', 'parentescocontacto',
  'genero', 'fecha_nacimiento', 'fecha_ingreso',
]
export const CAMPOS_DISPONIBILIDAD = [
  'movilidad', 'disponibilidad_sabado', 'disponibilidad_sabado_desde', 'disponibilidad_sabado_hasta',
  'disponibilidad_domingo', 'disponibilidad_domingo_desde', 'disponibilidad_domingo_hasta',
  'juega_handball', 'donde_juega', 'categoria_handball', 'observaciones',
]

// Cada pantalla guarda solo sus campos, para no pisar los de la otra ni lo que corrigió Secretaría
export const elegirCampos = (datos, campos) => Object.fromEntries(campos.filter(c => datos[c] !== undefined).map(c => [c, datos[c]]))

// Trae los datos y actualiza los de la sesión. El rol no se toca: los permisos salen de la sesión
export const cargarPerfilArbitro = async () => {
  const res = await api.get({ entity: 'datos_personales', action: 'obtenerPerfil', payload: {} })
  const sesion = auth.getUser() || {}
  if (!res?.ok || !res.payload?.id || String(res.payload.id) !== String(sesion.id)) {
    throw new Error(res?.message || 'No se pudieron cargar tus datos')
  }
  const perfil = { ...sesion, ...res.payload, rol: sesion.rol }
  auth.updateUser(perfil)
  return perfil
}

// ─── Validaciones (devuelven el mensaje de error o '') ───────────
const soloHora = (h) => String(h || '').slice(0, 5)
export const validarHorarios = (datos) => {
  for (const [dia, nombre] of [['sabado', 'sábado'], ['domingo', 'domingo']]) {
    if (datos[`disponibilidad_${dia}`] !== 'OTROS') continue
    const desde = soloHora(datos[`disponibilidad_${dia}_desde`])
    const hasta = soloHora(datos[`disponibilidad_${dia}_hasta`])
    if (!desde || !hasta) return `Completá desde y hasta qué hora podés el ${nombre}.`
    if (hasta <= desde) return `El horario del ${nombre} tiene que terminar después de empezar.`
  }
  return ''
}

export const validarContacto = (datos) => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(datos.email || '').trim())) return 'Ingresá un email válido: es el que usás para entrar.'
  if (String(datos.celular || '').replace(/\D/g, '').length < 8) return 'Ingresá un celular válido, con el código de área.'
  return ''
}

export const LARGO_MINIMO_PASSWORD = 8
export const validarPassword = (nueva, repetida) => {
  if (String(nueva || '').length < LARGO_MINIMO_PASSWORD) return `La contraseña tiene que tener al menos ${LARGO_MINIMO_PASSWORD} caracteres.`
  return nueva === repetida ? '' : 'Las contraseñas no coinciden.'
}
