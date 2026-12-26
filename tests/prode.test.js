import { describe, it, expect } from 'vitest'
import { diaInicial, diasDe, EQUIPOS, estadoActual, golesValidos, nombreDia, nombreLugar, ordenSugerido, puntosDe, sumarSegundos, tablaPorGrupos } from '@/utils/prode'

const CONFIG = { puntos_ganador: 3, puntos_diferencia: 2, margen_diferencia: 2, puntos_exacto: 5, puntos_campeon: 15 }

describe('prode', () => {
  it('son 32 equipos', () => expect(Object.keys(EQUIPOS)).toHaveLength(32))

  it('suma los puntos como el back', () => {
    const casos = [[[28, 25], 10], [[29, 25], 5], [[31, 24], 3], [[25, 28], 0], [[28, 28], 0]]
    casos.forEach(([pronostico, puntos]) => expect(puntosDe(pronostico, [28, 25], CONFIG)).toBe(puntos))
    expect(puntosDe([25, 25], [30, 30], CONFIG)).toBe(5)
  })

  it('nombra los lugares que todavía no se conocen', () => {
    expect(['ARG', '1A', '4H', '2M3', '1P2', 'GQF1', 'PSF2', 'GPM1'].map(nombreLugar)).toEqual([
      'Argentina', '1.º grupo A', '4.º grupo H', '2.º principal III', '1.º Presidente II', 'Ganador cuartos 1', 'Perdedor semifinal 2', 'Ganador 5 al 8 (1)'
    ])
  })

  it('un partido abierto se cierra a la hora exacta', () => {
    const p = { estado: 'abierto', inicio: '2027-01-14 14:00:00' }
    expect(estadoActual(p, '2027-01-14 13:59:59')).toBe('abierto')
    expect(estadoActual(p, '2027-01-14 14:00:00')).toBe('jugando')
    expect(sumarSegundos('2027-01-14 23:59:58', 3)).toBe('2027-01-15 00:00:01')
  })

  it('abre en el día de hoy, en el próximo o en el último', () => {
    const dias = diasDe([{ inicio: '2027-01-15 14:00:00' }, { inicio: '2027-01-13 13:30:00' }, { inicio: '2027-01-13 16:30:00' }])
    expect(dias).toEqual(['2027-01-13', '2027-01-15'])
    expect(['2026-12-26 10:00:00', '2027-01-14 10:00:00', '2027-02-10 10:00:00'].map(a => diaInicial(dias, a))).toEqual(['2027-01-13', '2027-01-15', '2027-01-15'])
    expect(nombreDia('2027-01-14')).toBe('Jue 14/1')
  })

  it('sugiere el orden del grupo y avisa si hay empate en puntos', () => {
    const jugado = (local, visitante, goles_local, goles_visitante) => ({ estado: 'terminado', local, visitante, goles_local, goles_visitante })
    const { orden, hayEmpate, datos } = ordenSugerido(['ARG', 'BRA', 'FRA'], [jugado('ARG', 'BRA', 28, 25), jugado('FRA', 'ARG', 35, 25), jugado('BRA', 'FRA', 20, 20)])
    expect(orden).toEqual(['FRA', 'ARG', 'BRA'])
    expect(datos.ARG).toEqual({ puntos: 2, dif: -7, goles: 53 })
    expect(hayEmpate).toBe(false)
  })

  it('arma la tabla de cada grupo de árbitros con sus puestos', () => {
    const fila = (id, puesto, grupo, yo = false) => ({ id, puesto, grupo, yo })
    const grupos = tablaPorGrupos([fila(1, 1, 'Grupo 10'), fila(2, 2, 'Grupo 3 A'), fila(3, 2, 'Grupo 3 A'), fila(4, 4, null), fila(5, 5, 'Grupo 3 A'), fila(6, 6, 'Grupo 4', true)])
    expect(grupos.map(g => g.nombre)).toEqual(['Grupo 4', 'Grupo 3 A', 'Grupo 10', 'Sin grupo'])
    expect(grupos[1].filas.map(f => f.puestoGrupo)).toEqual([1, 1, 3])
  })

  it('acepta solo goles de 0 a 99', () => {
    expect(['0', '30', '', '100', '-1', 'a', null].map(golesValidos)).toEqual([0, 30, null, null, null, null, null])
  })
})
