import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef } from 'react'
import D from './datos.js'
import { conIds, proximaMeta } from './logica/arbol.js'
import { deClave, masNuevoPrimero, sumarDias } from './logica/fechas.js'
import { guardarUltima } from './logica/opciones.js'
import { hashDe, PAGINAS, vistaDe } from './logica/rutas.js'
import Ajustes from './secciones/Ajustes.jsx'
import Apuntes from './secciones/Apuntes.jsx'
import ArbolMetas from './secciones/ArbolMetas.jsx'
import Bitacora from './secciones/Bitacora.jsx'
import Decisiones from './secciones/Decisiones.jsx'
import Juego from './secciones/Juego.jsx'
import Mapa from './secciones/Mapa.jsx'
import Ruta from './secciones/Ruta.jsx'
import { Barras, Cabecera, useRuta } from './ui/Navegacion.jsx'
import { RESORTE } from './ui/movimiento.js'

/** Título grande de cada apartado: la página arriba en pequeño y una línea que dice qué hay. */
function Titulo({ pagina, titulo, bajada }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-juego text-base tracking-wide text-zinc-500 uppercase">{pagina}</span>
      <h1 className="font-titulo text-4xl leading-none font-extrabold tracking-tight">{titulo}</h1>
      {bajada && <p className="mt-0.5 text-lg leading-snug text-zinc-600">{bajada}</p>}
    </div>
  )
}

export default function App() {
  const ruta = useRuta()
  const { pagina } = ruta
  const info = PAGINAS.find((x) => x.id === pagina)
  const vista = vistaDe(ruta)
  const principal = useRef(null)
  const primeraVez = useRef(true)
  const hoy = new Date()
  const raiz = useMemo(() => conIds(D.metas), [])
  const proxima = useMemo(() => proximaMeta(raiz), [raiz])
  const enCurso = [...D.semanas].reverse().find((s) => deClave(s.inicio) <= hoy)
  const fase =
    D.fases.find((f) => hoy >= deClave(f.inicio) && hoy < sumarDias(deClave(f.fin), 1)) ??
    (hoy < deClave(D.fases[0].inicio) ? D.fases[0] : D.fases[D.fases.length - 1])
  const entradas = [...D.bitacora].sort(masNuevoPrimero)
  const p = D.proyecto
  const clave = `${pagina}/${vista?.id ?? ''}`

  // Al cambiar de página o apartado: arriba del todo, título de la pestaña, foco al contenido (lectores de pantalla)
  // y se recuerda como «la última» (Ajustes > Al abrir la página).
  useEffect(() => {
    document.title = pagina === 'inicio' ? `Mapa del plan · ${p.nombre}` : `${vista?.nombre ?? info.nombre} · ${p.nombre}`
    guardarUltima(hashDe(pagina, vista?.id))
    if (primeraVez.current) {
      primeraVez.current = false
      return
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
    principal.current?.focus({ preventScroll: true })
  }, [clave, pagina, vista, info, p.nombre])

  const titulo = vista && <Titulo pagina={info.nombre} titulo={vista.nombre} bajada={vista.bajada} />
  const contenido = {
    plan: () => (vista.id === 'ruta' ? <Ruta D={D} fase={fase} enCurso={enCurso} /> : <ArbolMetas raiz={raiz} proxima={proxima} />),
    registro: () =>
      vista.id === 'decisiones' ? (
        <Decisiones decisiones={D.decisiones} />
      ) : vista.id === 'apuntes' ? (
        <Apuntes />
      ) : (
        <Bitacora entradas={entradas} decisiones={D.decisiones} desde={p.inicio} />
      ),
    juego: () => (
      <Juego vista={vista.id} juego={D.juego} zonas={D.zonas} zonasNota={D.zonasNota} validacion={D.validacion} decisiones={D.decisiones} fases={D.fases} semanas={D.semanas} />
    ),
    ajustes: () => <Ajustes proyecto={p} />,
  }

  // El mapa ocupa la pantalla completa (sin la animación de página, que movería lo fijo).
  if (pagina === 'inicio')
    return (
      <>
        <Barras ruta={ruta} />
        <main ref={principal} tabIndex={-1} aria-label="Mapa del plan" className="outline-none">
          <h1 className="sr-only">{p.nombre}: mapa del plan</h1>
          <Mapa />
        </main>
      </>
    )

  return (
    <>
      {!vista && <Cabecera nombre={p.nombre} />}
      <Barras ruta={ruta} />

      <main ref={principal} tabIndex={-1} aria-label={vista?.nombre ?? info.nombre} className={`mx-auto max-w-2xl px-4 pt-4 pb-36 outline-none sm:px-5 ${vista?.id === 'almanaque' ? 'lg:max-w-7xl lg:pb-0' : ''}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={clave}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.12 } }}
            transition={RESORTE.suave}
            className="flex flex-col gap-8"
          >
            {titulo}
            {contenido[pagina]()}
          </motion.div>
        </AnimatePresence>
      </main>
    </>
  )
}
