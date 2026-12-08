import Campo from '../../../components/ui/Campo.jsx'
import CampoFormulario from '../../../components/ui/CampoFormulario.jsx'
import { LARGO_DETALLE_OTRO } from '../camposAporte.js'

export default function CampoDetalleOtro({
  id,
  valor,
  onCambiar,
  disabled,
  error,
  etiqueta = '¿Cuál?',
  placeholder,
  ayuda,
}) {
  return (
    <div className="mt-3">
      <CampoFormulario
        id={id}
        label={etiqueta}
        obligatorio={false}
        hint={ayuda}
        ayudaAntes
        error={error}
      >
        <Campo
          compacto
          tamanio="base"
          value={valor ?? ''}
          placeholder={placeholder}
          maxLength={LARGO_DETALLE_OTRO}
          onChange={(evento) =>
            onCambiar(evento.target.value)
          }
          disabled={disabled}
        />
      </CampoFormulario>
    </div>
  )
}