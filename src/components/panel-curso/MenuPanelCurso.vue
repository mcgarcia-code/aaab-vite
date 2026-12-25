<template>
  <MenuDelPanel :nombre="nombreFormateado" :subtitulo="subtituloAlumno" :foto="urlFoto" :enlaces="enlaces" :grupos="gruposModulos" ejemplo="agenda"
                @cambiar-foto="abrirSelectorFoto" @salir="cerrarSesion" @error-foto="e => { e.target.src = FOTO_POR_DEFECTO }" />
</template>

<script setup>
import { inject } from 'vue'
import { useHead } from '@unhead/vue'
import { FOTO_POR_DEFECTO } from '@/composables/useCursoArbitro'
import MenuDelPanel from '@/components/comunes/MenuDelPanel.vue'

useHead({ title: 'Menú | Panel del Curso AAAB' })

// Foto, datos y acciones de perfil: los maneja PanelCurso (recorte de la foto y cierre de sesión)
const { urlFoto, abrirSelectorFoto, cerrarSesion, nombreFormateado, subtituloAlumno, gruposModulos } = inject('panelCurso')
const enlaces = [
  { to: '/panel-curso/datos-curso', icono: 'bi-person-lines-fill', texto: 'Datos personales' },
  { to: '/panel-curso/credencial-curso', icono: 'bi-person-badge', texto: `Credencial digital · ${new Date().getFullYear()}` },
]
</script>
