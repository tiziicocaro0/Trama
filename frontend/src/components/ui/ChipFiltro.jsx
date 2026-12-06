// Chip de categoría con fondo neutro y color distintivo en el icono.
export default function ChipFiltro({
  activo,
  etiqueta,
  Icono,
  tono,
  onClick,
}) {
  const colorIcono =
    tono?.split(' ').find((clase) => clase.startsWith('text-')) ??
    'text-secundario'

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario motion-reduce:transition-none ${
        activo
          ? 'border-primario bg-primario text-superficie'
          : 'border-borde bg-superficie text-texto hover:border-primario/50'
      }`}
    >
      {Icono && (
        <Icono
          size={16}
          aria-hidden="true"
          className={activo ? 'text-superficie' : colorIcono}
        />
      )}

      {etiqueta}
    </button>
  )
}
