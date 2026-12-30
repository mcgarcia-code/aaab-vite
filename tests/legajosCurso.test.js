import { expect, it } from 'vitest'
import { camposBuscablesCurso, coincideFiltrosCurso, cursosConAlta } from '@/utils/legajosCurso'
import { coincideBusqueda } from '@/utils/legajos'
import { PESTANAS_INFORMES } from '@/utils/informes'

const alumno = (d) => { const l = { nombre: 'Ana', apellido: 'Gómez', dni: '40.111.222', celular: '11 5555-0000', email: 'a@b.c', usuario: 'agomez', genero: 'F', fecha_nacimiento: '2004-05-10', es_dt: 'NO', dt_clubes: null, ...d }; return { ...l, _buscar: camposBuscablesCurso(l) } }

it('busca inscriptos por nombre, DNI y celular', () => {
  for (const t of ['ana gomez', 'gomez ana', '40111222', '40.111.222', 'agomez', '']) expect(coincideBusqueda(alumno(), t), t).toBe(true)
  expect(coincideBusqueda(alumno(), 'ruiz')).toBe(false)
})
it('aplica los filtros', () => {
  expect(coincideFiltrosCurso(alumno(), { fecha_nacimiento: '2004', es_dt: 'NO', zona: '' })).toBe(true)
  expect(coincideFiltrosCurso(alumno(), { fecha_nacimiento: '10/05/2004' })).toBe(true)
  expect(coincideFiltrosCurso(alumno(), { es_dt: 'SI' })).toBe(false)
  expect(coincideFiltrosCurso(alumno({ zona: 'Sur' }), { zona: 'sur' })).toBe(true)
})
it('reparte los informes en pestañas', () => {
  const en = (i) => PESTANAS_INFORMES.filter(p => p.cumple(i)).map(p => p.clave)
  expect(en({ estado: 'aprobado', cargado_larry: 0 })).toEqual(['todos', 'sin_larry'])
  expect(en({ estado: 'aprobado', cargado_larry: '1' })).toEqual(['todos', 'en_larry'])
  expect(en({ estado: 'desestimado', cargado_larry: 0 })).toEqual(['todos', 'desestimados'])
})

it('los dados de alta se separan por curso y por año', () => {
  const alta = (id, modalidad_curso, anio_curso) => ({ id, modalidad_curso, anio_curso })
  const grupos = cursosConAlta([alta(1, 'anual', 2027), alta(2, 'intensivo', 2027), alta(3, 'anual', 2027), alta(4, 'anual', 2026)])
  expect(grupos.map(g => [g.etiqueta, g.alumnos.map(a => a.id)])).toEqual([
    ['Curso anual 2027', [1, 3]], ['Curso intensivo 2027', [2]], ['Curso anual 2026', [4]],
  ])
})
