// "Reunión Mensual Profesor" → "Profesor": en las clases del curso alcanza con el rol
export const nombreRol = (etiqueta) => {
  const corto = String(etiqueta || '').replace(/^reuni[oó]n mensual\s+/i, '')
  return corto.charAt(0).toUpperCase() + corto.slice(1)
}

// Quién dicta la clase, con su rol si lo tiene: "Pérez, Ana (Profesor)"
export const docenteConRol = (d) => (d.rol ? `${d.nombre} (${nombreRol(d.rol)})` : d.nombre)
