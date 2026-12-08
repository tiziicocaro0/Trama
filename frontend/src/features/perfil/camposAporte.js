import { TIPOS_NOTA } from './perfil.js'
import { hoyIso } from '../../utils/fechas.js'
import { Ear, FirstAidKit, GraduationCap, House, MapPin, MapTrifold, SoccerBall, Eye, Footprints, ForkKnife, Hand, HandHeart, HandPalm, Image, ListNumbers, MoonStars, PauseCircle, PersonSimple, PersonSimpleRun, PersonSimpleWalk, Shower, SlidersHorizontal, Sparkle, SquaresFour, TShirt, Toilet, ChatCircle, HandPointing, Hourglass, UsersThree, WaveSine, Backpack, GameController, ArrowsLeftRight, User, BookOpen, PuzzlePiece, Cube, DotsThree, Compass, FileText, } from '@phosphor-icons/react'

export const textosPorTipo = {
  COMUNICACION: {
    titulo: 'Título',
    hintTitulo:
      'Resumí brevemente lo que observaste sobre su comunicación.',
    placeholderTitulo:
      'Ej. Comprende mejor con apoyos visuales',
    contenido: 'Descripción',
    hintContenido:
      'Contá cómo se comunica, qué comprende o qué apoyos necesita.',
    placeholderContenido:
      'Ej. Comprende mejor las consignas cuando se acompañan con imágenes y se le da tiempo para responder.',
    orientacion:
      'Identificá sus formas de comunicarse y los apoyos que facilitan la comprensión y la expresión.',
    leyendaVisibilidad:
      '¿Quién puede ver este aporte?',
    ayudaVisibilidad:
      'Elegí con quién querés compartir esta información. Los tutores siempre tendrán acceso.',
    sustantivoGuardar: 'aporte',
  },
  
  ESTRATEGIA: {
    titulo: 'Título',
    hintTitulo:
      'Identificá la estrategia con un nombre breve y fácil de reconocer.',
    placeholderTitulo:
      'Ej. Anticipar los cambios de actividad',
    contenido: '¿Qué se hizo?',
    hintContenido:
      'Explicá cómo aplicaste la estrategia para que otros puedan ponerla en práctica.',
    placeholderContenido:
      'Ej. Mostrarle una secuencia de imágenes cinco minutos antes de cambiar de actividad y explicarle qué va a suceder después.',
    orientacion:
      'Compartí qué estrategias probaron y sus resultados para que toda la red pueda aprender de tu experiencia.',
    leyendaVisibilidad:
      '¿Quién puede ver esta estrategia?',
    ayudaVisibilidad:
      'Elegí con quién querés compartir esta información. Los tutores siempre tendrán acceso.',
    sustantivoGuardar: 'estrategia',
  },

  RUTINA: {
    titulo: 'Título',
    hintTitulo:
      'Identificá la rutina con un nombre breve y fácil de reconocer.',
    placeholderTitulo:
      'Ej. Prepararse para ir a la escuela',

    contenido: 'Descripción',
    hintContenido:
      'Contá cómo realiza la actividad, qué logra de manera autónoma y qué suele ayudarle.',
    placeholderContenido:
      'Ej. Prepara su mochila siguiendo una secuencia de imágenes. Puede guardar sus materiales solo, pero necesita ayuda para recordar el orden de los pasos.',

    orientacion:
      'Compartí cómo participa en sus rutinas, qué puede hacer por sí mismo y qué apoyos necesita.',

    leyendaVisibilidad:
      '¿Quién puede ver esta rutina?',
    ayudaVisibilidad:
      'Elegí con quién querés compartir esta información. Los tutores siempre tendrán acceso.',

    sustantivoGuardar: 'rutina',
  },

  DESREGULACION: {
    titulo: 'Título',
    hintTitulo:
      'Identificá en una frase breve la señal, el apoyo o la situación que querés compartir.',
    placeholderTitulo:
      'Ej. Busca un lugar tranquilo cuando hay mucho ruido',

    contenido: 'Descripción',
    hintContenido:
      'Describí una situación concreta, qué observaste y cómo respondió. Usá palabras cotidianas y evitá interpretaciones o juicios.',
    placeholderContenido:
      'Ej. Cuando hay mucho ruido en el aula, se tapa los oídos y busca alejarse. Le ayuda contar con un espacio tranquilo y tiempo para recuperarse.',

    orientacion:
      'Compartí señales de malestar, apoyos que favorecen su bienestar o situaciones que conviene evitar.',

    leyendaVisibilidad:
      '¿Quién puede ver este aporte?',
    ayudaVisibilidad:
      'Elegí con quién querés compartir esta información. Los tutores siempre tendrán acceso.',

    sustantivoGuardar: 'aporte',
  },

  FORTALEZA: {
    titulo: 'Título',
    hintTitulo:
      'Resumí en una frase breve aquello que hace bien.',
    placeholderTitulo:
      'Ej. Organiza sus materiales de forma autónoma',
    contenido: 'Descripción',
    hintContenido:
      'Describí la habilidad y cómo suele manifestarla.',
    placeholderContenido:
      'Ej. Prepara sus útiles antes de comenzar una actividad sin necesitar ayuda.',
    orientacion:
      'Reconocé sus habilidades, capacidades y logros cotidianos.',
    leyendaVisibilidad:
      '¿Quién puede ver esta fortaleza?',
    ayudaVisibilidad:
      'Elegí con quién querés compartir esta información. Los tutores siempre tendrán acceso.',
    sustantivoGuardar: 'fortaleza',
  },

  SENSORIAL: {
    titulo: 'Título',
    hintTitulo:
      'Resumí brevemente la situación o el estímulo que observaste.',
    placeholderTitulo:
      'Ej. Le molestan los ruidos fuertes',
    contenido: 'Descripción u observación',
    hintContenido:
      'Describí qué estímulo estaba presente, cómo respondió y qué pudo ayudarle.',
    placeholderContenido:
      'Ej. Durante el recreo se tapa los oídos cuando hay mucho ruido. Se siente más cómodo en espacios tranquilos.',
    orientacion:
      'Observá cómo responde a los estímulos de su entorno y qué condiciones favorecen su bienestar.',
    introduccion:
      'Compartí una observación concreta, con palabras cotidianas y sin diagnósticos.',
    aclaracion:
      'El archivo es opcional.',
    leyendaVisibilidad:
      '¿Quién puede ver esta observación?',
    ayudaVisibilidad:
      'Elegí con quién querés compartir esta información. Los tutores siempre tendrán acceso.',
    sustantivoGuardar: 'observación',
  },

  INTERES: {
    titulo: 'Título',
    hintTitulo:
      'Nombrá brevemente aquello que le interesa.',
    placeholderTitulo:
      'Ej. Dinosaurios',
    contenido: 'Descripción',
    hintContenido:
      'Contá qué disfruta de este interés y cómo lo manifiesta.',
    placeholderContenido:
      'Ej. Disfruta mirar libros sobre dinosaurios, reconocer sus nombres y compartir lo que sabe con otras personas.',
    orientacion:
      'Identificá aquello que disfruta y que puede favorecer su participación y motivación.',
    leyendaVisibilidad:
      '¿Quién puede ver este interés?',
    ayudaVisibilidad:
      'Elegí con quién querés compartir esta información. Los tutores siempre tendrán acceso.',
    sustantivoGuardar: 'interés',
  },

  NOTA_PROFESIONAL: {
    titulo: 'Título',
    hintTitulo:
      'Identificá el tema principal de la nota con una frase breve.',
    placeholderTitulo:
      'Ej. Avances en la espera de turnos',

    contenido: 'Texto de la nota',
    hintContenido:
      'Desarrollá tu observación, recomendación o informe. Incluí la información relevante para quienes lo acompañan.',
    placeholderContenido:
      'Ej. Durante la última sesión logró esperar su turno utilizando un temporizador visual. Se recomienda continuar utilizando este apoyo en otros contextos.',

    orientacion:
      'Compartí observaciones, orientaciones o información profesional relevante para su acompañamiento.',

    leyendaVisibilidad:
      '¿Quién puede ver esta nota?',
    ayudaVisibilidad:
      'Elegí con quién querés compartir esta información. Los tutores siempre tendrán acceso.',

    sustantivoGuardar: 'nota',
  },
}

