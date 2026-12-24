// Motivos con los que un árbitro rechaza una designación
export const MOTIVOS_RECHAZO = [
  { valor: 'no_llego', etiqueta: 'No llego a jugar' },
  { valor: 'club_vinculo', etiqueta: 'No puedo pitar ese club (jugué ahí o vínculo personal)' },
  { valor: 'club_otra', etiqueta: 'No puedo pitar ese club (problema de otra índole)' },
  { valor: 'licencia', etiqueta: 'Tengo licencia aprobada' },
  { valor: 'fuera_horario', etiqueta: 'Estoy designado fuera de mi disponibilidad horaria' },
  { valor: 'otro', etiqueta: 'Otro (escribir motivo)' }
]

export const etiquetaMotivo = (valor) => MOTIVOS_RECHAZO.find(o => o.valor === valor)?.etiqueta || valor
