// Contenido público de cada curso de la Escuela de Árbitros (vista EscuelaArbitros.vue).
// Las fechas de inscripción no van acá: se cargan en el Tablero del curso.
// price es el valor mientras no se cargue en Pagos del curso; {arancel} en una respuesta se reemplaza por ese valor.
// Lo que queda vacío (materias, docentes, preguntas...) no se muestra.

const anual = {
  subtitulo: 'Hacia la profesionalización integral del arbitraje de handball.',
  descripcionSeo: 'Programa de formación integral anual para árbitros de handball.',
  info: {
    title: 'Ciclo Lectivo 2027',
    description: 'Nuestro programa anual está destinado a personas con conocimientos básicos y experiencia en el Handball, que deseen incorporarse a nuestra plantilla arbitral',
    image: new URL('../assets/fotos/curso-avanzado.webp', import.meta.url).href,
    startDate: 'Abril 2027',
    duration: 'Anual (Abril a Noviembre)',
    modality: 'Presencial',
    schedule: 'Martes de 19:30 a 22:00 hs',
    place: 'A confirmar',
    price: 'Matrícula y cuotas a confirmar',
    detailsLink: '/programas/programa-curso-anual-2027.pdf',
    // El cronograma publicado era el de 2026: cuando esté el de 2027, va en scheduleLink y aparece el botón
    scheduleLink: '',
  },
  materias: [
    {
      title: 'Aspectos Reglamentarios',
      icon: 'bi-book',
      description: 'Estudio profundo de las 18 reglas del Reglamento de Handball.',
      details: 'Exámenes parciales y examen final integrador (75% aprobación).'
    },
    {
      title: 'Preparación Física',
      icon: 'bi-lightning-charge',
      description: 'Entrenamiento específico anual para alcanzar los estándares de rendimiento exigidos.',
      details: 'Evaluación mediante Shuttle Run Test (Mujeres 8.5 / Hombres 9.5 / Hombres de 45 años o más 8.5).'
    },
    {
      title: 'Análisis de Video y Gestoformas',
      icon: 'bi-camera-video',
      description: 'Taller de gestoformas, silbato y video-tests para unificación de criterios.',
      details: 'Aprobación mediante el 50% de los video-tests realizados.'
    },
    {
      title: 'Espacios de Encuentro',
      icon: 'bi-people',
      description: 'Charlas con psicólogos deportivos, árbitros referentes y entrenadores de formativas.',
      details: 'Módulo formativo sin examen (Asistencia obligatoria del 75%).'
    }
  ],
  practica: 'Experiencia arbitral en encuentros de Mini Handball, amistosos en receso invernal y pretemporada de verano del año siguiente.',
  docentes: [
    {
      name: 'Mariana García',
      role: 'Aspectos Reglamentarios, Práctica Arbitral',
      bio: 'Árbitra Internacional / Profesora de Ed. Física',
      image: new URL('../assets/fotos/mariana-garcia.webp', import.meta.url).href
    },
    {
      name: 'Marcelo La Delfa',
      role: 'Aspectos Reglamentarios, Taller de Silbato y Gestoformas, Práctica Arbitral',
      bio: 'Árbitro Nacional / Profesor de Ed. Física',
      image: new URL('../assets/fotos/marcelo-ladelfa.webp', import.meta.url).href
    },
    {
      name: 'María Inés Paolantoni',
      role: 'Aspectos Reglamentarios, Análisis de Video',
      bio: 'Árbitra Internacional / Abogada',
      image: new URL('../assets/fotos/ines-paolantoni.webp', import.meta.url).href
    },
    {
      name: 'Tomas Moreno',
      role: 'Preparador Físico',
      bio: 'Árbitro Local / Profesor de Ed. Física especializado en alto rendimiento deportivo',
      image: new URL('../assets/fotos/tomas-moreno.webp', import.meta.url).href
    },
    {
      name: 'Facundo Altamirano',
      role: 'Preparador Físico',
      bio: 'Árbitro Regional / Profesor de Ed. Física',
      image: new URL('../assets/fotos/facundo-altamirano.webp', import.meta.url).href
    },
    {
      name: 'Mariela Policano',
      role: 'Análisis de Video, Encuentros de Mini Handball',
      bio: 'Árbitra Local',
      image: new URL('../assets/fotos/mariela-policano.webp', import.meta.url).href
    },
    {
      name: 'Nicolás Cimiotto',
      role: 'Encuentros de Mini Handball',
      bio: 'Árbitro Local / Técnico Químico',
      image: new URL('../assets/fotos/nicolas-cimiotto.webp', import.meta.url).href
    },
    {
      name: 'Facundo Medina',
      role: 'Encuentros de Mini Handball',
      bio: 'Árbitro Local',
      image: new URL('../assets/fotos/facundo-medina.webp', import.meta.url).href
    }

  ],
  staffInvitado: {
    name: 'Espacios de Encuentro',
    role: 'Staff Invitado',
    bio: 'Psicólogos deportivos, Árbitros Referentes y Entrenadores de Formativas',
    icon: 'bi-mortarboard'
  },
  faqs: [
    { q: '¿Qué días, en qué horario y dónde se cursa?', a: 'De abril a noviembre de 2027, los días martes de 19:30 a 22:00 horas, de manera presencial. El lugar está a confirmar.', icon: 'bi-clock-history' },
    { q: '¿Cuáles son los requisitos de edad para inscribirse?', a: 'Se requiere un mínimo de 18 años cumplidos al año siguiente del curso y un máximo de menos de 50 años al momento de la inscripción.', icon: 'bi-person-badge' },
    { q: '¿Qué sucede si desapruebo un módulo?', a: 'Podés recursar únicamente la materia adeudada el año siguiente abonando el derecho de examen correspondiente.', icon: 'bi-patch-question' },
    { q: '¿Es obligatorio ser jugador?', a: 'No, pero se requiere conocimiento básico (ex-jugadores, estudiantes de Ed. Física, entrenadores, etc.).', icon: 'bi-info-circle' },
    { q: '¿Cuál es el régimen de asistencia requerido?', a: 'Se exige un mínimo del 75% de asistencia a las clases presenciales, entrenamientos y charlas obligatorias.', icon: 'bi-calendar-check' },
    { q: '¿Cuál es la política de cuotas?', a: 'Al inscribirte no se paga nada. Cuando te damos de alta, abonás la matrícula desde tu panel para confirmar tu vacante, y después las cuotas, de abril a noviembre. {arancel}. En caso de abandono, los pagos realizados no son reembolsables.', icon: 'bi-credit-card' },
    { q: '¿Cuándo se realizan las prácticas de arbitraje?', a: 'Se realizan encuentros de Mini Handball durante el ciclo lectivo y etapas de prácticas intensivas en partidos amistosos durante el receso invernal (julio) y la pretemporada (febrero).', icon: 'bi-arrow-right-circle'},
    { q: '¿Cómo se evalúa la preparación física?', a: 'Se califica como Aprobado/Desaprobado mediante el Shuttle Run Test (Mujeres estadío 8.5 / Hombres estadío 9.5 / Hombres de 45 años o más estadío 8.5).', icon: 'bi-lightning-charge' },
    { q: '¿Existe un compromiso ético al inscribirse?', a: 'Sí, el aspirante se compromete al respeto absoluto hacia el colectivo arbitral en ejercicio y al correcto manejo de su imagen en redes sociales.', icon: 'bi-shield-check' }
  ],
}

