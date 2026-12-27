import { normalizarTexto } from '@/utils/texto'

export const ESTADOS_PEDIDO = [
  { clave: 'creado', etiqueta: 'Nuevo', clase: 'estado-azul' },
  { clave: 'en proceso', etiqueta: 'En proceso', clase: 'estado-ambar' },
  { clave: 'aceptado', etiqueta: 'Aceptado', clase: 'estado-violeta' },
  { clave: 'entregado', etiqueta: 'Entregado', clase: 'estado-verde' },
  { clave: 'rechazado', etiqueta: 'Rechazado', clase: 'estado-rojo' },
  { clave: 'cancelado', etiqueta: 'Cancelado', clase: 'estado-gris' },
]
export const estadoPedido = (estado) => ESTADOS_PEDIDO.find(e => e.clave === String(estado || '').toLowerCase()) || { clave: '', etiqueta: 'Sin estado', clase: 'estado-gris' }

export const pesos = (monto) => `$${Number(monto || 0).toLocaleString('es-AR', { maximumFractionDigits: 2 })}`

// Rechazada o cancelada: no se cobra ni se entrega
const anulada = (p) => ['rechazado', 'cancelado'].includes(p.estado)

const anioDe = (fecha) => {
  const anio = String(fecha || '').split('/')[2] || ''
  return anio.length === 2 ? `20${anio}` : anio
}

// Lo que manda el servidor es una fila por prenda; acá se junta lo que se pidió en la misma compra.
// informados: el último pago que informó el árbitro en cada compra (pagos_informados_indumentaria)
export const agruparCompras = (filas, informados = []) => {
  const compras = new Map()
  for (const f of filas) {
    const unidades = Number(f.cantidad) + Number(f.cantidad_encargada)
    const prenda = {
      ...f,
      estado: String(f.estado || '').toLowerCase(),
      pagado: Number(f.pagado) === 1 && !Number(f.devuelto),
      nombre: f.descripcion || 'Prenda eliminada',
      unidades,
      encargadas: Number(f.cantidad_encargada),
      total: unidades * Number(f.precioUnitario),
    }
    const id = Number(f.id_compra || f.id)
    if (!compras.has(id)) compras.set(id, { id, arbitro: [f.apellido, f.nombre].filter(Boolean).join(', '), fecha: f.fecha_creacion || '', anio: anioDe(f.fecha_creacion), prendas: [] })
    compras.get(id).prendas.push(prenda)
  }
  return [...compras.values()].map(c => {
    c.prendas.sort((a, b) => a.id - b.id)
    const activas = c.prendas.filter(p => !anulada(p))
    const suma = (lista) => lista.reduce((t, p) => t + p.total, 0)
    const informado = informados.find(i => i.id_compra === c.id) || null
    return {
      ...c,
      activas,
      informado,
      enRevision: informado?.estado === 'pendiente',
      total: suma(activas),
      debe: suma(activas.filter(p => !p.pagado)),
      pagadoEl: activas.find(p => p.pagado)?.pagado_el || '',
      // Se pagó y después se rechazó o canceló
      devolver: suma(c.prendas.filter(p => anulada(p) && p.pagado)),
      _buscar: normalizarTexto([c.arbitro, ...c.prendas.flatMap(p => [p.nombre, p.talle, `#${p.id}`]), `#${c.id}`].join(' ')),
    }
  }).sort((a, b) => b.id - a.id)
}

export const coincideCompra = (compra, busqueda) => normalizarTexto(busqueda).replace(/,/g, ' ').split(/\s+/).filter(Boolean).every(p => compra._buscar.includes(p))

// Una compra puede tener prendas en distintos estados: aparece en cada pestaña que le corresponde
const conEstado = (...estados) => (c) => c.prendas.some(p => estados.includes(p.estado))
export const PESTANAS_PEDIDOS = [
  { clave: 'todos', etiqueta: 'Todos', cumple: () => true },
  { clave: 'verificar', etiqueta: 'Pagos a verificar', cumple: (c) => c.enRevision },
  { clave: 'nuevos', etiqueta: 'Nuevos', cumple: conEstado('creado') },
  { clave: 'proceso', etiqueta: 'En proceso', cumple: conEstado('en proceso') },
  { clave: 'aceptados', etiqueta: 'Para entregar', cumple: conEstado('aceptado') },
  { clave: 'entregados', etiqueta: 'Entregados', cumple: conEstado('entregado') },
  { clave: 'anulados', etiqueta: 'Rechazados y cancelados', cumple: conEstado('rechazado', 'cancelado') },
  { clave: 'deben', etiqueta: 'Sin pagar', cumple: (c) => c.debe > 0 },
]

// Primero se acepta lo que falta aceptar; después se entrega
export const siguientePaso = (compra) => {
  const porAceptar = compra.prendas.filter(p => ['creado', 'en proceso'].includes(p.estado))
  if (porAceptar.length) return { estado: 'aceptado', texto: 'Aceptar', prendas: porAceptar }
  const porEntregar = compra.prendas.filter(p => p.estado === 'aceptado')
  return porEntregar.length ? { estado: 'entregado', texto: 'Entregar', prendas: porEntregar } : null
}

// Poco stock: algún talle con menos de esta cantidad
export const STOCK_BAJO = 5
export const totalStock = (modelo) => modelo.items.reduce((t, i) => t + Math.max(0, Number(i.cantidad)), 0)
export const PESTANAS_STOCK = [
  { clave: 'todos', etiqueta: 'Todos', cumple: () => true },
  { clave: 'poco', etiqueta: 'Poco stock', cumple: (m) => totalStock(m) > 0 && m.items.some(i => i.cantidad < STOCK_BAJO) },
  { clave: 'agotados', etiqueta: 'Sin stock', cumple: (m) => totalStock(m) === 0 },
]
