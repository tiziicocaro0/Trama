const TONOS = {
  neutro: {
    icono: 'bg-decoracion text-secundario',
    valor: 'text-secundario',
  },
  positivo: {
    icono: 'bg-agua/15 text-agua',
    valor: 'text-secundario',
  },
  parcial: {
    icono: 'bg-acento/20 text-secundario',
    valor: 'text-secundario',
  },
  negativo: {
    icono: 'bg-primario/10 text-primario',
    valor: 'text-primario',
  },
}

export default function DatoComplementario({
  Icono,
  etiqueta,
  valor,
  tono = 'neutro',
}) {
  if (!valor) return null

  const estilos = TONOS[tono] ?? TONOS.neutro

  return (
    <div className="flex min-w-0 items-start gap-2">
      {Icono && (
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-md ${estilos.icono}`}
        >
          <Icono size={20} aria-hidden="true" />
        </span>
      )}

      <div className="min-w-0">
        <p className="text-xs text-texto-suave">
          {etiqueta}
        </p>

        <p
          className={`whitespace-pre-wrap break-words text-sm font-medium ${estilos.valor}`}
        >
          {valor}
        </p>
      </div>
    </div>
  )
}