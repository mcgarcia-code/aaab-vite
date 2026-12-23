import { ref } from 'vue'
import { cargarHtml2pdf } from '@/utils/librerias'
import { fechaArg } from '@/utils/fechas'
import { DECISIONES, PARTES_PARTIDO, colorTag, formatearTiempo, resumenJugada, slug } from '@/utils/aaabTv'

// PDF "Estadísticas del partido": se genera en el navegador (no se guarda en ningún servidor), con el
// mismo estilo que el Informe de Partido. Recibe las estadísticas de estadisticasDeTags (utils/aaabTv.js).
// Lo usa el Análisis de AAAB TV; la misma función sirve para la solapa Estadísticas de una observación.

const ROJO = '#dc2626'
const GRIS = '#64748b'
const BORDE = '#e5e7eb'
const COLOR_DECISION = { correcta: '#16a34a', incorrecta: '#dc2626', a_revisar: '#ca8a04' }

// Todo texto que escribe un usuario se escapa antes de armar el HTML
const escapar = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const minuto = (segundos) => (segundos === null ? '—' : formatearTiempo(segundos))
const titulo = (texto) =>
  `<h2 style="font-size:13px;text-transform:uppercase;color:#0f172a;margin:20px 0 8px;padding-bottom:4px;border-bottom:2px solid ${ROJO};">${texto}</h2>`

const tarjeta = (valor, etiqueta, color = '#0f172a') => `
  <td style="width:20%;padding:4px;">
    <div style="border:1px solid ${BORDE};border-radius:8px;padding:10px 6px;text-align:center;background:#f8fafc;">
      <div style="font-size:22px;font-weight:bold;color:${color};">${valor}</div>
      <div style="font-size:10px;color:${GRIS};text-transform:uppercase;margin-top:2px;">${etiqueta}</div>
    </div>
  </td>`

const datosPartido = ({ partido, fecha, arbitros, observador, partes = [] }) => `
  <table style="width:100%;border-collapse:collapse;font-size:12px;">
    ${[
      ['Partido', partido || 'Sin nombre'],
      ...(partes.length ? [['Incluye', partes.map(p => PARTES_PARTIDO[p].nombre).join(', ')]] : []),
      ['Fecha', fecha ? fechaArg(fecha) : 'Sin fecha'],
      ['Árbitros', arbitros.length ? arbitros.join(', ') : 'Sin árbitros marcados'],
      ['Análisis de', observador || '—']
    ].map(([e, v]) => `
      <tr>
        <td style="padding:6px 10px;border:1px solid ${BORDE};background:#f8f9fa;font-weight:bold;width:28%;color:#334155;">${e}</td>
        <td style="padding:6px 10px;border:1px solid ${BORDE};">${escapar(v)}</td>
      </tr>`).join('')}
  </table>`

const resumen = (e) => `
  <table style="width:100%;border-collapse:collapse;margin-top:4px;"><tr>
    ${tarjeta(e.total, 'Situaciones')}
    ${tarjeta(e.porDecision.correcta, 'Correctas', COLOR_DECISION.correcta)}
    ${tarjeta(e.porDecision.incorrecta, 'Incorrectas', COLOR_DECISION.incorrecta)}
    ${tarjeta(e.porDecision.a_revisar, 'A revisar', COLOR_DECISION.a_revisar)}
    ${tarjeta(e.porcentajeCorrectas === null ? '—' : `${e.porcentajeCorrectas}%`, '% de correctas')}
  </tr></table>
  ${e.conSancion ? `<p style="font-size:11px;color:${GRIS};margin:6px 4px 0;">Sanción aplicada igual a la que correspondía: ${e.sancionAcertada} de ${e.conSancion}.</p>` : ''}
  ${e.valoradas < e.total ? `<p style="font-size:11px;color:${GRIS};margin:4px 4px 0;">${e.total - e.valoradas} sin decisión marcada: el porcentaje se calcula sobre las ${e.valoradas} que la tienen.</p>` : ''}`

