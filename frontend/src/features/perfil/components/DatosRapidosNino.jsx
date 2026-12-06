
import {
  CalendarBlank,
  GraduationCap,
  House,
  Student,
} from '@phosphor-icons/react'
import { nombreTipoEscuela } from '../datosEscolares.js'
import { formatearFechaCalendario } from '../../../utils/fechas.js'

// Datos básicos del niño: dos columnas en pantallas
// pequeñas y distribución horizontal en pantallas grandes.
export default function DatosRapidosNino({
  proyecto,
  compacto = false,
}) {
  const tipoEscuela = nombreTipoEscuela(proyecto.tipoEscuela)

  const datos = [
    proyecto.apodo && [
      Student,
      'Le dicen',
      proyecto.apodo,
    ],
    proyecto.fechaNacimiento && [
      CalendarBlank,
      'Nació el',
      formatearFechaCalendario(proyecto.fechaNacimiento),
    ],
    proyecto.escuela && [
      House,
      'Escuela',
      proyecto.escuela,
      tipoEscuela,
    ],
    proyecto.grado && [
      GraduationCap,
      'Grado',
      proyecto.grado,
    ],
  ].filter(Boolean)

  if (!datos.length) return null

  return (
    <dl
      aria-label={`Datos de ${proyecto.nombre}`}
      className={`grid grid-cols-2 gap-x-6 gap-y-3
        @4xl/perfil:flex @4xl/perfil:items-center ${
          compacto
            ? '@4xl/perfil:gap-x-2'
            : '@4xl/perfil:gap-x-5'
        }`}
    >
      {datos.map(([Icono, etiqueta, valor, aclaracion]) => (
        <div
          key={etiqueta}
          title={compacto ? `${etiqueta}: ${valor}` : undefined}
          className={`flex min-w-0 items-center gap-2 ${
            compacto ? '@4xl/perfil:gap-0' : ''
          }`}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full text-secundario">
            <Icono size={16} aria-hidden="true" />
          </span>

          <div
            className={`min-w-0 ${
              compacto
                ? 'lg:hidden'
                : 'lg:max-w-48'
            }`}
          >
            <dt className="whitespace-nowrap text-xs font-semibold text-texto-suave">
              {etiqueta}
            </dt>

           <dd
            className="whitespace-nowrap text-sm font-semibold text-texto"
            title={aclaracion ? `${valor} · ${aclaracion}` : valor}
          >
            {valor}
          </dd>
          </div>
        </div>
      ))}
    </dl>
  )
}
