import SubirArchivo from '../../../components/ui/SubirArchivo.jsx'

export default function AdjuntosAporte({
  proyectoId,
  archivos,
  onChange,
  disabled,
  comunicacion,
  sensorial,
  estrategia,
  rutina,
  nota,
}) {
  let ayuda

  if (comunicacion) {
    ayuda =
      'Adjuntá pictogramas, tableros de comunicación u otros materiales que faciliten la comprensión y la expresión. Los informes profesionales extensos van en Notas profesionales.'
  } else if (sensorial) {
    ayuda =
      'Adjuntá imágenes, pictogramas o materiales concretos que complementen tu observación. Este espacio no es para informes profesionales extensos.'
  } else if (estrategia) {
    ayuda =
      'Adjuntá solo material que complemente la estrategia, como un pictograma, una secuencia visual o una plantilla. Los informes extensos van en Notas.'
  } else if (rutina) {
    ayuda =
      'Adjuntá una secuencia visual, pictograma, imagen de apoyo o material usado en la rutina. Los informes y documentos extensos van en Notas profesionales.'
  } else if (nota) {
    ayuda =
      'Adjuntá informes profesionales, evaluaciones o documentos que complementen esta nota.'
  }

  return (
    <SubirArchivo
      proyectoId={proyectoId}
      archivos={archivos}
      onChange={onChange}
      disabled={disabled}
      etiqueta="Archivos adjuntos"
      opcional
      ayuda={ayuda}
    />
  )
}