const intensivo = {
  subtitulo: 'Hacia la profesionalización integral del arbitraje de handball.',
  descripcionSeo: 'Curso intensivo presencial de dos semanas para árbitros de handball.',
  info: {
    title: 'Edición Febrero 2027',
    description: 'Nuestro curso intensivo está destinado a jugadores de categorías inferiores A, Liga de Honor Oro o Liga de Honor Plata, o DT con nivelación 2, que deseen incorporarse a nuestra plantilla arbitral',
    image: new URL('../assets/fotos/curso-basico.webp', import.meta.url).href,
    startDate: '15 de febrero de 2027',
    duration: 'Dos semanas (15 al 28 de febrero)',
    modality: 'Presencial',
    schedule: '19:30 a 22:00 hs',
    place: 'A confirmar',
    price: 'Cuota única de $500.000',
    detailsLink: '/programas/programa-curso-intensivo-2027.pdf',
  },
  materias: [
    {
      title: 'Aspectos Reglamentarios',
      icon: 'bi-book',
      description: 'Estudio de las 18 reglas del Reglamento de Handball.',
      details: 'Exámenes parciales y examen final integrador (75% aprobación).'
    },
    {
      title: 'Examen Físico',
      icon: 'bi-lightning-charge',
      description: 'Evaluación de la condición física necesaria para el arbitraje.',
      details: 'Evaluación mediante Shuttle Run Test (Mujeres 8.5 / Hombres 9.5 / Hombres de 45 años o más 8.5).'
    },
  ],
  practica: 'Prácticas intensivas en partidos amistosos durante el mes de febrero.',
  docentes: [],
  staffInvitado: null,
  faqs: [
    { q: '¿Qué días, en qué horario y dónde se cursa?', a: 'Del 15 al 28 de febrero de 2027, de 19:30 a 22:00 horas, de manera presencial. El lugar está a confirmar.', icon: 'bi-clock-history' },
    { q: '¿Cuáles son los requisitos de edad para inscribirse?', a: 'Se requiere un mínimo de 18 años cumplidos al año siguiente del curso y un máximo de menos de 50 años al momento de la inscripción.', icon: 'bi-person-badge' },
    { q: '¿Qué sucede si desapruebo el curso intensivo?', a: 'Si querés seguir, podés anotarte en el curso anual. No es automático: lo decidís vos y hacés la inscripción.', icon: 'bi-patch-question' },
    { q: '¿Es obligatorio ser jugador?', a: 'Sí, de categorías inferiores A, Liga de Honor Oro o Liga de Honor Plata, o ser DT con nivelación 2. Si no, podés hacer el curso anual, que es abierto a todos.', icon: 'bi-info-circle' },
    { q: '¿Cuál es el régimen de asistencia requerido?', a: 'Se exige un mínimo del 75% de asistencia a las clases presenciales y a las prácticas.', icon: 'bi-calendar-check' },
    { q: '¿Cuál es la política de cuotas?', a: '{arancel}. Se paga desde tu panel, después de que te demos de alta. En caso de abandono, los pagos realizados no son reembolsables.', icon: 'bi-credit-card' },
    { q: '¿Cuándo se realizan las prácticas de arbitraje?', a: 'Durante el mes de febrero, en partidos amistosos y con supervisión.', icon: 'bi-arrow-right-circle' },
    { q: '¿Cómo se evalúa el examen físico?', a: 'Se califica como Aprobado/Desaprobado mediante el Shuttle Run Test (Mujeres estadío 8.5 / Hombres estadío 9.5 / Hombres de 45 años o más estadío 8.5).', icon: 'bi-lightning-charge' },
    { q: '¿Existe un compromiso ético al inscribirse?', a: 'Sí, el aspirante se compromete al respeto absoluto hacia el colectivo arbitral en ejercicio y al correcto manejo de su imagen en redes sociales.', icon: 'bi-shield-check' },
  ],
}

export const CURSOS_ESCUELA = { anual, intensivo }
