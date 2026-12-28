// Sección que abre una notificación al tocarla (columna url, la define el back en cada aviso).
// null = no tiene una sección propia (por ejemplo, los mensajes generales de Secretaría)
export const destinoNotificacion = (notificacion) => {
  const url = String(notificacion?.url || '')
  return /^\/panel-(arbitro|curso)([/?]|$)/.test(url) ? url : null
}