export const CATEGORIAS_COMUNICACION = [
  ['EXPRESION', 'Expresión'],
  ['COMPRENSION', 'Comprensión'],
  ['NO_VERBAL', 'Comunicación no verbal'],
  ['INTERACCION_SOCIAL', 'Interacción social'],
  ['TIEMPO_ESPERA', 'Tiempo de espera'],
  ['APOYOS', 'Apoyos comunicativos'],
]

export const FORMAS_COMUNICACION = [
  ['VERBAL', 'Verbal'],
  ['PICTOGRAMAS', 'Pictogramas'],
  ['GESTOS', 'Gestos'],
  ['SENAS', 'Señas'],
  ['OTRA', 'Otra'],
]

export const TONOS_COMUNICACION = {
  EXPRESION: 'bg-agua/20 text-agua border-agua/30',
  COMPRENSION: 'bg-secundario/10 text-secundario border-secundario/30',
  NO_VERBAL: 'bg-miel/20 text-miel border-miel/40',
  INTERACCION_SOCIAL: 'bg-decoracion text-secundario border-borde',
  TIEMPO_ESPERA: 'bg-primario/10 text-primario border-primario/20',
  APOYOS: 'bg-agua/15 text-agua border-agua/30',
}

export const ICONOS_COMUNICACION = {
  EXPRESION: ChatCircle,
  COMPRENSION: Ear,
  NO_VERBAL: HandPointing,
  INTERACCION_SOCIAL: UsersThree,
  TIEMPO_ESPERA: Hourglass,
  APOYOS: Image,
}

