// Textos del recordatorio a quienes no confirmaron su designación
export const mensajeRecordatorio = (persona, enlace) => {
  const detalles = persona.designaciones.map(d => `• ${d.detalle}`).join('\n')
  const varias = persona.designaciones.length > 1
  return `Hola ${persona.nombre}, te falta confirmar ${varias ? 'estas designaciones' : 'esta designación'}:\n${detalles}\n\nEntrá a «Mis designaciones» y tocá «Confirmo»: ${enlace}`
}

export const textoHace = (minutos) => {
  if (minutos < 1) return 'recién'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `hace ${horas} h`
  const dias = Math.floor(horas / 24)
  return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`
}
