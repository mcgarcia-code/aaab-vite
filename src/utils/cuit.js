export const soloNumeros = (texto) => String(texto ?? '').replace(/\D/g, '')

// 11 números y dígito verificador correcto (misma cuenta que facturacion.php en el back)
export const cuitValido = (cuit) => {
  const numeros = soloNumeros(cuit)
  if (numeros.length !== 11) return false
  const suma = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((total, peso, i) => total + peso * Number(numeros[i]), 0)
  const digito = 11 - (suma % 11)
  return (digito === 11 ? 0 : digito) === Number(numeros[10])
}
