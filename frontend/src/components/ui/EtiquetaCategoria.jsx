export default function EtiquetaCategoria({
  etiqueta,
  Icono,
  tono = 'bg-decoracion text-secundario',
}) {
  return (
    <span
      className={`inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${tono}`}
    >
      {Icono && (
        <Icono
          size={16}
          aria-hidden="true"
          className="shrink-0"
        />
      )}

      {etiqueta}
    </span>
  )
}
