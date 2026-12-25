<template>
  <MenuDelPanel :nombre="nombrePropio(arbitro.nombre)" :subtitulo="`Árbitro · ID ${arbitro.id}`" :foto="urlFoto" :enlaces="enlaces" :grupos="gruposModulos"
                @cambiar-foto="abrirSelectorFoto" @salir="cerrarSesion" @error-foto="onErrorFoto" />
</template>

<script setup>
import { inject } from 'vue'
import { useHead } from '@unhead/vue'
import { auth } from '@/api/auth'
import { useModulosArbitro } from '@/composables/useModulosArbitro'
import { nombrePropio } from '@/utils/modulos'
import MenuDelPanel from '@/components/comunes/MenuDelPanel.vue'

useHead({ title: 'Menú | AAAB' })

// Foto y acciones de perfil: las maneja PanelArbitro (recorte de la foto y cierre de sesión)
const { urlFoto, abrirSelectorFoto, cerrarSesion, onErrorFoto } = inject('panelArbitro')
const { gruposModulos } = useModulosArbitro()
const arbitro = auth.getUser() || {}
const enlaces = [
  { to: '/panel-arbitro/datos', icono: 'bi-person-lines-fill', texto: 'Datos personales' },
  { to: '/panel-arbitro/credencial', icono: 'bi-person-badge', texto: `Credencial digital · ${new Date().getFullYear()}` },
]
</script>
