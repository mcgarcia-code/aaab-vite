<template>
  <div class="login-container d-flex align-items-center justify-content-center px-3">
    <div class="card shadow-lg p-4 p-md-5 login-card animate__animated animate__zoomIn border-0 rounded-4 bg-white">

      <div class="text-center mb-4">
        <img src="@/assets/fotos/logo.png" alt="Logo AAAB" class="logo-img mb-3">
        <h4 class="fw-bold text-danger mb-1">Nueva Contraseña</h4>
        <p class="text-muted small mb-0">Creá una nueva clave para tu cuenta</p>
      </div>

      <div v-if="enlaceInvalido" class="text-center" role="alert">
        <i class="bi bi-clock-history text-danger icono-aviso"></i>
        <h5 class="fw-bold text-dark mt-2">Este enlace ya no sirve</h5>
        <p class="text-muted small mb-3">Venció, ya se usó o está incompleto. Pedí uno nuevo y te llega en unos minutos.</p>
        <router-link to="/olvide-password" class="btn btn-danger w-100 fw-bold py-3 rounded-pill">Pedir otro enlace</router-link>
      </div>

      <form v-else @submit.prevent="guardarNuevaPassword">
        <div class="mb-3">
          <label class="form-label small fw-bold text-dark">Nueva Contraseña</label>
          <InputPassword id="restablecer-password" v-model="password" aria-label="Nueva Contraseña" autocomplete="new-password" class="form-control form-control-lg custom-input shadow-none fs-6" placeholder="••••••••" required minlength="8" :disabled="cargando" />
          <div class="form-text">Al menos 8 caracteres. No puede ser tu DNI.</div>
        </div>

        <div class="mb-4">
          <label class="form-label small fw-bold text-dark">Repetir Contraseña</label>
          <InputPassword id="restablecer-password2" v-model="confirmPassword" aria-label="Repetir Contraseña" autocomplete="new-password" class="form-control form-control-lg custom-input shadow-none fs-6" placeholder="••••••••" required minlength="8" :disabled="cargando" />
        </div>

        <button :disabled="cargando" type="submit" class="btn btn-danger w-100 fw-bold py-3 mt-2 rounded-pill shadow-sm btn-login">
          <span v-if="cargando" class="spinner-border spinner-border-sm me-2"></span>
          {{ cargando ? 'Guardando...' : 'Guardar contraseña' }}
        </button>
      </form>

      <div class="text-center mt-4 border-top border-light-subtle pt-4">
        <p class="text-muted mb-0 texto-075" style="line-height: 1.4;">
          Si tenés algún problema técnico comunicate con <br>
          <a href="mailto:soporte@arbitroshandball.com.ar" class="text-danger fw-bold text-decoration-none support-link">soporte@arbitroshandball.com.ar</a>
        </p>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, inject } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import InputPassword from '@/components/comunes/InputPassword.vue'

useHead({
  title: 'Crear Nueva Contraseña | AAAB'
})

const router = useRouter()
const route = useRoute()

const token = ref(String(route.query.token || ''))
const enlaceInvalido = ref(!token.value)
const password = ref('')
const confirmPassword = ref('')
const cargando = ref(false)

const notificar = inject('notificar')

const guardarNuevaPassword = async () => {
  if (password.value !== confirmPassword.value) {
    notificar({
      titulo: 'Error',
      mensaje: 'Las contraseñas no coinciden.',
      tipo: 'danger'
    })
    return
  }

  if (password.value.length < 8) {
    notificar({
      titulo: 'Contraseña muy corta',
      mensaje: 'La contraseña debe tener al menos 8 caracteres.',
      tipo: 'danger'
    })
    return
  }

  cargando.value = true

  try {
    const res = await api.post({
      entity: 'login_arbitro',
      action: 'resetearPassword',
      payload: {
        token: token.value,
        password: password.value
      }
    })

    if (res.ok && res.payload.success) {
      notificar({
        titulo: '¡Contraseña Actualizada!',
        mensaje: 'Tu clave se cambió con éxito. Ya podés ingresar con tu nueva contraseña.',
        tipo: 'success'
      })

      router.replace('/login-arbitro')
    } else if (res.payload?.vencido) {
      enlaceInvalido.value = true
    } else {
      notificar({
        titulo: 'Error',
        mensaje: res.payload?.message || res.message || 'No se pudo guardar la contraseña.',
        tipo: 'danger'
      })
    }
  } catch (err) {
    console.error("Error al restablecer:", err)
    notificar({
      titulo: 'Error de conexión',
      mensaje: 'No se pudo conectar con el servidor.',
      tipo: 'danger'
    })
  } finally {
    cargando.value = false
  }
}
</script>

<style scoped>
/* ====================================================
   FONDO INSTITUCIONAL (Igual al Login)
   ==================================================== */
.login-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
}

/* ====================================================
   TARJETA Y LOGO
   ==================================================== */
.login-card {
  width: 100%;
  max-width: 420px;
}

.logo-img {
  max-width: 90px;
  filter: drop-shadow(0 4px 6px rgba(0,0,0,0.1));
}

.icono-aviso { font-size: 3rem; }

/* ====================================================
   INPUTS PERSONALIZADOS
   ==================================================== */
:deep(.custom-input) {
  background-color: var(--o-superficie, #f8fafc);
  border: 1px solid var(--o-borde, #e2e8f0);
  transition: all 0.3s ease;
}

:deep(.custom-input:focus) {
  background-color: var(--o-tarjeta, #ffffff);
  border-color: #dc2626;
  box-shadow: 0 0 0 4px rgba(220, 38, 38, 0.15) !important;
}

/* ====================================================
   EFECTOS HOVER (BOTÓN Y LINKS)
   ==================================================== */
.btn-login {
  transition: all 0.3s ease;
}

.btn-login:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 15px rgba(220, 38, 38, 0.3) !important;
  background-color: #b91c1c !important;
}

.support-link {
  transition: color 0.2s ease;
}

.support-link:hover {
  color: var(--o-rojo-texto, #b02a37) !important;
  text-decoration: underline !important;
}

</style>
