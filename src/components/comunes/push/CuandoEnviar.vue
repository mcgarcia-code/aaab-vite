<template>
  <fieldset>
    <legend class="form-label small fw-bold mb-2">¿Cuándo?</legend>
    <div class="d-flex flex-column flex-sm-row gap-2">
      <label class="opcion-cuando flex-fill" :class="{ activa: !programar }">
        <input :checked="!programar" type="radio" :name="nombre" class="form-check-input mt-0" @change="cambiar(false)">
        <span><i class="bi bi-send me-1"></i>Enviar ahora</span>
      </label>
      <label class="opcion-cuando flex-fill" :class="{ activa: programar }">
        <input :checked="programar" type="radio" :name="nombre" class="form-check-input mt-0" @change="cambiar(true)">
        <span><i class="bi bi-clock me-1"></i>Programar</span>
      </label>
    </div>
    <div v-if="programar" class="mt-2">
      <label :for="`${nombre}-fecha`" class="visually-hidden">Día y hora del envío</label>
      <input
        :id="`${nombre}-fecha`"
        :value="fecha"
        type="datetime-local"
        class="form-control shadow-none"
        :class="{ 'is-invalid': error }"
        :min="minimoProgramable()"
        :max="maximoProgramable()"
        step="300"
        @input="emit('update:fecha', $event.target.value)"
      >
      <div v-if="error" class="invalid-feedback d-block">{{ error }}</div>
      <div v-else-if="fecha" class="form-text">Sale el {{ textoProgramacion(fecha) }} (puede demorar hasta 5 minutos). Hasta entonces la podés cancelar desde el historial.</div>
    </div>
  </fieldset>
</template>

<script setup>
import { minimoProgramable, maximoProgramable, sugerenciaProgramacion, textoProgramacion } from '@/utils/programacion'

// "Enviar ahora" o "Programar" con día y hora. v-model:programar (bool) y v-model:fecha ('AAAA-MM-DDTHH:MM')
const props = defineProps({
  programar: { type: Boolean, default: false },
  fecha: { type: String, default: '' },
  error: { type: String, default: '' },
  nombre: { type: String, default: 'cuando-enviar' }
})
const emit = defineEmits(['update:programar', 'update:fecha'])

const cambiar = (valor) => {
  emit('update:programar', valor)
  if (valor && !props.fecha) emit('update:fecha', sugerenciaProgramacion())
}
</script>

<style scoped>
.opcion-cuando {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid var(--bs-border-color);
  border-radius: 10px;
  cursor: pointer;
  font-size: 0.9rem;
}

.opcion-cuando.activa {
  border-color: var(--bs-danger);
  background: var(--bs-danger-bg-subtle);
}
</style>