const porSituacion = (e) => {
  const maximo = Math.max(1, ...e.porEtiqueta.map(x => x.cantidad))
  const celda = 'padding:6px 8px;border-bottom:1px solid #f1f5f9;'
  return `
  <table style="width:100%;border-collapse:collapse;font-size:12px;">
    <thead><tr style="color:${GRIS};font-size:10px;text-transform:uppercase;text-align:left;">
      <th style="padding:4px 8px;">Situación</th><th style="padding:4px 8px;width:34%;"></th>
      <th style="padding:4px 8px;text-align:center;">Total</th>
      ${Object.values(DECISIONES).map(d => `<th style="padding:4px 8px;text-align:center;">${d.etiqueta}</th>`).join('')}
    </tr></thead>
    <tbody>
      ${e.porEtiqueta.map(x => `
      <tr style="page-break-inside:avoid;">
        <td style="${celda}font-weight:bold;">
          <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${colorTag(x.color).solido};margin-right:6px;"></span>${escapar(x.etiqueta)}
        </td>
        <td style="${celda}">
          <div style="height:8px;border-radius:4px;background:#f1f5f9;">
            <div style="height:8px;border-radius:4px;width:${Math.round((x.cantidad / maximo) * 100)}%;background:${colorTag(x.color).solido};"></div>
          </div>
        </td>
        <td style="${celda}text-align:center;font-weight:bold;">${x.cantidad}</td>
        ${Object.keys(DECISIONES).map(d => `<td style="${celda}text-align:center;font-weight:bold;color:${x[d] ? COLOR_DECISION[d] : '#cbd5e1'};">${x[d]}</td>`).join('')}
      </tr>`).join('')}
    </tbody>
  </table>`
}

const porArbitro = (e) => {
  const celda = 'padding:6px 8px;border-bottom:1px solid #f1f5f9;'
  return `
  <table style="width:100%;border-collapse:collapse;font-size:12px;">
    <thead><tr style="color:${GRIS};font-size:10px;text-transform:uppercase;text-align:left;">
      <th style="padding:4px 8px;">Árbitro que decidió</th>
      <th style="padding:4px 8px;text-align:center;">Decisiones</th>
      ${Object.values(DECISIONES).map(d => `<th style="padding:4px 8px;text-align:center;">${d.etiqueta}</th>`).join('')}
      <th style="padding:4px 8px;text-align:center;">% correctas</th>
    </tr></thead>
    <tbody>
      ${e.porArbitro.map(a => {
        const valoradas = Object.keys(DECISIONES).reduce((n, d) => n + a[d], 0)
        const pct = valoradas ? Math.round((a.correcta / valoradas) * 100) + '%' : '—'
        return `
      <tr style="page-break-inside:avoid;">
        <td style="${celda}font-weight:bold;">${escapar(a.nombre)}</td>
        <td style="${celda}text-align:center;font-weight:bold;">${a.total}</td>
        ${Object.keys(DECISIONES).map(d => `<td style="${celda}text-align:center;font-weight:bold;color:${a[d] ? COLOR_DECISION[d] : '#cbd5e1'};">${a[d]}</td>`).join('')}
        <td style="${celda}text-align:center;font-weight:bold;">${pct}</td>
      </tr>`
      }).join('')}
    </tbody>
  </table>`
}

const porTramo = (e) => {
  if (!e.tramos.length) return `<p style="font-size:12px;color:${GRIS};">Ninguna situación tiene minuto (falta sincronizar el video).</p>`
  const maximo = Math.max(1, ...e.tramos.map(t => t.cantidad))
  return `
  <table style="width:100%;border-collapse:collapse;"><tr style="vertical-align:bottom;">
    ${e.tramos.map(t => `
    <td style="padding:0 3px;text-align:center;">
      <div style="font-size:11px;font-weight:bold;margin-bottom:2px;">${t.cantidad}</div>
      <div style="height:${Math.max(3, Math.round((t.cantidad / maximo) * 70))}px;background:${t.cantidad ? ROJO : '#e2e8f0'};border-radius:3px 3px 0 0;"></div>
    </td>`).join('')}
  </tr><tr>
    ${e.tramos.map(t => `<td style="padding:3px;text-align:center;font-size:9px;color:${GRIS};border-top:1px solid #cbd5e1;">${Math.round(t.desde / 60)}'–${Math.round(t.hasta / 60)}'</td>`).join('')}
  </tr></table>`
}

