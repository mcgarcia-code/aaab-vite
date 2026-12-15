// Motivos y estados de los rechazos de designaciones (mismos que ve el árbitro al rechazar)
export const MOTIVOS_RECHAZO = [
  { valor: 'no_llego', etiqueta: 'No llego a jugar' },
  { valor: 'club_vinculo', etiqueta: 'No puedo pitar ese club (jugué ahí o vínculo personal)' },
  { valor: 'club_otra', etiqueta: 'No puedo pitar ese club (problema de otra índole)' },
  { valor: 'licencia', etiqueta: 'Tengo licencia aprobada' },
  { valor: 'fuera_horario', etiqueta: 'Estoy designado fuera de mi disponibilidad horaria' },
  { valor: 'otro', etiqueta: 'Otro (motivo libre)' }
]

// El motivo puede venir como clave conocida o como texto libre (opción "otro")
export const etiquetaMotivoRechazo = (valor) => MOTIVOS_RECHAZO.find(o => o.valor === valor)?.etiqueta || valor || '—'

export const ESTADOS_RECHAZO = {
  creado: { texto: 'Sin resolver', clase: 'estado-pendiente' },
  justificado: { texto: 'Justificado', clase: 'estado-justificado' },
  injustificado: { texto: 'Injustificado', clase: 'estado-injustificado' }
}
export const estadoRechazo = (estado) => ESTADOS_RECHAZO[estado] || ESTADOS_RECHAZO.creado
