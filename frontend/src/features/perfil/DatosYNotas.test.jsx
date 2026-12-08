import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AppRoutes from '../../routes/AppRoutes.jsx'
import AuthContext from '../auth/AuthContext.js'
import cliente from '../../api/cliente.js'
import { limpiarAvisos, obtenerAvisos } from '../../components/avisos/avisosFlotantes.js'

// Los avisos flotantes viven fuera de AppRoutes: se leen del registro de avisos
const textosDeAvisos = () => obtenerAvisos().map((aviso) => aviso.texto)
import { hoyIso } from '../../utils/fechas.js'

// Las acciones de una tarjeta (editar, archivar, historial) están en sus tres puntitos
async function abrirOpciones(titulo) {
  const boton = await screen.findByRole('button', { name: `Más opciones: ${titulo}` })
  if (boton.getAttribute('aria-expanded') !== 'true') await userEvent.click(boton)
}

vi.mock('../../api/cliente.js', () => ({
  default: {
    defaults: { baseURL: '/api' },
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}))
const id = '4c849013-1eb3-442b-9ad8-41a462524b89'
const proyecto = {
  id,
  nombre: 'Luz ficticia',
  apellido: 'Ejemplo',
  apodo: 'Luli',
  fechaNacimiento: '2018-05-12',
  escuela: 'Colegio ficticio',
  tipoEscuela: 'HIBRIDA',
  // Un grado escrito a mano antes de que fuera una lista.
  grado: '2.º',
}
const instante = '2026-10-17T15:04:05Z'
const nota = {
  id: 'nota-ficticia',
  tipo: 'NOTA_PROFESIONAL',
  titulo: 'Nota ficticia',
  contenido: 'Texto ficticio guardado',
  datos: '{"tipoNota":"ORIENTACION","fecha":"2026-10-17"}',
  visibilidad: 'TODOS',
  creadoEn: instante,
  actualizadoEn: instante,
  puedeEditar: true,
}
let aportes
let puedeCrear
function abrir(slug = '', autenticado = true) {
  return render(
    <MemoryRouter
      initialEntries={[`/proyectos/${id}${slug ? `/${slug}` : ''}`]}
    >
      <AuthContext.Provider
        value={{
          usuario: autenticado ? { nombre: 'Tutora' } : null,
          estado: autenticado ? 'autenticado' : 'anonimo',
        }}
      >
        <AppRoutes />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}
beforeEach(() => {
  limpiarAvisos()
  aportes = []
  puedeCrear = true
  cliente.get.mockReset().mockImplementation(async (ruta) => ({
    data: ruta.endsWith('/aportes')
      ? aportes
      : ruta.endsWith('/miembros')
        ? []
        : { ...proyecto, puedeCargar: puedeCrear, puedeCargarNotas: puedeCrear },
  }))
  cliente.post.mockReset().mockImplementation(async (ruta, datos) => {
    const creada = { ...nota, ...datos }
    aportes = [creada]
    return { data: creada }
  })
  cliente.put.mockReset().mockImplementation(async (ruta, datos) => {
    const editada = { ...nota, ...datos, actualizadoEn: '2026-10-18T16:05:06Z' }
    aportes = [editada]
    return { data: editada }
  })
})

describe('Datos personales y navegación compartida', () => {
  it('mantiene el orden de las secciones, agrupa las restantes en Más y permite recorrer los datos guardados', async () => {
    abrir()

    const nav = await screen.findByRole('navigation', {
      name: 'Espacios del perfil',
    })

    const botonMas = within(nav).getByRole('button', {
      name: 'Más',
      exact: true,
    })

    // Las primeras siete secciones están visibles.
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Información general',
      'Fortalezas',
      'Intereses',
      'Comunicación',
      'Perfil sensorial',
      'Estrategias',
      'Rutinas',
    ])

    expect(botonMas).toHaveAttribute('aria-expanded', 'false')

    // Las demás secciones están agrupadas en Más.
    await userEvent.click(botonMas)

    expect(botonMas).toHaveAttribute('aria-expanded', 'true')

    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Información general',
      'Fortalezas',
      'Intereses',
      'Comunicación',
      'Perfil sensorial',
      'Estrategias',
      'Rutinas',
      'Si se desregula',
      'Notas',
      'Bitácora',
      'En casa',
      'Red',
      'Datos personales',
      'Recursos',
    ])

    // La bitácora conserva su ruta.
    expect(
      within(nav).getByRole('link', { name: 'Bitácora' })
    ).toHaveAttribute(
      'href',
      expect.stringMatching(/\/proyectos\/[^/]+\/bitacora$/),
    )

    await userEvent.click(
      within(nav).getByRole('link', { name: 'Datos personales' }),
    )

    const datos = await screen.findByRole('region', {
      name: 'Datos personales',
    })

    // Comprueba que se mantienen los datos guardados.
    for (const valor of [
      'Luz ficticia',
      'Ejemplo',
      'Luli',
      '12/05/2018',
      'Colegio ficticio',
      'Híbrida (común y especial)',
      '2.º',
    ])
      expect(within(datos).getByText(valor)).toBeInTheDocument()

    expect(document.title).toBe('TRAMA · Datos personales')

    // El menú se cierra al navegar.
    expect(botonMas).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(botonMas)

    // Datos personales sigue marcado como sección activa.
    expect(
      within(nav).getByRole('link', {
        name: 'Datos personales',
        current: 'page',
      }),
    ).toBeInTheDocument()

    await userEvent.click(
      within(nav).getByRole('link', {
        name: 'Red',
        exact: true,
      }),
    )

    await screen.findByRole('heading', { name: 'Red', level: 2 })

    expect(botonMas).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(botonMas)

    expect(
      within(nav).getByRole('link', {
        name: 'Notas',
        exact: true,
      }),
    ).toBeInTheDocument()

    await userEvent.click(botonMas)

    await userEvent.click(
      screen.getByRole('link', { name: /^Volver al perfil de / }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Fortalezas' }),
    ).toBeInTheDocument()
  })
  it('no consulta aportes para mostrar datos personales y señala campos no informados', async () => {
    cliente.get.mockResolvedValue({ data: { ...proyecto, apodo: null } })
    abrir('datos-personales')
    await screen.findByRole('heading', { name: 'Datos personales' })
    expect(screen.getByText('No informado')).toBeInTheDocument()
    // Lee el proyecto (y la lista de proyectos para saber si es admin, 8.2), nunca los aportes
    expect(cliente.get.mock.calls.some(([ruta]) => ruta.includes('/aportes'))).toBe(false)
    expect(cliente.get).toHaveBeenCalledWith(`/proyectos/${id}`, {
      signal: expect.any(AbortSignal),
    })
  })
  it('el tutor administrador del niño ve Editar y la zona para eliminar el perfil', async () => {
    cliente.get.mockImplementation(async (ruta) => ({
      data:
        ruta === '/proyectos'
          ? [{ id, nombre: proyecto.nombre, rol: 'TUTOR', esAdmin: true }]
          : { ...proyecto, puedeCargar: true },
    }))
    abrir('datos-personales')
    expect(
      await screen.findByRole('button', { name: 'Editar datos personales' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Eliminar perfil' })).toBeInTheDocument()
    // La foto del niño se cambia con el lápiz de la cabecera
    expect(await screen.findByRole('button', { name: 'Subir foto' })).toBeInTheDocument()
  })
  it('el admin edita el tipo de escuela y conserva un grado escrito a mano', async () => {
    cliente.get.mockImplementation(async (ruta) => ({
      data:
        ruta === '/proyectos'
          ? [{ id, nombre: proyecto.nombre, rol: 'TUTOR', esAdmin: true }]
          : { ...proyecto, puedeCargar: true },
    }))
    cliente.put.mockResolvedValueOnce({ data: { ...proyecto, tipoEscuela: 'COMUN' } })
    abrir('datos-personales')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Editar datos personales' }),
    )
    const grado = screen.getByLabelText('Grado', { exact: true })
    expect(grado).toHaveValue('2.º')
    expect(within(grado).getByRole('option', { name: '7.º grado' })).toBeInTheDocument()
    await userEvent.selectOptions(
      screen.getByLabelText('Tipo de escuela', { exact: true }),
      'COMUN',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(cliente.put).toHaveBeenCalledWith(
      `/proyectos/${id}`,
      expect.objectContaining({ tipoEscuela: 'COMUN', grado: '2.º' }),
    )
    expect(
      await screen.findByText('Datos actualizados correctamente.'),
    ).toBeInTheDocument()
  })
  it('un miembro que no es administrador no ve Editar ni la zona para eliminar', async () => {
    cliente.get.mockImplementation(async (ruta) => ({
      data:
        ruta === '/proyectos'
          ? [{ id, nombre: proyecto.nombre, rol: 'FAMILIAR', esAdmin: false }]
          : { ...proyecto, puedeCargar: true },
    }))
    abrir('datos-personales')
    await screen.findByRole('heading', { name: 'Datos personales' })
    expect(
      screen.queryByRole('button', { name: 'Editar datos personales' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Eliminar perfil' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Subir foto' })).not.toBeInTheDocument()
  })
  it('no expone datos personales cuando falta permiso', async () => {
    cliente.get.mockRejectedValue({ response: { status: 403 } })
    abrir('datos-personales')
    await screen.findByRole('alert')
    expect(screen.queryByText('Colegio ficticio')).not.toBeInTheDocument()
  })
  it.each(['datos-personales', 'notas'])(
    'protege el acceso directo a %s',
    (slug) => {
      abrir(slug, false)
      expect(
        screen.getByRole('heading', { name: 'Hola de nuevo' }),
      ).toBeInTheDocument()
      expect(cliente.get).not.toHaveBeenCalled()
    },
  )
})

describe('Notas con fecha y hora', () => {
  it('permite escribir una nota y muestra el instante devuelto por el servidor', async () => {
    abrir()
    const nav = await screen.findByRole('navigation', {
      name: 'Espacios del perfil',
    })

    await userEvent.click(
      within(nav).getByRole('button', {
        name: 'Más',
        exact: true,
      }),
    )

    await userEvent.click(
      within(nav).getByRole('link', {
        name: 'Notas',
        exact: true,
      }),
    )
    expect(
      await screen.findByText('Todavía no hay notas. ¡Escribí la primera!'),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Agregar nota' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Título' }), {
      target: { value: 'Nota ficticia nueva' },
    })
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Texto de la nota' }),
      { target: { value: 'Texto ficticio nuevo' } },
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Seleccioná un tipo de nota',
      }),
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Orientación',
        exact: true,
      }),
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: /^Elegir quién puede ver/,
      }),
    )

    await userEvent.click(
      screen.getByRole('checkbox', {
        name: /^Toda la red/,
      }),
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Guardar nota' }),
    )
    expect(
      await screen.findByRole('heading', { name: 'Nota ficticia nueva' }),
    ).toBeInTheDocument()
    const articulo = screen.getByRole('article')
    expect(articulo.querySelector('time')).toHaveAttribute('datetime', instante)
    expect(articulo.querySelector('time')).toHaveTextContent(
      /\d{2}\/\d{2}\/\d{4}.*\d{2}:\d{2}$/,
    )
    expect(within(articulo).getByText(/Creada:/)).toBeInTheDocument()
    expect(screen.queryByText(/Última edición:/)).not.toBeInTheDocument()
    expect(cliente.post).toHaveBeenCalledExactlyOnceWith(
      `/proyectos/${id}/aportes`,
      {
        tipo: 'NOTA_PROFESIONAL',
        titulo: 'Nota ficticia nueva',
        contenido: 'Texto ficticio nuevo',
        visibilidad: 'TODOS',
        // 4.2: tipo de nota elegido y fecha de hoy por defecto
        datos: JSON.stringify({ tipoNota: 'ORIENTACION', fecha: hoyIso() }),
      },
    )
    expect(document.title).toBe('TRAMA · Notas')
  })
  it('edita una nota propia conservando fecha original y mostrando la última edición', async () => {
    aportes = [nota]
    abrir('notas')
    await abrirOpciones('Nota ficticia')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Editar nota: Nota ficticia' }),
    )
    expect(
      within(screen.getByRole('form')).getByRole('button', {
        name: 'Orientación',
        exact: true,
        expanded: false,
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('textbox', { name: 'Fecha de referencia' }),
    ).toHaveValue('17/10/2026')
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Texto de la nota' }),
      { target: { value: 'Texto ficticio editado' } },
    )
    await userEvent.click(screen.getByRole('button', { name: 'Guardar nota' }))
    expect(
      await screen.findByText('Texto ficticio editado'),
    ).toBeInTheDocument()
    await waitFor(() => {
      const tiempos = screen.getByRole('article').querySelectorAll('time')
      expect(tiempos).toHaveLength(2)
      expect(tiempos[0]).toHaveAttribute('datetime', instante)
      expect(tiempos[1]).toHaveAttribute('datetime', '2026-10-18T16:05:06Z')
    })
    expect(cliente.put).toHaveBeenCalledExactlyOnceWith(
      `/proyectos/${id}/aportes/${nota.id}`,
      expect.objectContaining({
        datos: JSON.stringify({
          tipoNota: 'ORIENTACION',
          fecha: '2026-10-17',
        }),
      }),
    )
  })
  it('mantiene las notas fuera de las seis secciones de la portada', async () => {
    aportes = [nota]
    abrir()
    await screen.findByRole('heading', { name: 'Fortalezas' })
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(6)
    expect(
      screen.queryByRole('heading', { name: nota.titulo }),
    ).not.toBeInTheDocument()
  })
  it('no permite editar notas de otro autor', async () => {
    aportes = [{ ...nota, puedeEditar: false }]
    puedeCrear = false
    abrir('notas')
    await screen.findByRole('heading', { name: nota.titulo })
    expect(
      screen.queryByRole('button', { name: /^Editar nota:/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Agregar nota' }),
    ).not.toBeInTheDocument()
  })
it('conserva el texto y muestra error si falla el guardado de una nota', async () => {
    cliente.post.mockRejectedValue({ response: { status: 500 } })

    abrir('notas')

    await userEvent.click(
      await screen.findByRole('button', { name: 'Agregar nota' }),
    )

    fireEvent.change(screen.getByRole('textbox', { name: 'Título' }), {
      target: { value: 'Nota pendiente' },
    })

    fireEvent.change(
      screen.getByRole('textbox', { name: 'Texto de la nota' }),
      { target: { value: 'Texto pendiente de guardar' } },
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Seleccioná un tipo de nota',
      }),
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Orientación',
        exact: true,
      }),
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: /^Elegir quién puede ver/,
      }),
    )

    await userEvent.click(
      screen.getByRole('checkbox', {
        name: /^Toda la red/,
      }),
    )

    fireEvent.submit(screen.getByRole('form'))

    expect(cliente.post).toHaveBeenCalledTimes(1)

    await screen.findByRole('alert')

    expect(
      screen.getByRole('textbox', { name: 'Título' }),
    ).toHaveValue('Nota pendiente')

    expect(
      screen.getByRole('textbox', { name: 'Texto de la nota' }),
    ).toHaveValue('Texto pendiente de guardar')

    expect(textosDeAvisos()).toHaveLength(0)
  })
})
