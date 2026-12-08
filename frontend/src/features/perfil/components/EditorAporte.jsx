import { useEffect, useRef, useState } from 'react'
import Campo from '../../../components/ui/Campo.jsx'
import CampoFormulario from '../../../components/ui/CampoFormulario.jsx'
import { guardarAporte } from '../../../api/aportes.js'
import { leerDatosAporte } from '../perfil.js'
import { camposPorTipo, datosSinVacios, sinDetalleSobrante, textosPorTipo, validarCamposSensoriales, validarCamposEstrategia, validarCamposRutina, validarCamposDesregulacion, validarCamposDinamicos, validarVisibilidad } from '../camposAporte.js'
import CamposSensoriales from './CamposSensoriales.jsx'
import CamposEstrategia from './CamposEstrategia.jsx'
import CamposRutina from './CamposRutina.jsx'
import PasosRutina from './PasosRutina.jsx'
import { idsImagenesPasos, pasosParaEditar, pasosParaGuardar, validarPasos } from '../pasosRutina.js'
import CamposDesregulacion from './CamposDesregulacion.jsx'
import AdjuntosAporte from './AdjuntosAporte.jsx'
import PieEditorAporte from './PieEditorAporte.jsx'
import PreguntaGuia from '../../../components/ui/PreguntaGuia.jsx'
import SelectorVisibilidad from '../../../components/ui/SelectorVisibilidad.jsx'
import CamposDinamicosAporte from './CamposDinamicosAporte.jsx'
import CamposComunicacion from './CamposComunicacion.jsx'

const SECCIONES_CON_ADJUNTOS = ['NOTA_PROFESIONAL', 'COMUNICACION', 'SENSORIAL', 'ESTRATEGIA', 'RUTINA']

