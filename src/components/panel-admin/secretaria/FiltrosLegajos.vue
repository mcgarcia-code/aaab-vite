<template>
  <div class="caja-filtros radio-12 border p-3">
    <fieldset v-for="s in secciones" :key="s.titulo" class="seccion">
      <legend class="small fw-bold text-uppercase text-muted mb-2">{{ s.titulo }}</legend>
      <div class="row g-2">
        <div v-for="c in s.campos" :key="c.campo" class="col-6 col-md-4 col-xl-2">
          <label :for="`filtro-legajo-${c.campo}`" class="small fw-bold mb-1">{{ c.etiqueta }}</label>
          <select v-if="c.opciones" :id="`filtro-legajo-${c.campo}`" :value="filtros[c.campo] ?? ''" class="form-select form-select-sm shadow-none" @change="filtros[c.campo] = $event.target.value">
            <option value="">Todos</option>
            <option v-for="o in c.opciones" :key="o.valor" :value="o.valor">{{ o.texto }}</option>
          </select>
          <input v-else :id="`filtro-legajo-${c.campo}`" v-model="filtros[c.campo]" class="form-control form-control-sm shadow-none" :placeholder="c.ejemplo">
        </div>
      </div>
    </fieldset>
  </div>
</template>

<script setup>
import { computed } from 'vue'

// Los filtros que no están a la vista en Legajos. filtros: objeto reactivo de la pantalla ({ campo: valor })
const filtros = defineModel('filtros', { type: Object, required: true })
const props = defineProps({
  grupos: { type: Array, required: true },
  subgrupos: { type: Array, required: true },
  provincias: { type: Array, required: true },
  localidades: { type: Array, required: true }
})

const SI_NO = [{ valor: 'SI', texto: 'Sí' }, { valor: 'NO', texto: 'No' }]
const DISPONIBILIDAD = [{ valor: 'FT', texto: 'Todo el día' }, { valor: 'OTROS', texto: 'Otros horarios' }, { valor: 'NO', texto: 'No disponible' }]
const deTextos = (lista) => lista.map(t => ({ valor: t, texto: t }))
const deLugares = (lista) => lista.map(l => ({ valor: l.id, texto: l.nombre }))

const secciones = computed(() => [
  { titulo: 'Clasificación', campos: [
    { campo: 'grupo', etiqueta: 'Grupo', opciones: deTextos(props.grupos) },
    { campo: 'subgrupo', etiqueta: 'Subgrupo', opciones: deTextos(props.subgrupos) },
    { campo: 'rol', etiqueta: 'Rol', opciones: [{ valor: 1, texto: 'Árbitro' }, { valor: 2, texto: 'Observador' }, { valor: 4, texto: 'Coordinador' }, { valor: 0, texto: 'Ninguno' }] },
    { campo: 'es_activo', etiqueta: 'Activo', opciones: SI_NO },
    { campo: 'apto_medico', etiqueta: 'Apto médico', opciones: SI_NO },
    { campo: 'genero', etiqueta: 'Género', opciones: [{ valor: 'femenino', texto: 'Femenino' }, { valor: 'masculino', texto: 'Masculino' }, { valor: 'x', texto: 'X' }, { valor: 'otro', texto: 'Otro' }] },
    { campo: 'fecha_ingreso', etiqueta: 'Fecha de ingreso', ejemplo: '03/2020' },
    { campo: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', ejemplo: '1994' },
  ] },
  { titulo: 'Ubicación y contacto', campos: [
    { campo: 'provincia', etiqueta: 'Provincia', opciones: deLugares(props.provincias) },
    { campo: 'localidad', etiqueta: 'Localidad', opciones: deLugares(props.localidades) },
    { campo: 'zona', etiqueta: 'Zona' },
    { campo: 'direccion', etiqueta: 'Dirección' },
    { campo: 'telefonocontacto', etiqueta: 'Tel. de contacto' },
    { campo: 'parentescocontacto', etiqueta: 'Parentesco' },
  ] },
  { titulo: 'Disponibilidad y movilidad', campos: [
    { campo: 'disponibilidad_sabado', etiqueta: 'Sábado', opciones: DISPONIBILIDAD },
    { campo: 'disponibilidad_sabado_desde', etiqueta: 'Sábado desde', ejemplo: '10:00' },
    { campo: 'disponibilidad_sabado_hasta', etiqueta: 'Sábado hasta', ejemplo: '20:00' },
    { campo: 'disponibilidad_domingo', etiqueta: 'Domingo', opciones: DISPONIBILIDAD },
    { campo: 'disponibilidad_domingo_desde', etiqueta: 'Domingo desde', ejemplo: '10:00' },
    { campo: 'disponibilidad_domingo_hasta', etiqueta: 'Domingo hasta', ejemplo: '20:00' },
    { campo: 'movilidad', etiqueta: 'Movilidad', ejemplo: 'auto' },
  ] },
  { titulo: 'Handball y vínculos', campos: [
    { campo: 'juega_handball', etiqueta: 'Juega', opciones: SI_NO },
    { campo: 'donde_juega', etiqueta: 'Club donde juega' },
    { campo: 'categoria_handball', etiqueta: 'Categoría' },
    { campo: 'tiene_familiares', etiqueta: 'Familiares o DT', opciones: SI_NO },
    { campo: 'familiares_texto', etiqueta: 'Club de familiares o DT' },
    { campo: 'ex_jugador', etiqueta: 'Ex-jugador', opciones: SI_NO },
    { campo: 'club_ex_jugador', etiqueta: 'Último club' },
    { campo: 'identifica_club', etiqueta: 'Se identifica', opciones: SI_NO },
    { campo: 'clubes_identifica_texto', etiqueta: 'Con qué club' },
    { campo: 'observaciones', etiqueta: 'Observaciones' },
  ] },
])
</script>

<style scoped>
.caja-filtros { background: var(--o-superficie, #f8fafc); }
.seccion + .seccion { margin-top: 1rem; }
</style>
