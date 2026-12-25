// ¿Hay algún filtro puesto? Compara con cómo quedan después de "Limpiar filtros".
// alLimpiar: solo los que no quedan vacíos (ej. { anio: anioActual() })
export const hayFiltrosPuestos = (filtros, alLimpiar = {}) =>
  Object.entries(filtros).some(([campo, valor]) => String(valor ?? '').trim() !== String(alLimpiar[campo] ?? ''))