export default function EditorAporte({
  seccion,
  proyectoId,
  aporte,
  alGuardar,
  alCancelar,
}) {
  const [titulo, setTitulo] = useState(aporte?.titulo ?? '')
  const [contenido, setContenido] = useState(aporte?.contenido ?? '')
  const [visibilidad, setVisibilidad] = useState(
    aporte?.visibilidad ?? ''
  )
  // 2.7: las imágenes de los pasos de una rutina no se listan con los demás adjuntos
  const [archivos, setArchivos] = useState(() => {
    const deLosPasos = idsImagenesPasos(leerDatosAporte(aporte?.datos))
    return Array.isArray(aporte?.archivos) ? aporte.archivos.filter((archivo) => !deLosPasos.has(archivo.id)) : []
  })
  const [pasos, setPasos] = useState(() => pasosParaEditar(leerDatosAporte(aporte?.datos), aporte?.archivos))
  const campos = camposPorTipo[seccion.tipo] ?? []
  const camposClasificacion = campos.filter(
    ({ nombre }) =>
      nombre === 'categoria' || nombre === 'tipoNota',
  )

  const camposComplementarios = campos.filter(
    ({ nombre }) =>
      nombre !== 'categoria' && nombre !== 'tipoNota',
  )
  const [extra, setExtra] = useState(() => {
    const guardados = leerDatosAporte(aporte?.datos)
    return {
      ...(seccion.tipo === 'COMUNICACION' ? { categoria: '', formasComunicacion: [], otraForma: '', comoHablarle: '', queEvitar: '' } : {}),
      ...(seccion.tipo === 'SENSORIAL' ? { lista: '', categoria: '', contexto: '' } : {}),
      ...(seccion.tipo === 'ESTRATEGIA' ? { categoria: '', situacion: '', resultado: '', contextos: [] } : {}),
      ...(seccion.tipo === 'RUTINA' ? { categoria: '', contextos: [] } : {}),
      ...(seccion.tipo === 'DESREGULACION' ? { lista: '' } : {}),
      ...guardados,
      ...Object.fromEntries(
        campos.map(({ nombre, inicial }) => [
          nombre,
          guardados[nombre] ??
            (typeof inicial === 'function' ? inicial() : inicial),
        ]),
      ),
    }
  })
  const [error, setError] = useState('')
  const [erroresCampos, setErroresCampos] = useState({})
  const [enviando, setEnviando] = useState(false)
  const pendiente = useRef(false)
  const formulario = useRef(null)
  const alerta = useRef(null)
  const esNota = seccion.tipo === 'NOTA_PROFESIONAL'
  const esComunicacion = seccion.tipo === 'COMUNICACION'
  const esSensorial = seccion.tipo === 'SENSORIAL'
  const esEstrategia = seccion.tipo === 'ESTRATEGIA'
  const esRutina = seccion.tipo === 'RUTINA'
  const esDesregulacion = seccion.tipo === 'DESREGULACION'
  const permiteAdjuntos = SECCIONES_CON_ADJUNTOS.includes(seccion.tipo)
  const sustantivo = esNota ? 'nota' : 'aporte'
  const textos = textosPorTipo[seccion.tipo] ?? {}
  const etiquetaTitulo = textos.titulo ?? 'Título'

  useEffect(() => {
    formulario.current
      ?.closest('[role="dialog"]')
      ?.querySelector('h2')
      ?.focus({ preventScroll: true })
  }, [])

  async function guardar(event) {
    event.preventDefault()
    if (pendiente.current) return
    // La descripción es obligatoria en todas las secciones: su aviso se muestra junto con los demás
    const errorContenido = contenido.trim() ? '' : esNota ? 'Escribí el texto de la nota.' : 'Escribí una descripción.'
    const conErroresComunes = (errores) => ({
      ...errores,
      ...(errorContenido && !errores.contenido
        ? { contenido: errorContenido }
        : {}),
      ...validarVisibilidad(visibilidad),
    })
      if (['INTERES', 'FORTALEZA', 'NOTA_PROFESIONAL'].includes(seccion.tipo)) {
      const errores = conErroresComunes(
        validarCamposDinamicos(seccion.tipo, extra),
      )

      if (!titulo.trim() || titulo.trim().length > 150) {
        errores.titulo = 'Escribí un título de hasta 150 caracteres.'
      }

      setErroresCampos(errores)

      if (Object.keys(errores).length) return
    }
    if (esComunicacion) {
      const errores = {
        ...(!extra.categoria ? { categoria: 'Elegí una categoría.' } : {}),
        ...(!Array.isArray(extra.formasComunicacion) || !extra.formasComunicacion.length
          ? { formasComunicacion: 'Elegí al menos una forma de comunicación.' } : {}),
        ...(extra.formasComunicacion?.includes('OTRA') && !extra.otraForma?.trim()
          ? { otraForma: 'Contanos cuál es la otra forma.' } : {}),
        ...(!extra.comoHablarle?.trim() ? { comoHablarle: 'Contanos cómo conviene hablarle.' } : {}),
        ...(!extra.queEvitar?.trim() ? { queEvitar: 'Contanos qué conviene evitar.' } : {}),
      }
      setErroresCampos(conErroresComunes(errores))
      if (Object.keys(conErroresComunes(errores)).length) return
    }
    if (esSensorial) {
      const errores = validarCamposSensoriales(extra, titulo)
      setErroresCampos(conErroresComunes(errores))
      if (Object.keys(conErroresComunes(errores)).length) return
    }
    if (esEstrategia) {
      const errores = validarCamposEstrategia(extra, contenido)
      setErroresCampos(conErroresComunes(errores))
      if (Object.keys(conErroresComunes(errores)).length) return
    }
    if (esRutina) {
      const errorPasos = validarPasos(pasos)
      const errores = { ...validarCamposRutina(extra, titulo, contenido, visibilidad), ...(errorPasos ? { pasos: errorPasos } : {}) }
      setErroresCampos(conErroresComunes(errores))
      if (Object.keys(conErroresComunes(errores)).length) return
    }
    if (esDesregulacion) {
      const errores = validarCamposDesregulacion(
        extra,
        titulo,
        contenido,
        visibilidad,
      )

      setErroresCampos(conErroresComunes(errores))

      if (Object.keys(conErroresComunes(errores)).length) return
    }
    if (
      !titulo.trim() ||
      titulo.trim().length > 150 ||
      errorContenido ||
      contenido.length > 10000
    ) {
      setErroresCampos((actual) => ({
        ...actual,
        titulo: !titulo.trim() || titulo.trim().length > 150 ? 'Escribí un título de hasta 150 caracteres.' : '',
        contenido: actual.contenido || errorContenido,
      }))
      setError(contenido.length > 10000 ? 'La descripción no puede superar los 10000 caracteres.' : '')
      requestAnimationFrame(() => alerta.current?.focus())
      return
    }

    const erroresVisibilidad = validarVisibilidad(visibilidad)

    if (Object.keys(erroresVisibilidad).length) {
      setErroresCampos((actual) => ({
        ...actual,
        ...erroresVisibilidad,
      }))
      return
    }
    pendiente.current = true
    setEnviando(true)
    setError('')
    try {
      const teniaArchivos =
        (Array.isArray(aporte?.archivos) && aporte.archivos.length > 0) ||
        (Array.isArray(aporte?.archivoIds) && aporte.archivoIds.length > 0)
      const pasosGuardados = esRutina ? pasosParaGuardar(pasos) : []
      const imagenesPasos = pasosGuardados.map((paso) => paso.archivoId).filter(Boolean)
      const incluirArchivos =
        permiteAdjuntos && (archivos.length > 0 || imagenesPasos.length > 0 || teniaArchivos)
      const extraRutina = esRutina
        ? { ...extra, contextos: extra.contextos?.length ? extra.contextos : '', pasos: pasosGuardados.length ? pasosGuardados : '' }
        : extra

      await guardarAporte(proyectoId, aporte?.id, {
        tipo: seccion.tipo,
        titulo: titulo.trim(),
        contenido: contenido.trim(),
        visibilidad,
        ...(campos.length || esComunicacion || esSensorial || esEstrategia || esRutina || esDesregulacion ? { datos: JSON.stringify(datosSinVacios(sinDetalleSobrante(seccion.tipo, esComunicacion && !extra.formasComunicacion?.includes('OTRA') ? { ...extra, otraForma: '' } : extraRutina))) } : {}),
        ...(incluirArchivos
          ? { archivoIds: [...archivos.map((item) => item.id), ...imagenesPasos] }
          : {}),
      })
      alGuardar()
    } catch (errorGuardado) {
      setError(errorGuardado.message)
      requestAnimationFrame(() => alerta.current?.focus())
    } finally {
      pendiente.current = false
      setEnviando(false)
    }
  }

  return (
    <form
      ref={formulario}
      onSubmit={guardar}
      noValidate
      aria-label={`${aporte ? 'Editar' : 'Agregar'} ${sustantivo} en ${seccion.titulo}`}
      aria-busy={enviando}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">
        <div className="space-y-5 py-4">

          {(textos.introduccion || textos.aclaracion) && (
            <div className="space-y-2">
              {textos.introduccion && (
                <p className="text-base leading-relaxed text-texto-suave">
                  {textos.introduccion}
                </p>
              )}

              {textos.aclaracion && (
                <p className="text-sm text-texto-suave">
                  {textos.aclaracion}
                </p>
              )}
            </div>
          )}
          <PreguntaGuia
            tipo={seccion.tipo}
            orientacion={textos.orientacion}
          />

          <p className="text-sm text-texto-suave">
            Los campos marcados con{' '}
            <span className="font-semibold text-primario">*</span>
            {' '}son obligatorios.
          </p>

          <CampoFormulario
            id={`titulo-aporte-${seccion.tipo}`}
            label={etiquetaTitulo}
            ayudaAntes
            obligatorio
            error={erroresCampos.titulo}
            hint={
              textos.hintTitulo ??
              (esSensorial
                ? 'Resumí lo que observaste en una frase, hasta 150 caracteres'
                : esEstrategia
                  ? 'Resumí la estrategia en una frase breve, hasta 150 caracteres'
                  : esRutina
                    ? 'Resumí lo observado en una frase.'
                    : 'Obligatorio, hasta 150 caracteres')
            }
          >
            <Campo
              name="titulo"
              placeholder={textos.placeholderTitulo ?? etiquetaTitulo}
              value={titulo}
              onChange={(event) => setTitulo(event.target.value)}
              required
              aria-invalid={Boolean(erroresCampos.titulo)}
              maxLength={150}
              disabled={enviando}
              tamanio="base"
              compacto
            />
          </CampoFormulario>

          {esSensorial && (
            <CamposSensoriales
              extra={extra}
              setExtra={setExtra}
              errores={erroresCampos}
              disabled={enviando}
            />
          )}

          {esEstrategia && (
            <CamposEstrategia
              parte="categoria"
              extra={extra}
              setExtra={setExtra}
              errores={erroresCampos}
              disabled={enviando}
            />
          )}

          {esRutina && (
            <CamposRutina
              parte="categoria"
              extra={extra}
              setExtra={setExtra}
              errores={erroresCampos}
              disabled={enviando}
            />
          )}

          {esDesregulacion && (
            <CamposDesregulacion
              extra={extra}
              setExtra={setExtra}
              errores={erroresCampos}
              disabled={enviando}
            />
          )}
          {esComunicacion && (
            <CamposComunicacion
              parte="categoria"
              extra={extra}
              setExtra={setExtra}
              errores={erroresCampos}
              disabled={enviando}
            />
          )}

          <CamposDinamicosAporte
            campos={camposClasificacion}
            tipoAporte={seccion.tipo}
            extra={extra}
            setExtra={setExtra}
            errores={erroresCampos}
            disabled={enviando}
          />

          <CampoFormulario
            id={`contenido-aporte-${seccion.tipo}`}
            label={
              esSensorial
                ? 'Descripción u observación'
                : esRutina
                  ? 'Descripción'
                  : textos.contenido ??
                    (esNota ? 'Texto de la nota' : 'Descripción')
            }
            hint={textos.hintContenido}
            error={erroresCampos.contenido}
            ayudaAntes
            obligatorio
          >
            <textarea
              name="contenido"
              value={contenido}
              onChange={(event) => setContenido(event.target.value)}
              placeholder={textos.placeholderContenido ?? ''}
              maxLength={10000}
              rows={3}
              disabled={enviando}
              required
              className={`w-full resize-y rounded-md border bg-superficie px-4 py-3 text-base text-texto placeholder:text-texto-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario ${
                erroresCampos.contenido
                  ? 'border-error'
                  : 'border-borde'
              }`}
            />
          </CampoFormulario>
          {esEstrategia && <CamposEstrategia extra={extra} setExtra={setExtra} errores={erroresCampos} disabled={enviando} />}
          {esRutina && <CamposRutina extra={extra} setExtra={setExtra} errores={erroresCampos} disabled={enviando} />}
          {esRutina && <PasosRutina proyectoId={proyectoId} pasos={pasos} onChange={setPasos} error={erroresCampos.pasos} disabled={enviando} />}
          {esSensorial && <CamposSensoriales parte="contexto" extra={extra} setExtra={setExtra} errores={erroresCampos} disabled={enviando} />}
          {esComunicacion && (
            <CamposComunicacion
              extra={extra}
              setExtra={setExtra}
              errores={erroresCampos}
              disabled={enviando}
            />
          )}

          <CamposDinamicosAporte
            campos={camposComplementarios}
            tipoAporte={seccion.tipo}
            extra={extra}
            setExtra={setExtra}
            errores={erroresCampos}
            disabled={enviando}
          />
          {permiteAdjuntos && (
            <AdjuntosAporte
              proyectoId={proyectoId}
              archivos={archivos}
              onChange={setArchivos}
              disabled={enviando}
              sensorial={esSensorial}
              estrategia={esEstrategia}
              rutina={esRutina}
              nota={esNota}
            />
          )}
          {error && (
            <p ref={alerta} tabIndex={-1} role="alert" className="text-error">
              {error}
            </p>
          )}
          <SelectorVisibilidad
            id={`visibilidad-aporte-${seccion.tipo}`}
            value={visibilidad}
            onChange={(event) => setVisibilidad(event.target.value)}
            disabled={enviando}
            leyenda={textos.leyendaVisibilidad}
            ayuda={textos.ayudaVisibilidad}
            obligatorio
            inicialmenteCerrado
          />

          {erroresCampos.visibilidad && (
            <p role="alert" className="text-sm text-error">
              {erroresCampos.visibilidad}
            </p>
          )}
        </div>
      </div>

      <PieEditorAporte
        disabled={enviando}
        sustantivo={textos.sustantivoGuardar ?? sustantivo}
        alCancelar={alCancelar}
      />
    </form>
  )
}
