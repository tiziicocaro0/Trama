import { cloneElement } from 'react'

export default function CampoFormulario({
  id,
  label,
  error,
  hint,
  ayudaAntes = false,
  obligatorio,
  children,
}) {
  const describedBy = [
    hint && `${id}-ayuda`,
    error && `${id}-error`,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div>
      <label
        htmlFor={id}
        className={`block font-semibold text-texto ${
          hint && ayudaAntes ? 'mb-1' : 'mb-2'
        }`}
      >
        {label}

        {obligatorio === true && (
          <span
            aria-hidden="true"
            className="ml-1 text-primario"
          >
            *
          </span>
        )}

        {obligatorio === false && (
          <span
            aria-hidden="true"
            className="ml-2 text-sm font-normal text-texto-suave"
          >
            Opcional
          </span>
        )}
      </label>

      {hint && ayudaAntes && (
        <p
          id={`${id}-ayuda`}
          className="mb-2 text-sm text-texto-suave"
        >
          {hint}
        </p>
      )}

      {cloneElement(children, {
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
      })}

      {hint && !ayudaAntes && (
        <p
          id={`${id}-ayuda`}
          className="mt-2 text-sm text-texto-suave"
        >
          {hint}
        </p>
      )}

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-2 text-sm text-error"
        >
          {error}
        </p>
      )}
    </div>
  )
}