export const CATEGORIAS_SENSORIALES = [
  ['VISION', 'Visión'],
  ['AUDICION', 'Audición'],
  ['TACTO', 'Tacto'],
  ['GUSTO_OLFATO', 'Gusto y olfato'],
  ['CONCIENCIA_CORPORAL', 'Conciencia corporal'],
  ['MOVIMIENTO_EQUILIBRIO', 'Movimiento y equilibrio'],
]

export const ICONOS_SENSORIALES = { VISION: Eye, AUDICION: Ear, TACTO: Hand, GUSTO_OLFATO: ForkKnife, CONCIENCIA_CORPORAL: PersonSimple, MOVIMIENTO_EQUILIBRIO: PersonSimpleRun }
export const TONOS_SENSORIALES = { VISION: 'bg-agua/20 text-agua', AUDICION: 'bg-secundario/15 text-secundario', TACTO: 'bg-miel/20 text-miel', GUSTO_OLFATO: 'bg-agua/15 text-secundario', CONCIENCIA_CORPORAL: 'bg-primario/15 text-primario', MOVIMIENTO_EQUILIBRIO: 'bg-miel/15 text-secundario' }
export const ICONOS_LISTA_SENSORIAL = {
  AYUDA: Sparkle,
  CUESTA: WaveSine,
}

export const TONOS_LISTA_SENSORIAL = {
  AYUDA: 'bg-agua/15 text-agua border-agua/30',
  CUESTA: 'bg-miel/15 text-miel border-miel/30',
}

export const CATEGORIAS_DESREGULACION = [
  ['SENALES', 'Señales'],
  ['AYUDA', 'Qué ayuda'],
  ['EVITAR', 'Qué evitar'],
]

export const ICONOS_DESREGULACION = {
  SENALES: Eye,
  AYUDA: HandHeart,
  EVITAR: HandPalm,
}

export const TONOS_DESREGULACION = {
  SENALES: 'bg-agua/20 text-agua',
  AYUDA: 'bg-secundario/15 text-secundario',
  EVITAR: 'bg-miel/20 text-miel',
}


export function validarCamposSensoriales(extra, titulo) {
  return {
    ...(!['AYUDA', 'CUESTA'].includes(extra.lista) ? { lista: 'Elegí una lista.' } : {}),
    ...(!CATEGORIAS_SENSORIALES.some(([valor]) => valor === extra.categoria) ? { categoria: 'Elegí una categoría sensorial.' } : {}),
    ...(!titulo.trim() ? { titulo: 'Escribí un título breve.' } : {}),
  }
}

