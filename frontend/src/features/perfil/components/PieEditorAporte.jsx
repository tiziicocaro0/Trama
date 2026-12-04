import { Check } from '@phosphor-icons/react'

export default function PieEditorAporte({
  disabled,
  sustantivo,
  alCancelar,
}) {
  return (
    <footer className="shrink-0 border-t border-borde bg-superficie px-4 py-3 sm:px-6">
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={alCancelar}
          disabled={disabled}
          className="min-h-11 flex-1 rounded-md bg-secundario/10 px-4 text-sm font-semibold text-secundario transition-colors hover:bg-secundario/20 focus-visible:outline-2 focus-visible:outline-secundario disabled:opacity-50 sm:min-w-36 sm:flex-none"
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={disabled}
          className="inline-flex min-h-11 flex-2 items-center justify-center gap-2 rounded-md bg-primario px-4 text-sm font-semibold text-superficie transition-colors hover:bg-primario-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario disabled:opacity-50 sm:min-w-48 sm:flex-none sm:px-6"
        >
          {!disabled && <Check size={20} aria-hidden="true" />}
          {disabled ? 'Guardando…' : `Guardar ${sustantivo}`}
        </button>
      </div>
    </footer>
  )
}