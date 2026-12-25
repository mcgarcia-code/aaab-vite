<template>
  <MenuDelPanel :nombre="nombrePropio(admin.nombre || 'Administrador')" :subtitulo="etiquetaRol(admin.rol)" :grupos="gruposModulos" en-columnas ejemplo="licencias"
                @salir="auth.logout()" />
</template>

<script setup>
import { onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { auth } from '@/api/auth'
import { etiquetaRol } from '@/config/modulosAdmin'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import { nombrePropio } from '@/utils/modulos'
import MenuDelPanel from '@/components/comunes/MenuDelPanel.vue'

useHead({ title: 'Menú | Panel de Gestión AAAB' })

const admin = auth.getUser() || {}
const { cargarPermisos, gruposModulos } = useModulosAdmin()
onMounted(() => cargarPermisos())
</script>
