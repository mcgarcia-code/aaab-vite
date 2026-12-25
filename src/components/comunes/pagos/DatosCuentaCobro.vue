<template>
  <dl class="border rounded-3 p-3 mb-0 small">
    <div v-for="d in datos" :key="d.etiqueta" class="dato d-flex justify-content-between align-items-center gap-2 py-1">
      <div class="min-w-0">
        <dt class="text-muted fw-normal">{{ d.etiqueta }}</dt>
        <dd class="fw-bold text-break mb-0">{{ d.valor }}</dd>
      </div>
      <button v-if="d.copiar" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3 flex-shrink-0" :aria-label="`Copiar ${d.etiqueta}`" @click="copiar(d)">
        {{ copiado === d.etiqueta ? 'Copiado' : 'Copiar' }}
      </button>
    </div>
  </dl>
</template>

<script setup>
import { ref, computed, inject } from 'vue'

// Cuenta a la que se transfiere: { titular, banco, alias, cbu }
const props = defineProps({ cuenta: { type: Object, required: true } })
const toast = inject('toast')

const datos = computed(() => [
  { etiqueta: 'Alias', valor: props.cuenta.alias, copiar: true },
  { etiqueta: 'CBU', valor: props.cuenta.cbu, copiar: true },
  { etiqueta: 'A nombre de', valor: [props.cuenta.titular, props.cuenta.banco].filter(Boolean).join(' · ') }
].filter(d => d.valor))

const copiado = ref('')
const copiar = async (d) => {
  try {
    await navigator.clipboard.writeText(d.valor)
    copiado.value = d.etiqueta
  } catch {
    toast({ titulo: 'No se pudo copiar', mensaje: `Mantené apretado el ${d.etiqueta} para copiarlo.`, tipo: 'warning' })
  }
}
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.dato + .dato { border-top: 1px solid var(--bs-border-color); }
</style>
