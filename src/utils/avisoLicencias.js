// Texto para confirmar una licencia de alguien que ya está designado en esas fechas.
// designaciones: null si no se pudo consultar
const MAXIMO = 8

export const textoDesignacionesEnFechas = (designaciones) => {
  if (designaciones === null) return 'No se pudo revisar si tiene partidos en esas fechas.'
  if (!designaciones.length) return 'No tiene partidos ni mini en esas fechas.'
  const total = designaciones.length
  const lineas = designaciones.slice(0, MAXIMO).map(d => `• ${etiquetaDesignacion(d)}`)
  if (total > MAXIMO) lineas.push(`• y ${total - MAXIMO} más`)
  return `Ya tiene ${total} ${total === 1 ? 'designación' : 'designaciones'} en esas fechas:\n${lineas.join('\n')}\nLa licencia no las saca: hay que buscar reemplazo desde Designaciones.`
}

export const etiquetaDesignacion = (d) => (d.tipo === 'mini' ? `Mini · ${d.detalle.replace(' (mini)', '')}` : d.detalle) + (d.publicado === false ? ' (sin publicar)' : '')
