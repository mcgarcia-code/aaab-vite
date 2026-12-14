// Imagen "Sin foto" armada en el navegador. Antes se pedía a ui-avatars.com: sin conexión
// (o si ese servicio fallaba) quedaba la imagen rota, y en la credencial ensuciaba la captura.
const svgSinFoto = (fondo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${fondo}"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#fff">SF</text></svg>`

export const fotoSinFoto = (fondo = '#334155') => `data:image/svg+xml,${encodeURIComponent(svgSinFoto(fondo))}`

// Gris pizarra (paneles) y rojo (credencial, curso y lista de legajos)
export const FOTO_SIN_FOTO = fotoSinFoto('#334155')
export const FOTO_SIN_FOTO_ROJA = fotoSinFoto('#dc2626')
