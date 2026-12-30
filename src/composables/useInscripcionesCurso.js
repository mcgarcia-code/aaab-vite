import { ref } from 'vue'
import { api } from '@/api/api'

// Fechas de inscripción de cada curso, tal como las devuelve el servidor (ver utils/inscripcionesCurso.js)
export function useInscripcionesCurso() {
  const inscripciones = ref(null)
  const cargando = ref(false)
  const error = ref('')

  const cargar = async () => {
    cargando.value = true
    error.value = ''
    try {
      const res = await api.get({ entity: 'inscripciones_curso_arbitro', action: 'obtenerInscripcionesCurso', payload: {} })
      if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar las fechas de inscripción')
      inscripciones.value = res.payload
    } catch (e) {
      console.error('inscripciones del curso:', e)
      error.value = e.message
    } finally {
      cargando.value = false
    }
  }

  return { inscripciones, cargando, error, cargar }
}
