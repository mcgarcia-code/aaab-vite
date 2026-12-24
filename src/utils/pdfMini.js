// PDF de una fecha de mini: sede, horario, equipos y árbitros
import { ramasEquipo, fechaLarga } from '@/utils/sedesMini'

const escapar = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const celda = 'padding:7px 9px;border:1px solid #cbd5e1;vertical-align:top;'

const filaSede = (s) => {
  const arbitros = s.arbitros.filter(a => a.rechazo === null).map(a => escapar(a.nombre))
  const lugar = [s.cancha, s.direccion].filter(Boolean).map(escapar).join(' · ')
  return `
  <tr style="page-break-inside:avoid;">
    <td style="${celda}"><strong>${escapar(s.sede)}</strong>${lugar ? `<div style="color:#64748b;font-size:10px;">${lugar}</div>` : ''}</td>
    <td style="${celda}white-space:nowrap;">${escapar([s.desde, s.hasta].filter(Boolean).join(' a ') || '-')}</td>
    <td style="${celda}font-size:10px;">${s.equipos.map(e => `${escapar(e.nombre)} <span style="color:#64748b;">${escapar(ramasEquipo(e))}</span>`).join('<br>')}</td>
    <td style="${celda}font-weight:bold;">${s.suspendida ? '<span style="color:#dc2626;">SUSPENDIDA</span>' : arbitros.join('<br>') || '<span style="color:#dc2626;">Sin designar</span>'}</td>
  </tr>`
}

export const htmlMini = (mini, logo = '') => `
  <div style="display:flex;align-items:center;gap:14px;border-bottom:3px solid #dc2626;padding-bottom:12px;margin-bottom:14px;">
    ${logo ? `<img src="${logo}" alt="AAAB" style="height:52px;">` : ''}
    <div>
      <div style="font-size:19px;font-weight:bold;color:#dc2626;">Designaciones de mini</div>
      <div style="font-size:13px;color:#334155;">${escapar(fechaLarga(mini.fecha))} de ${escapar(mini.fecha.slice(0, 4))}</div>
    </div>
  </div>
  <table style="width:100%;border-collapse:collapse;font-size:12px;">
    <thead><tr style="background:#0f172a;color:#fff;text-align:left;">
      ${['Sede', 'Horario', 'Equipos', 'Árbitro'].map(t => `<th style="padding:7px 9px;">${t}</th>`).join('')}
    </tr></thead>
    <tbody>${mini.sedes.map(filaSede).join('')}</tbody>
  </table>`
