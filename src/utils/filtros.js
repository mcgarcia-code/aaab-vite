// ¿Hay algún filtro puesto? Compara con cómo quedan después de "Limpiar filtros".
// alLimpiar: solo los que no quedan vacíos (ej. { anio: anioActual() })
export const hayFiltrosPuestos = (filtros, alLimpiar = {}) =>
  Object.entries(filtros).some(([campo, valor]) => String(valor ?? '').trim() !== String(alLimpiar[campo] ?? ''))

// Pestañas por estado con la cantidad de cada una: "Todas" y después cada estado.
// estados: [{ clave, etiqueta, soloSiHay? }]. soloSiHay: la pestaña aparece solo si tiene alguno o si es la elegida
// cumple: (item, clave) => ¿va en esa pestaña?
export const pestanasPorEstado = (estados, lista, cumple, elegida = '', todas = 'Todas') => [
  { clave: '', etiqueta: todas, cantidad: lista.length },
  ...estados
    .map(e => ({ ...e, cantidad: lista.filter(item => cumple(item, e.clave)).length }))
    .filter(e => !e.soloSiHay || e.cantidad || e.clave === elegida)
    .map(({ clave, etiqueta, cantidad }) => ({ clave, etiqueta, cantidad }))
]