export const CONTEXTOS_SENSORIALES = [
  ['CASA', 'Casa'],
  ['ESCUELA', 'Escuela'],
  ['CONSULTORIO', 'Consultorio'],
  ['OTRO', 'Otro'],
]

export const CATEGORIAS_ESTRATEGIA = [
  ['ANTICIPACION_SECUENCIACION', 'Anticipación y secuenciación'],
  ['APOYOS_VISUALES_COMUNICATIVOS', 'Apoyos visuales y comunicativos'],
  ['ORGANIZACION_ENTORNO', 'Organización del entorno'],
  ['ADAPTACION_ACTIVIDADES', 'Adaptación de actividades'],
  ['REGULACION_PAUSAS', 'Regulación y pausas'],
  ['PARTICIPACION_AUTONOMIA', 'Participación y autonomía'],
  ['MOTIVACION_INTERESES', 'Motivación e intereses'],
]
export const ICONOS_ESTRATEGIA = { ANTICIPACION_SECUENCIACION: ListNumbers, APOYOS_VISUALES_COMUNICATIVOS: Image, ORGANIZACION_ENTORNO: SquaresFour, ADAPTACION_ACTIVIDADES: SlidersHorizontal, REGULACION_PAUSAS: PauseCircle, PARTICIPACION_AUTONOMIA: Footprints, MOTIVACION_INTERESES: Sparkle }
export const TONOS_ESTRATEGIA = { ANTICIPACION_SECUENCIACION: 'bg-miel/20 text-secundario', APOYOS_VISUALES_COMUNICATIVOS: 'bg-agua/20 text-secundario', ORGANIZACION_ENTORNO: 'bg-miel/15 text-secundario', ADAPTACION_ACTIVIDADES: 'bg-agua/15 text-secundario', REGULACION_PAUSAS: 'bg-secundario/15 text-secundario', PARTICIPACION_AUTONOMIA: 'bg-primario/15 text-primario', MOTIVACION_INTERESES: 'bg-miel/15 text-primario' }
export const RESULTADOS_ESTRATEGIA = [
  ['FUNCIONO', 'Funcionó'],
  ['FUNCIONO_EN_PARTE', 'Funcionó en parte'],
  ['NO_FUNCIONO', 'No funcionó'],
]
export const CONTEXTOS_ESTRATEGIA = [
  ['CASA', 'Casa'], ['ESCUELA', 'Escuela'], ['CONSULTORIO', 'Consultorio'],
  ['ACTIVIDAD_EXTRACURRICULAR', 'Actividad extracurricular'],
  ['DISTINTOS_CONTEXTOS', 'En distintos contextos'], ['OTRO', 'Otro'],
]

