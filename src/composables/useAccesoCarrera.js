import { ref } from 'vue'
import { api } from '@/api/api'
import { auth } from '@/api/auth'

// Mi carrera de árbitro: quién puede jugar se decide en panel admin → Mi carrera de árbitro → Acceso.
// Lo que dijo el back la última vez queda guardado, para que el menú no aparezca y desaparezca
const clave = (id) => `carrera_acceso_${id}`
const puedeJugar = ref(false)
let deQuien = null
let pedido = null

const preguntar = async (id) => {
  const res = await api.get({ entity: 'carrera', action: 'accesoCarrera', payload: {} })
  if (deQuien !== id) return puedeJugar.value
  if (res.ok) {
    puedeJugar.value = !!res.payload
    localStorage.setItem(clave(id), puedeJugar.value ? '1' : '0')
  } else pedido = null // la próxima vez vuelve a preguntar
  return puedeJugar.value
}

// Pregunta una sola vez por sesión => true si puede jugar
const consultarAcceso = () => {
  const id = auth.getUser()?.id
  if (!id) return Promise.resolve(false)
  if (deQuien !== id) {
    deQuien = id
    pedido = null
    puedeJugar.value = localStorage.getItem(clave(id)) === '1'
  }
  pedido ??= preguntar(id)
  return pedido
}

export const useAccesoCarrera = () => ({ puedeJugar, consultarAcceso })
