// Duelo de reglamento: opciones y textos (las reglas del juego están en context/Duelo.php del back)
export const CANTIDADES = [5, 10]
export const TIEMPOS = [20, 30, 45, 60]
export const HORAS_PARA_JUGAR = 48
export const PUNTOS_GANAR = 3
export const PUNTOS_JUGAR = 1

export const PERIODOS = [
  { clave: 'mes', etiqueta: 'Este mes' },
  { clave: 'mes_pasado', etiqueta: 'Mes pasado' },
  { clave: 'anio', etiqueta: 'Todo el año' }
]

export const textoPuntos = (n) => `${n} ${n === 1 ? 'punto' : 'puntos'}`
export const textoFormato = (d) => `${d.cantidad} preguntas · ${d.segundos} segundos cada una`

// Lo máximo que puede durar, en minutos: '2,5 minutos'
export const duracionMaxima = (cantidad, segundos) => {
  const minutos = cantidad * segundos / 60
  return `${minutos.toLocaleString('es-AR', { maximumFractionDigits: 1 })} ${minutos === 1 ? 'minuto' : 'minutos'}`
}

// 31500 → '31,5 s'
export const textoTiempo = (ms) => `${(ms / 1000).toLocaleString('es-AR', { maximumFractionDigits: 1 })} s`

// Fechas 'aaaa-mm-dd hh:mm:ss' de Argentina: 'Vence en 31 h' | 'Vence en 20 min'
export const textoVence = (venceEn, ahora) => {
  const minutos = Math.max(0, Math.floor((new Date(venceEn.replace(' ', 'T')) - new Date(ahora.replace(' ', 'T'))) / 60000))
  return `Vence en ${minutos >= 60 ? `${Math.floor(minutos / 60)} h` : `${minutos} min`}`
}

const RESULTADOS = { gane: 'Ganaste', perdi: 'Perdiste', empate: 'Empataste' }
export const textoResultado = (d) => {
  if (d.estado === 'rechazado') return 'No aceptó el duelo: se anuló'
  if (d.estado === 'vencido') return 'No jugó a tiempo: se anuló'
  return `${RESULTADOS[d.resultado]} ${d.mis_aciertos} a ${d.sus_aciertos}${d.por_tiempo ? ', por tiempo' : ''}`
}
