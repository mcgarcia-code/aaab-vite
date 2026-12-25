import { expect, it } from 'vitest'
import { cuitValido } from '@/utils/cuit'

it('valida el CUIT con el dígito verificador', () => {
  expect(cuitValido('30-50001091-2')).toBe(true)
  expect(cuitValido('30500010912')).toBe(true)
  for (const mal of ['30500010913', '3050001091', '', null, 'abc']) expect(cuitValido(mal), String(mal)).toBe(false)
})
