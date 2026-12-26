<template>
  <ModalBase :show="show" titulo="Categorías" icono="edit" colorIcono="bg-danger-subtle text-danger" maxWidth="480px" @close="emit('close')">
    <div class="text-start">
      <PestanasSeccion v-model="tipo" :pestanas="PESTANAS" llenar class="mb-3" />
      <form class="d-flex gap-2 mb-3" @submit.prevent="agregar">
        <input v-model.trim="nueva" maxlength="80" class="form-control shadow-none" placeholder="Nueva categoría" aria-label="Nueva categoría">
        <button type="submit" class="btn btn-danger rounded-pill fw-bold px-3" :disabled="!nueva || guardando">Agregar</button>
      </form>
      <p v-if="!visibles.length" class="small text-muted text-center mb-0">Todavía no hay categorías.</p>
      <ul v-else class="list-unstyled border rounded-3 mb-0">
        <li v-for="c in visibles" :key="c.id" class="fila px-3 py-2">
          <form v-if="editada?.id === c.id" class="d-flex gap-2" @submit.prevent="guardar(editada)">
            <input v-model.trim="editada.nombre" maxlength="80" class="form-control form-control-sm shadow-none" aria-label="Nombre de la categoría">
            <button type="submit" class="btn btn-danger btn-sm rounded-pill fw-bold px-3" :disabled="!editada.nombre || guardando">Guardar</button>
          </form>
          <div v-else class="d-flex align-items-center gap-2">
            <span class="flex-grow-1 text-break">{{ c.nombre }}</span>
            <button type="button" class="btn btn-light btn-sm border rounded-pill px-3 solo-icono" title="Cambiar el nombre" :aria-label="`Cambiar el nombre de ${c.nombre}`" @click="editada = { ...c }"><i class="bi bi-pencil" aria-hidden="true"></i></button>
            <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger px-3 solo-icono" title="Eliminar" :aria-label="`Eliminar ${c.nombre}`" @click="confirmarEliminar(c)"><i class="bi bi-trash" aria-hidden="true"></i></button>
          </div>
        </li>
      </ul>
    </div>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'

// Emite "cambio" cuando se agregó, renombró o eliminó una
const props = defineProps({
  show: { type: Boolean, default: false },
  categorias: { type: Array, default: () => [] }
})
const emit = defineEmits(['close', 'cambio'])
const notificar = inject('notificar')
const toast = inject('toast')

const PESTANAS = [{ clave: 'egreso', etiqueta: 'De egresos' }, { clave: 'ingreso', etiqueta: 'De ingresos' }]
const tipo = ref('egreso')
const nueva = ref('')
const editada = ref(null) // { id, tipo, nombre }
const guardando = ref(false)
const visibles = computed(() => props.categorias.filter(c => c.tipo === tipo.value))
watch([() => props.show, tipo], () => {
  nueva.value = ''
  editada.value = null
})

const enviar = async (action, payload, titulo) => {
  guardando.value = true
  try {
    const res = await api.post({ entity: 'caja', action, payload })
    if (!res.ok) throw new Error(res.message || 'El servidor rechazó la solicitud.')
    toast({ titulo, mensaje: payload.nombre || '', tipo: 'success' })
    nueva.value = ''
    editada.value = null
    emit('cambio')
  } catch (err) {
    toast({ titulo: 'No se guardó', mensaje: err.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}
const guardar = (c) => enviar('guardarCategoriaCaja', c, 'Categoría guardada')
const agregar = () => nueva.value && guardar({ tipo: tipo.value, nombre: nueva.value })
const confirmarEliminar = (c) => notificar({
  titulo: '¿Eliminar la categoría?',
  mensaje: `«${c.nombre}» deja de ofrecerse. Los movimientos que ya la tienen no cambian.`,
  tipo: 'danger',
  textoConfirmar: 'Eliminar',
  alConfirmar: () => enviar('eliminarCategoriaCaja', { id: c.id }, 'Categoría eliminada')
})
</script>

<style scoped>
.fila + .fila { border-top: 1px solid var(--bs-border-color); }
</style>
