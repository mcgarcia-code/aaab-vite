import { ref } from 'vue'
import { api } from '@/api/api'
import { fechaATimestamp } from '@/utils/fechas'
import { UMBRAL_APROBADO } from '@/utils/cuestionarios'

// Reglas de aprobación de los exámenes teóricos y físicos (árbitros y curso), por fecha de vigencia.
// A cada examen le corresponde la última regla que ya regía en su fecha, así un cambio no toca los anteriores.
// Regla: { id, ambito: 'arbitros' | 'curso', tipo: 'teorico' | 'fisico', vigenciaDesde: 'aaaa-mm-dd', porcentaje (teórico), tramos (físico) }
// tramos: { femenino: [], masculino: [] }
// Tramo: { edadDesde, nivel } y rige hasta la edad del tramo siguiente (el primero arranca en 0)

export const NIVEL_MAXIMO_FISICO = 20

export const GENEROS_FISICO = [
  { clave: 'femenino', etiqueta: 'Femenino y otros géneros' },
  { clave: 'masculino', etiqueta: 'Masculino' },
]

// Timestamp, 'aaaa-mm-dd[ hh:mm]' o 'dd/mm/aaaa' a 'aaaa-mm-dd'
const fechaIso = (valor) => {
  const ts = typeof valor === 'number' ? valor : fechaATimestamp(valor)
  if (!ts) return ''
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const reglaVigente = (reglas, ambito, tipo, fecha) => {
  const dia = fechaIso(fecha)
  return reglas
    .filter(r => r.ambito === ambito && r.tipo === tipo && r.vigenciaDesde <= dia)
    .sort((a, b) => b.vigenciaDesde.localeCompare(a.vigenciaDesde))[0] || null
}

export const textoEdades = (tramos, indice) => {
  const { edadDesde } = tramos[indice]
  const siguiente = tramos[indice + 1]
  if (!siguiente) return edadDesde > 0 ? `${edadDesde} años o más` : 'Todas las edades'
  const hasta = siguiente.edadDesde - 1
  return edadDesde > 0 ? `${edadDesde} a ${hasta} años` : `Hasta ${hasta} años`
}

export const textoRegla = (regla) => {
  if (!regla) return 'Aprueba según las reglas del físico'
  const partes = GENEROS_FISICO.map(({ clave, etiqueta }) => {
    const tramos = regla.tramos[clave]
    const niveles = tramos.map((t, i) => (tramos.length === 1 ? String(t.nivel) : `${t.nivel} (${textoEdades(tramos, i).toLowerCase()})`))
    return `${etiqueta}: ${niveles.join(', ')}`
  })
  return `Aprueba con · ${partes.join(' · ')}`
}

export const errorTramos = (tramos) => {
  if (!tramos.length || tramos[0].edadDesde !== 0) return 'El primer tramo tiene que empezar en 0 años.'
  for (const [i, t] of tramos.entries()) {
    if (typeof t.nivel !== 'number' || !(t.nivel > 0 && t.nivel <= NIVEL_MAXIMO_FISICO)) return `El nivel tiene que ser mayor a 0 y hasta ${NIVEL_MAXIMO_FISICO}.`
    if (i === 0) continue
    if (!Number.isInteger(t.edadDesde) || t.edadDesde > 99) return 'La edad tiene que ser un número entero de hasta 99.'
    if (t.edadDesde <= tramos[i - 1].edadDesde) return 'Las edades tienen que ir de menor a mayor.'
  }
  return ''
}

export function useReglasExamen() {
  const reglas = ref([])
  const cargando = ref(false)
  const error = ref(false)

  const cargar = async () => {
    cargando.value = true
    error.value = false
    try {
      const res = await api.getCacheado({ entity: 'reglas_examenes', action: 'obtenerReglasExamenes', payload: {} })
      if (!res?.ok || !Array.isArray(res.payload)) throw new Error('No se pudieron cargar las reglas')
      reglas.value = res.payload
    } catch (e) {
      console.error('useReglasExamen:', e)
      error.value = true
    } finally {
      cargando.value = false
    }
  }

  const recargar = () => {
    api.invalidarCache('reglas_examenes')
    return cargar()
  }

  const textoFisico = (ambito, fecha) => textoRegla(reglaVigente(reglas.value, ambito, 'fisico', fecha))
  const porcentajeTeorico = (ambito, fecha) => reglaVigente(reglas.value, ambito, 'teorico', fecha)?.porcentaje ?? UMBRAL_APROBADO

  return { reglas, cargando, error, cargar, recargar, textoFisico, porcentajeTeorico }
}
