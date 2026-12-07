import FotoUsuario from '../../features/cuenta/FotoUsuario.jsx'

export default function CabeceraAporte({
  usuarioId,
  tieneFoto,
  nombreAutor,
  especialidad,
  fecha,
  fechaBase,
  children,
}) {
  return (
    <header className="flex min-w-0 items-center gap-3">
      <FotoUsuario
        usuarioId={usuarioId}
        tieneFoto={tieneFoto}
        nombre={nombreAutor || 'quien lo cargó'}
        className="size-10 shrink-0"
        tamanoIcono={20}
      />

      <div className="min-w-0 flex-1">
        {nombreAutor && (
          <p className="break-words text-sm font-medium text-texto">
            {nombreAutor}
          </p>
        )}

        {especialidad && (
          <p className="text-xs text-texto-suave">
            {especialidad}
          </p>
        )}

        {fecha && (
          <time
            dateTime={fechaBase}
            className="block text-xs text-texto-suave"
          >
            {fecha}
          </time>
        )}
      </div>

      {children}
    </header>
  )
}