// numeros: { idTag: número } con la numeración del Análisis (los clips sin ubicar no tienen); sin él, 1, 2, 3…
const detalle = (e, numeros = null) => {
  const numero = (s, i) => (numeros ? numeros[s.id] ?? '—' : i + 1)
  const celda = 'padding:5px 8px;border-bottom:1px solid #f1f5f9;vertical-align:top;'
  // Con comentario, la fila de la situación no lleva borde: el comentario va pegado abajo
  const fila = (s) => (s.comentario ? celda.replace('border-bottom:1px solid #f1f5f9;', '') : celda)
  return `
  <table style="width:100%;border-collapse:collapse;font-size:11px;">
    <thead><tr style="background:#f8fafc;color:${GRIS};font-size:10px;text-transform:uppercase;text-align:left;">
      <th style="padding:6px 8px;width:6%;">N°</th>
      <th style="padding:6px 8px;width:10%;">Minuto</th><th style="padding:6px 8px;width:22%;">Situación</th>
      <th style="padding:6px 8px;width:14%;">Decisión</th><th style="padding:6px 8px;width:22%;">Árbitros</th>
      <th style="padding:6px 8px;">Jugada</th>
    </tr></thead>
    <tbody>
      ${e.situaciones.map((s, i) => `
      <tr style="page-break-inside:avoid;">
        <td style="${fila(s)}font-weight:bold;color:${ROJO};">${numero(s, i)}</td>
        <td style="${fila(s)}font-weight:bold;">${minuto(s.momento)}${PARTES_PARTIDO[s.parte] ? `<div style="font-size:9px;font-weight:normal;color:${GRIS};">${PARTES_PARTIDO[s.parte].corto}</div>` : ''}</td>
        <td style="${fila(s)}">
          <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${colorTag(s.color).solido};margin-right:5px;"></span>${escapar(s.etiqueta)}
        </td>
        <td style="${fila(s)}font-weight:bold;color:${COLOR_DECISION[s.decision] || GRIS};">${s.decision ? DECISIONES[s.decision].etiqueta : '—'}</td>
        <td style="${fila(s)}">${escapar(s.arbitros.map(a => a.nombre).join(', ')) || '—'}</td>
        <td style="${fila(s)}color:#334155;">${escapar(resumenJugada(s.jugada, s.arbitros)) || '—'}</td>
      </tr>${s.comentario ? `
      <tr style="page-break-inside:avoid;">
        <td colspan="2" style="${celda}"></td>
        <td colspan="4" style="${celda}padding-top:0;color:#334155;font-style:italic;white-space:pre-wrap;">${escapar(s.comentario)}</td>
      </tr>` : ''}`).join('')}
    </tbody>
  </table>`
}

// HTML del PDF (separado para poder revisarlo sin generar el archivo)
export const htmlEstadisticas = ({ partido, fecha, observador, estadisticas: e, numeros = null }) => `
  <div style="display:flex;align-items:center;gap:14px;border-bottom:3px solid ${ROJO};padding-bottom:14px;margin-bottom:16px;">
    <img src="https://arbitroshandball.com.ar/logo.png" alt="AAAB" style="height:56px;" crossorigin="anonymous"
         onerror="this.style.display='none'">
    <div>
      <h1 style="margin:0;font-size:20px;color:${ROJO};">Estadísticas del partido${e.partes?.length ? ' completo' : ''}</h1>
      <p style="margin:2px 0 0;font-size:12px;color:${GRIS};">Asociación Argentina de Árbitros de Balonmano · AAAB TV</p>
    </div>
  </div>
  ${datosPartido({ partido, fecha, arbitros: e.arbitros, observador, partes: e.partes || [] })}
  ${titulo('Resumen')}
  ${resumen(e)}
  ${e.porEtiqueta.length ? `${titulo('Por situación')}${porSituacion(e)}` : ''}
  ${e.porArbitro.length ? `${titulo('Por árbitro')}${porArbitro(e)}` : ''}
  ${titulo('Situaciones cada 10 minutos')}
  ${porTramo(e)}
  ${e.situaciones.length ? `${titulo('Detalle de las situaciones')}${detalle(e, numeros)}` : ''}
  <div style="margin-top:20px;font-size:10px;color:#94a3b8;border-top:1px solid ${BORDE};padding-top:8px;">
    Generado con AAAB TV el ${escapar(new Date().toLocaleDateString('es-AR'))}.
    Los minutos son del reloj del partido (en vivo) o del video sincronizado con el pitazo. En el partido completo se
    acumulan: el 2.º tiempo arranca en el 30' y los alargues en el 60' y el 65'.
  </div>`

export function usePdfEstadisticas() {
  const generando = ref(false)

  // datos: { partido, fecha, observador, estadisticas, numeros? } (estadisticas = estadisticasDeTags(...);
  // numeros: la numeración de los clips del Análisis, { idTag: número })
  const descargarPdfEstadisticas = async ({ partido, fecha, observador, estadisticas: e, numeros = null }) => {
    generando.value = true
    try {
      const contenedor = document.createElement('div')
      contenedor.style.padding = '24px'
      contenedor.style.fontFamily = 'Arial, Helvetica, sans-serif'
      contenedor.style.color = '#111'
      contenedor.innerHTML = htmlEstadisticas({ partido, fecha, observador, estadisticas: e, numeros })

      const opciones = {
        margin: 10,
        // Partido unificado: estadisticas-partido-completo-…
        filename: `estadisticas-${e.partes?.length ? 'partido-completo-' : ''}${slug(partido || '') || 'partido'}-${fecha || 'sin-fecha'}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'], avoid: 'tr' }
      }
      await (await cargarHtml2pdf())().set(opciones).from(contenedor).save()
      return { ok: true }
    } catch (err) {
      console.error('Error al generar el PDF de estadísticas:', err)
      return { ok: false, message: 'No se pudo generar el PDF. Intentá de nuevo.' }
    } finally {
      generando.value = false
    }
  }

  return { generando, descargarPdfEstadisticas }
}