export const CATEGORIAS_RUTINA = [
  ['ALIMENTACION', 'Alimentación'],
  ['HIGIENE_CUIDADO_PERSONAL', 'Higiene y cuidado personal'],
  ['VESTIDO', 'Vestido'],
  ['USO_BANO', 'Uso del baño'],
  ['SUENO_DESCANSO', 'Sueño y descanso'],
  ['MOVILIDAD_AUTONOMIA', 'Movilidad y autonomía'],
  ['ORGANIZACION_PREPARACION', 'Organización y preparación'],
  ['TAREAS_HOGAR', 'Tareas del hogar'],
  ['ACTIVIDADES_ESCOLARES', 'Actividades escolares'],
  ['JUEGO_TIEMPO_LIBRE', 'Juego y tiempo libre'],
  ['TRANSICIONES', 'Transiciones'],
  ['OTRAS_RUTINAS', 'Otras rutinas'],
]
export const ICONOS_RUTINA = {
  ALIMENTACION: ForkKnife,
  HIGIENE_CUIDADO_PERSONAL: Shower,
  VESTIDO: TShirt,
  USO_BANO: Toilet,
  SUENO_DESCANSO: MoonStars,
  MOVILIDAD_AUTONOMIA: PersonSimpleWalk,
  ORGANIZACION_PREPARACION: Backpack,
  TAREAS_HOGAR: House,
  ACTIVIDADES_ESCOLARES: GraduationCap,
  JUEGO_TIEMPO_LIBRE: GameController,
  TRANSICIONES: ArrowsLeftRight,
  OTRAS_RUTINAS: SquaresFour,
}
export const TONOS_RUTINA = {
  ALIMENTACION: 'bg-miel/20 text-secundario',
  HIGIENE_CUIDADO_PERSONAL: 'bg-agua/20 text-secundario',
  VESTIDO: 'bg-primario/15 text-primario',
  USO_BANO: 'bg-miel/15 text-secundario',
  SUENO_DESCANSO: 'bg-agua/15 text-secundario',
  MOVILIDAD_AUTONOMIA: 'bg-secundario/15 text-secundario',
  ORGANIZACION_PREPARACION: 'bg-miel/20 text-secundario',
  TAREAS_HOGAR: 'bg-agua/20 text-secundario',
  ACTIVIDADES_ESCOLARES: 'bg-primario/15 text-primario',
  JUEGO_TIEMPO_LIBRE: 'bg-miel/15 text-secundario',
  TRANSICIONES: 'bg-agua/15 text-secundario',
  OTRAS_RUTINAS: 'bg-secundario/15 text-secundario',
}

export const ICONOS_INTERES = {
  JUEGO: GameController,
  PERSONAJE: User,
  TEMA: BookOpen,
  ACTIVIDAD: PuzzlePiece,
  OBJETO: Cube,
  OTRO: DotsThree,
}

export const TONOS_INTERES = {
  JUEGO: 'bg-miel/20 text-secundario',
  PERSONAJE: 'bg-primario/15 text-primario',
  TEMA: 'bg-agua/20 text-agua',
  ACTIVIDAD: 'bg-secundario/15 text-secundario',
  OBJETO: 'bg-miel/15 text-secundario',
  OTRO: 'bg-secundario/10 text-secundario',
}

export const ICONOS_NOTA = {
  ORIENTACION: Compass,
  OBSERVACION: Eye,
  INFORME_BREVE: FileText,
}

export const TONOS_NOTA = {
  ORIENTACION: 'bg-secundario/15 text-secundario',
  OBSERVACION: 'bg-agua/20 text-agua',
  INFORME_BREVE: 'bg-primario/15 text-primario',
}

export const CONTEXTOS_RUTINA = [
  ['CASA', 'Casa'], ['ESCUELA', 'Escuela'], ['CONSULTORIO', 'Consultorio'],
  ['DISTINTOS_CONTEXTOS', 'En distintos contextos'], ['OTRO', 'Otro'],
]
export const CATEGORIA_RUTINA_PERSONALIZADA = 'PERSONALIZADA'

export function claveCategoriaRutina(datos) {
  return datos.categoria === CATEGORIA_RUTINA_PERSONALIZADA && datos.categoriaNombre?.trim()
    ? `PERSONALIZADA:${datos.categoriaNombre.trim().toLocaleLowerCase('es')}`
    : datos.categoria ?? ''
}

export function etiquetaCategoriaRutina(datos) {
  return datos.categoria === CATEGORIA_RUTINA_PERSONALIZADA
    ? datos.categoriaNombre?.trim() ?? ''
    : CATEGORIAS_RUTINA.find(([valor]) => valor === datos.categoria)?.[1] ?? ''
}

export function validarCamposRutina(extra, titulo, contenido, visibilidad) {
  return {
    ...(!CATEGORIAS_RUTINA.some(([valor]) => valor === extra.categoria)  ? { categoria: 'Elegí una categoría.' } : {}),
    ...(!titulo.trim() ? { titulo: 'Escribí un título para el aporte.' } : {}),
    ...(!contenido.trim() ? { contenido: 'Contá brevemente cómo realiza la actividad.' } : {}),
    ...validarVisibilidad(visibilidad),
  }
}

