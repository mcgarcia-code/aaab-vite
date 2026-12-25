<template>
  <div class="caja-filtros radio-12 border p-3">
    <fieldset v-for="s in secciones" :key="s.titulo" class="seccion">
      <legend class="small fw-bold text-uppercase text-muted mb-2">{{ s.titulo }}</legend>
      <div class="row g-2">
        <div v-for="c in s.campos" :key="c.campo" class="col-6 col-md-4 col-xl-2">
          <label :for="`${prefijo}-${c.campo}`" class="small fw-bold mb-1">{{ c.etiqueta }}</label>
          <select v-if="c.opciones" :id="`${prefijo}-${c.campo}`" :value="filtros[c.campo] ?? ''" class="form-select form-select-sm shadow-none" @change="filtros[c.campo] = $event.target.value">
            <option value="">Todos</option>
            <option v-for="o in c.opciones" :key="o.valor" :value="o.valor">{{ o.texto }}</option>
          </select>
          <input v-else :id="`${prefijo}-${c.campo}`" v-model="filtros[c.campo]" class="form-control form-control-sm shadow-none" :placeholder="c.ejemplo">
        </div>
      </div>
    </fieldset>
  </div>
</template>

<script setup>
// Caja de "Más filtros" de los legajos (árbitros y curso).
// secciones: [{ titulo, campos: [{ campo, etiqueta, opciones?: [{ valor, texto }], ejemplo? }] }]
// filtros: objeto reactivo de la pantalla ({ campo: valor })
const filtros = defineModel('filtros', { type: Object, required: true })
defineProps({
  secciones: { type: Array, required: true },
  prefijo: { type: String, required: true } // para los id de los campos
})
</script>

<style scoped>
.caja-filtros { background: var(--o-superficie, #f8fafc); }
.seccion + .seccion { margin-top: 1rem; }
</style>
