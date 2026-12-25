import { normalizarTexto } from '@/utils/texto'

// Buscador del Menú: módulos cuyo nombre, descripción o categoría contiene lo buscado (sin importar tildes ni mayúsculas)
export const filtrarModulos = (grupos, busqueda) => {
  const texto = normalizarTexto(busqueda)
  if (!texto) return grupos
  return grupos
    .map(grupo => ({
      ...grupo,
      items: grupo.items.filter(item => [item.title, item.desc, grupo.categoria].some(t => normalizarTexto(t).includes(texto)))
    }))
    .filter(grupo => grupo.items.length > 0)
}

// "ANA PÉREZ" → "Ana Pérez"
export const nombrePropio = (nombre) =>
  String(nombre || '').toLowerCase().replace(/(^|\s)(\S)/g, (_, espacio, letra) => espacio + letra.toUpperCase())