export function validarCamposEstrategia(extra, contenido) {
  return {
    ...(!CATEGORIAS_ESTRATEGIA.some(([valor]) => valor === extra.categoria) ? { categoria: 'Elegí una categoría.' } : {}),
    ...(!contenido.trim() ? { contenido: 'Contá qué se hizo.' } : {}),
    ...(!extra.situacion?.trim() ? { situacion: 'Describí en qué situación se aplicó.' } : {}),
    ...(!RESULTADOS_ESTRATEGIA.some(([valor]) => valor === extra.resultado) ? { resultado: 'Elegí el resultado.' } : {}),
  }
}

export const CAMPOS_DESREGULACION = [
  ['SENALES', 'Señales'],
  ['AYUDA', 'Qué ayuda'],
  ['EVITAR', 'Qué evitar'],
]

export function validarCamposDesregulacion(extra, titulo, contenido, visibilidad) {
  return {
    ...(!CAMPOS_DESREGULACION.some(([valor]) => valor === extra.lista)
      ? { lista: 'Elegí una lista.' }
      : {}),

    ...(!titulo.trim()
      ? { titulo: 'Escribí un título para el aporte.' }
      : {}),

    ...(!contenido.trim()
      ? { contenido: 'Contá brevemente qué observaste o qué ayuda.' }
      : {}),

    ...validarVisibilidad(visibilidad),
  }
}

  export const SUSTANTIVOS_APORTE = {
    FORTALEZA: 'fortaleza',
    INTERES: 'interés',
    COMUNICACION: 'aporte de comunicación',
    SENSORIAL: 'observación sensorial',
    ESTRATEGIA: 'estrategia',
    RUTINA: 'rutina',
    DESREGULACION: 'aporte de desregulación',
    NOTA_PROFESIONAL: 'nota',
  }

// 2.1 y 2.2: campos propios que el back exige en "datos" para estos tipos.
// Las opciones comienzan sin seleccionar y se validan antes de guardar.
export const camposPorTipo = {
  INTERES: [
    {
      nombre: 'categoria',
      control: 'selector',
      etiqueta: 'Categoría',
      ayuda:
        'Seleccioná el tipo de interés que mejor lo representa.',
      obligatorio: true,
      iconos: ICONOS_INTERES,
      tonos: TONOS_INTERES,
      inicial: '',
      opciones: [
        ['JUEGO', 'Juego'],
        ['PERSONAJE', 'Personaje'],
        ['TEMA', 'Tema'],
        ['ACTIVIDAD', 'Actividad'],
        ['OBJETO', 'Objeto'],
        ['OTRO', 'Otro'],
      ],
    },
    {
      nombre: 'intensidad',
      control: 'radio',
      etiqueta: 'Intensidad',
      ayuda:
        'Indicá cuánto entusiasmo muestra por este interés.',
      obligatorio: true,
      inicial: '',
      opciones: [
        ['BAJA', 'Baja'],
        ['MEDIA', 'Media'],
        ['ALTA', 'Alta'],
      ],
    },
  ],
  FORTALEZA: [
    {
      nombre: 'contexto',
      control: 'radio',
      etiqueta: '¿Dónde lo hace?',
      ayuda:
        'Seleccioná el contexto en el que observaste esta fortaleza.',
      obligatorio: true,
      inicial: '',
      opciones: [
        ['CASA', 'Casa'],
        ['ESCUELA', 'Escuela'],
        ['CONSULTORIO', 'Consultorio'],
        ['OTRO', 'Otro'],
      ],
    },
    {
      nombre: 'ejemplo',
      etiqueta: 'Ejemplo concreto',
      ayuda:
        'Compartí una situación puntual en la que hayas observado esta habilidad.',
      placeholder:
        'Ej. El lunes preparó todos los materiales para la clase de arte por su cuenta.',
      obligatorio: false,
      tipo: 'texto',
      multilinea: true,
      inicial: '',
      maximo: 500,
    },
  ],
  // 4.2: tipo de nota y fecha (hoy por defecto)
  NOTA_PROFESIONAL: [
    {
      nombre: 'tipoNota',
      control: 'selector',
      etiqueta: 'Tipo de nota',
      ayuda: 'Seleccioná el tipo de información que querés compartir.',
      obligatorio: true,
      iconos: ICONOS_NOTA,
      tonos: TONOS_NOTA,
      inicial: '',
      opciones: TIPOS_NOTA,
      placeholder: 'Seleccioná un tipo de nota',
      tituloMobile: 'Elegí un tipo de nota',
      etiquetaCerrar: 'Cerrar selector de tipo de nota',
    },
    {
      nombre: 'fecha',
      etiqueta: 'Fecha de referencia',
      tipo: 'fecha',
      inicial: hoyIso,
      obligatorio: true,
      ayuda: 'Indicá la fecha a la que corresponde esta nota, observación o informe.',
    },
  ],
}

// Los campos de texto opcionales vacíos no se mandan (ej. el ejemplo de una fortaleza).
export function datosSinVacios(datos) {
  return Object.fromEntries(
    Object.entries(datos)
      .map(([clave, valor]) => [clave, typeof valor === 'string' ? valor.trim() : valor])
      .filter(([, valor]) => valor !== ''),
  )
}

// Al elegir «Otro» se puede escribir cuál, así no queda solo "Otro" (campo del back terminado en Otro/Otra).
// El detalle es opcional y solo se solicita cuando se selecciona «Otro».
export const LARGO_DETALLE_OTRO = 60
export const DETALLES_OTRO = {
  FORTALEZA: { campo: 'contexto', detalle: 'contextoOtro' },
  INTERES: { campo: 'categoria', detalle: 'categoriaOtra' },
  SENSORIAL: { campo: 'contexto', detalle: 'contextoOtro' },
  ESTRATEGIA: { campo: 'contextos', detalle: 'contextoOtro' },
  RUTINA: { campo: 'contextos', detalle: 'contextoOtro' },
}

export function eligioOtro(valor) {
  return Array.isArray(valor) ? valor.includes('OTRO') : valor === 'OTRO'
}

// Si ya no está elegido «Otro», el detalle no se guarda
export function sinDetalleSobrante(tipo, extra) {
  const regla = DETALLES_OTRO[tipo]
  if (!regla || eligioOtro(extra[regla.campo])) return extra
  return { ...extra, [regla.detalle]: '' }
}

// Para mostrar: en «Otro» va lo que escribió la persona
export function etiquetaOpcion(opciones, valor, detalle) {
  if (valor === 'OTRO' && typeof detalle === 'string' && detalle.trim()) return detalle.trim()
  return opciones.find(([codigo]) => codigo === valor)?.[1]
}

// Ícono de dónde pasa algo (casa, escuela, consultorio…): va chico en la tarjeta, junto a los tres puntitos
export const ICONOS_LUGAR = {
  CASA: House,
  ESCUELA: GraduationCap,
  CONSULTORIO: FirstAidKit,
  ACTIVIDAD_EXTRACURRICULAR: SoccerBall,
  DISTINTOS_CONTEXTOS: MapTrifold,
  OTRO: MapPin,
}

export function validarCamposDinamicos(tipo, extra) {
  const errores = {}

  if (tipo === 'INTERES') {
    if (!extra.categoria) {
      errores.categoria = 'Elegí una categoría.'
    }

    if (!extra.intensidad) {
      errores.intensidad = 'Elegí la intensidad del interés.'
    }
  }

  if (tipo === 'FORTALEZA' && !extra.contexto) {
    errores.contexto = 'Elegí en qué contexto observaste esta fortaleza.'
  }

  if (tipo === 'NOTA_PROFESIONAL') {
    if (!extra.tipoNota) {
      errores.tipoNota = 'Elegí un tipo de nota.'
    }

    if (!extra.fecha) {
      errores.fecha = 'Indicá la fecha de la nota.'
    }
  }

  return errores
}

export const VISIBILIDADES_VALIDAS = [
  'TODOS',
  'SOLO_TUTORES',
  'SOLO_EDUCACION',
  'SOLO_SALUD',
  'PROFESIONALES',
]

export function validarVisibilidad(visibilidad) {
  return VISIBILIDADES_VALIDAS.includes(visibilidad)
    ? {}
    : { visibilidad: 'Elegí quién puede ver este aporte.' }
}
