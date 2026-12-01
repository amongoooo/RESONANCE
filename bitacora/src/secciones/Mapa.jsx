import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { atajosDe, CAJA_MUNDO, cajaDe, CARACOL, CONTINENTES, curvaAtajo, detalleDe, encuadrar, entreCajas, hashZona, limitar, lugaresDe, lugarPos, nombreLugar, salaPos, zonasDelMapa, zoomEn } from '../logica/mapa.js'
import { Especies, Flecha } from '../ui/Iconos.jsx'
import Pulsable from '../ui/Pulsable.jsx'
import { RESORTE } from '../ui/movimiento.js'
import { useReducido } from '../ui/useOpciones.js'

const color = (z) => `var(--color-${z.color})`
// Abajo hay que dejar sitio a la barra de páginas.
const SOBRE_BARRA = 'bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.25rem)]'
// Color del punto de los lugares que no son la guarida ni el camino.
const PUNTO = { rama: 'var(--color-zinc-400)', riesgo: 'var(--color-riesgo)' }
// Texto blanco sobre el velo de las orillas.
const SOMBRA = '[text-shadow:0_1px_3px_rgb(0_0_0/0.55),0_0_14px_rgb(0_0_0/0.35)]'
// Tamaño en pantalla: lo que va dentro de un marcador se dibuja en píxeles y se escala con --k (unidades del mundo por píxel).
const px = (n) => `calc(var(--k, 1) * ${n}px)`

/** Algo del mapa que se toca. `en` lo mantiene del mismo tamaño en pantalla, centrado en ese punto. */
function Tocable({ etiqueta, ir, en, elegido, tenue, children }) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={etiqueta}
      aria-pressed={elegido ? true : undefined}
      data-en={en ? `${en.x} ${en.y}` : undefined}
      className={`cursor-pointer outline-none transition-opacity duration-300 focus-visible:outline-none motion-reduce:transition-none [&:focus-visible_.aro]:stroke-blanco [&:focus-visible_.aro]:[stroke-width:3] ${tenue ? 'opacity-30' : ''}`}
      onClick={(e) => {
        e.stopPropagation()
        ir()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          ir()
        }
      }}
    >
      {children}
    </g>
  )
}

/** Nombre que flota sobre el mapa (en píxeles de pantalla, dentro de un Tocable con `en`). */
const Nombre = ({ x, y, tam = 12, halo = 'var(--color-tierra)', children }) => (
  <text x={x} y={y} textAnchor="middle" className="pointer-events-none fill-zinc-900 font-titulo font-bold" style={{ fontSize: tam, stroke: halo, strokeWidth: tam * 0.3, paintOrder: 'stroke', strokeLinejoin: 'round' }}>
    {children}
  </text>
)

/** Nombre escrito a lo largo de un camino o atajo, en su dirección y encima de él. */
const EnCamino = ({ id, halo, children }) => (
  <text dy="-0.55em" textAnchor="middle" className="pointer-events-none fill-zinc-900 font-titulo font-bold" style={{ fontSize: px(11.5), stroke: halo, strokeWidth: px(3.2), paintOrder: 'stroke', strokeLinejoin: 'round' }}>
    <textPath href={`#${id}`} startOffset="50%">{children}</textPath>
  </text>
)

/** Aparece y se va creciendo desde su centro (las islas del mapa al abrirse o cerrarse). */
const Isla = ({ children, retraso = 0 }) => (
  <motion.g initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: 1, scale: 1, transition: { ...RESORTE.suave, delay: retraso } }} exit={{ opacity: 0, scale: 0.3, transition: { duration: 0.18 } }}>
    {children}
  </motion.g>
)

/** Las salas de un lugar abierto: salen de su isla en cadena y vuelven a ella al cerrarse. */
function Salas({ z, L, ir, elegido }) {
  const c = lugarPos(z, L.k)
  const n = L.salas.length
  const arriba = { x: c.x, y: c.y - 16 }
  const desde = (p) => ({ x: c.x - p.x, y: c.y - p.y, scale: 0.2, opacity: 0 })
  return (
    <motion.g aria-label={`Salas de ${nombreLugar(z, L)}`} initial="cerrada" animate="abierta" exit="cerrada">
      <motion.g variants={{ cerrada: { opacity: 0 }, abierta: { opacity: 1, transition: { delay: 0.15 } } }}>
        <Tocable etiqueta={nombreLugar(z, L)} ir={ir} en={arriba} elegido={elegido}>
          <rect x={arriba.x - 70} y={arriba.y - 26} width={140} height={22} fill="transparent" />
          <Nombre x={arriba.x} y={arriba.y - 10} tam={12}>{nombreLugar(z, L)}</Nombre>
        </Tocable>
      </motion.g>
      {L.salas.map((s, i) => {
        if (!i) return null
        const p = salaPos(c, n, i)
        const q = salaPos(c, n, i - 1)
        return (
          <motion.line
            key={`l${s.id}`}
            variants={{ cerrada: { x1: c.x, y1: c.y, x2: c.x, y2: c.y, opacity: 0 }, abierta: { x1: q.x, y1: q.y, x2: p.x, y2: p.y, opacity: 1, transition: { ...RESORTE.suave, delay: i * 0.035 } } }}
            stroke={color(z)}
            strokeWidth={1.2}
          />
        )
      })}
      {L.salas.map((s, i) => {
        const p = salaPos(c, n, i)
        return (
          <motion.g key={s.id} variants={{ cerrada: { ...desde(p), transition: { duration: 0.2, delay: (n - i) * 0.02 } }, abierta: { x: 0, y: 0, scale: 1, opacity: 1, transition: { ...RESORTE.suave, delay: i * 0.035 } } }}>
            <title>{`${s.id} ${s.nombre}: ${s.que}`}</title>
            <rect x={p.x - 5.5} y={p.y - 4} width={11} height={8} rx={1.5} className="fill-white" stroke={color(z)} strokeWidth={1} strokeDasharray={L.pendiente ? '2 1.5' : undefined} />
            <text x={p.x} y={p.y + 1.4} textAnchor="middle" className="pointer-events-none fill-zinc-900 font-dato" style={{ fontSize: 3.6 }}>{s.id}</text>
            <text x={p.x} y={p.y + (i % 2 ? 9 : -6)} textAnchor="middle" className="pointer-events-none fill-zinc-900 font-titulo font-bold" style={{ fontSize: 2.6, stroke: 'var(--color-tierra)', strokeWidth: 0.8, paintOrder: 'stroke' }}>{s.nombre}</text>
          </motion.g>
        )
      })}
    </motion.g>
  )
}

const Pendiente = ({ children }) => <span className="rounded border border-dashed border-blanco/70 px-1 font-dato text-xs text-blanco/85">{children}</span>
const Etiqueta = ({ children }) => <h4 className="mt-1 font-dato text-xs font-medium tracking-wider text-blanco/75 uppercase">{children}</h4>
const Lista = ({ filas }) => (
  <ul className="flex flex-col gap-1">
    {filas.map(([id, texto]) => (
      <li key={id}>
        <span className="font-dato text-sm text-blanco/75">{id}</span> {texto}
      </li>
    ))}
  </ul>
)

/** Acceso directo: transparente con borde blanco. */
const Acceso = ({ nombre, detalle, punto, ir }) => (
  <li>
    <button type="button" onClick={ir} className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-blanco/80 px-3 py-2 text-left text-blanco">
      <span className="size-3 shrink-0 rounded-full ring-1 ring-blanco/80" style={{ background: punto }} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold">{nombre}</span>
        {detalle && <span className="text-sm leading-snug text-blanco/80">{detalle}</span>}
      </span>
      <Flecha width={18} height={18} className="shrink-0 text-blanco/80" />
    </button>
  </li>
)

/** Lo que dice arriba: por dónde volver, el nombre y una línea. */
function titulos(estado, zs) {
  const z = zs.find((x) => x.n === estado.z)
  const L = z && estado.lugar ? lugaresDe(z).find((l) => l.k === estado.lugar) : null
  const migas = []
  if (Object.keys(estado).length) migas.push(['Mundo', {}])
  if (z && (L || estado.atajo)) migas.push([`Zona ${z.n} · ${z.corto}`, { z: z.n }])
  if (estado.caracol && estado.lugar) {
    const C = CARACOL.lugares.find((l) => l.k === estado.lugar)
    return { migas: [...migas, ['El caracol', { caracol: true }]], titulo: C.nombre, sub: 'En el caracol' }
  }
  if (estado.caracol) return { migas, titulo: CARACOL.nombre, sub: 'Lugar central' }
  if (estado.atajo) return { migas, titulo: `Atajo entre ${estado.atajo.a.corto} y ${estado.atajo.b.corto}`, sub: 'Del mundo: une dos zonas vecinas' }
  if (L) return { migas, titulo: nombreLugar(z, L), sub: L.que }
  if (z) return { migas, titulo: `Zona ${z.n} · ${z.corto}`, sub: z.region }
  return { migas, titulo: 'El mundo', sub: 'Arrastra para recorrerlo y pellizca o usa la rueda para acercarte. Toca algo para abrirlo.' }
}

/** Lo que dice abajo: el contenido de lo que abriste. */
function Contenido({ estado, zs, atajos, ir }) {
  const z = zs.find((x) => x.n === estado.z)
  if (estado.caracol && estado.lugar) return <p>{CARACOL.lugares.find((l) => l.k === estado.lugar).texto}</p>
  if (estado.caracol)
    return (
      <>
        <p>{CARACOL.texto}</p>
        <ul className="flex flex-col gap-1.5">
          {CARACOL.lugares.map((l) => (
            <Acceso key={l.k} nombre={l.nombre} punto="var(--color-tierra-isla)" ir={() => ir({ caracol: true, lugar: l.k })} />
          ))}
        </ul>
      </>
    )
  if (estado.atajo)
    return (
      <>
        <p>Une dos zonas vecinas sin pasar por el caracol. Aquí se combinan lecciones de las dos zonas (paso 4 del ciclo).</p>
        {estado.atajo.texto && (
          <>
            <Etiqueta>Lo que se combina</Etiqueta>
            <p>{estado.atajo.texto}</p>
          </>
        )}
        <p className="text-sm text-blanco/85"><Pendiente>por pensar</Pendiente> Quizá no haya atajos sino tirolesas o algo parecido que las tribus no puedan usar; por eso migran juntas al caracol.</p>
      </>
    )
  if (!z) return null
  const lugares = lugaresDe(z)
  if (estado.lugar) {
    const L = lugares.find((l) => l.k === estado.lugar)
    return (
      <>
        {L.texto && <p>{L.texto}</p>}
        <Etiqueta>Salas</Etiqueta>
        {L.salas.length > 0 ? <Lista filas={L.salas.map((s) => [s.id, <><b>{s.nombre}</b> · {s.que}</>])} /> : <p><Pendiente>por decidir</Pendiente> Cuántas salas lleva se decide al retomar la zona.</p>}
        {L.k === 'guarida' && z.lecciones.length > 0 && (
          <>
            <Etiqueta>Lo que se siente aquí</Etiqueta>
            <Lista filas={z.lecciones.map((l) => [l.id, l.titulo])} />
          </>
        )}
        {L.k === 'camino' && z.lecciones.length > 0 && (
          <>
            <Etiqueta>Lo que se practica</Etiqueta>
            <Lista filas={z.lecciones.map((l) => [l.id, l.practica])} />
          </>
        )}
      </>
    )
  }
  const de = (k) => lugares.find((l) => l.k === k)
  const salas = (L) => (L.salas.length ? `${L.salas.length} ${L.salas.length === 1 ? 'sala' : 'salas'}` : 'salas por decidir')
  const vecinos = atajos.filter((a) => a.a.n === z.n || a.b.n === z.n)
  return (
    <>
      {z.intro && <p>{z.intro}</p>}
      {!z.aprobada && <p className="text-sm text-blanco/85">Idea a futuro: se retoma después de cerrar la zona 1 y puede cambiar.</p>}
      <ul className="flex flex-col gap-1.5">
        {['guarida', 'camino'].map((k) => de(k) && <Acceso key={k} nombre={nombreLugar(z, de(k))} detalle={`${de(k).que} · ${salas(de(k))}`} punto={color(z)} ir={() => ir({ z: z.n, lugar: k })} />)}
        {vecinos.map((a) => {
          const otra = a.a.n === z.n ? a.b : a.a
          return <Acceso key={a.id} nombre={`Atajo a la zona ${otra.n} · ${otra.corto}`} detalle="Combinar con la zona vecina" punto="var(--color-zinc-400)" ir={() => ir({ z: z.n, atajo: a })} />
        })}
        {['rama', 'riesgo'].map((k) => de(k) && <Acceso key={k} nombre={de(k).nombre} detalle={`${de(k).que} · ${salas(de(k))}`} punto={PUNTO[k]} ir={() => ir({ z: z.n, lugar: k })} />)}
      </ul>
    </>
  )
}

/**
 * El mapa del plan a pantalla completa. Se recorre arrastrando y se acerca con pellizco o rueda: de lejos se ven
 * las zonas; más cerca, las guaridas, los puntos y el caracol con sus lugares; muy cerca, las salas. Solo se ven
 * nombres hasta que se abre algo: entonces su nombre sale arriba y su contenido abajo, sobre el desenfoque de
 * las orillas. El almanaque queda en un botón.
 */
export default function Mapa() {
  const zs = useMemo(() => zonasDelMapa(), [])
  const atajos = useMemo(() => atajosDe(zs), [zs])
  const [estado, setEstado] = useState({})
  const [detalle, setDetalle] = useState(1)
  // Los nombres de caminos y atajos salen al acercarse un poco (de lejos se amontonan).
  const [rutas, setRutas] = useState(false)
  const reducir = useReducido()
  const svg = useRef(null)
  const caja = useRef(CAJA_MUNDO)
  const vuelo = useRef(0)
  const arrastro = useRef(false)
  const arriba = useRef(null)
  const abajo = useRef(null)
  const z = zs.find((x) => x.n === estado.z)
  const abierto = Object.keys(estado).length > 0
  // Con un lugar abierto, lo demás se apaga y pierde su nombre.
  const enLugar = !!estado.lugar

  const pantalla = () => {
    const r = svg.current.getBoundingClientRect()
    return { r, ancho: r.width || 1, alto: r.height || 1 }
  }
  // Pone la caja: viewBox, tamaño de los marcadores y cuánto detalle se ve.
  const poner = (c) => {
    if (!svg.current) return
    caja.current = c
    const { ancho } = pantalla()
    const k = c[2] / ancho
    svg.current.setAttribute('viewBox', c.map((v) => v.toFixed(2)).join(' '))
    svg.current.style.setProperty('--k', k.toFixed(5))
    svg.current.querySelectorAll('[data-en]').forEach((g) => {
      const [x, y] = g.dataset.en.split(' ').map(Number)
      g.setAttribute('transform', `translate(${x} ${y}) scale(${k.toFixed(5)}) translate(${-x} ${-y})`)
    })
    setDetalle(detalleDe(c, ancho))
    setRutas(k < 1.4)
  }
  // La misma caja con la forma de la pantalla (así el mapa nunca se deforma ni deja bandas).
  const formaDe = (c, ancho, alto) => {
    const w = c[2]
    const h = (w * alto) / ancho
    return [c[0], c[1] + c[3] / 2 - h / 2, w, h]
  }

  // Al abrir algo, el mapa vuela hasta encuadrarlo en el hueco libre entre el título y el contenido.
  useLayoutEffect(() => {
    const { ancho, alto } = pantalla()
    const destino = limitar(
      encuadrar(cajaDe(estado, zs), {
        ancho,
        alto,
        arriba: (arriba.current?.offsetHeight ?? 80) + 24,
        abajo: abierto ? Math.min(alto * 0.42, (abajo.current?.offsetHeight ?? 200) + 110) : 100,
      }),
    )
    const de = caja.current[3] ? formaDe(caja.current, ancho, alto) : destino
    const t0 = performance.now()
    const dur = reducir ? 0 : 600
    const paso = (t) => {
      const k = dur ? Math.min(1, (t - t0) / dur) : 1
      poner(entreCajas(de, destino, k))
      if (k < 1) vuelo.current = requestAnimationFrame(paso)
    }
    cancelAnimationFrame(vuelo.current)
    vuelo.current = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(vuelo.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado, zs, reducir])

  // Recorrer: arrastrar con un dedo o el ratón, pellizcar con dos, rueda o trackpad. Al girar la pantalla, se acomoda.
  useEffect(() => {
    const el = svg.current
    const dedos = new Map()
    let gesto = null
    const empezar = () => {
      const pts = [...dedos.values()]
      if (pts.length === 1) gesto = { x0: pts[0].x, y0: pts[0].y, c0: caja.current, movido: gesto?.movido ?? false }
      else if (pts.length === 2) gesto = { d0: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1, m0: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }, c0: caja.current, movido: true }
    }
    const abajoDedo = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      cancelAnimationFrame(vuelo.current)
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (dedos.size === 1) arrastro.current = false
      empezar()
    }
    const mover = (e) => {
      if (!dedos.has(e.pointerId) || !gesto) return
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const { r, ancho, alto } = pantalla()
      const pts = [...dedos.values()]
      if (pts.length === 1 && gesto.x0 !== undefined) {
        const dx = pts[0].x - gesto.x0
        const dy = pts[0].y - gesto.y0
        if (!gesto.movido && Math.hypot(dx, dy) < 6) return
        gesto.movido = true
        arrastro.current = true
        const k = gesto.c0[2] / ancho
        poner(limitar([gesto.c0[0] - dx * k, gesto.c0[1] - dy * k, gesto.c0[2], gesto.c0[3]]))
      } else if (pts.length === 2 && gesto.d0) {
        arrastro.current = true
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1
        const m = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }
        const c = zoomEn(gesto.c0, gesto.d0 / d, (gesto.m0.x - r.left) / ancho, (gesto.m0.y - r.top) / alto)
        const k = c[2] / ancho
        poner(limitar([c[0] - (m.x - gesto.m0.x) * k, c[1] - (m.y - gesto.m0.y) * k, c[2], c[3]]))
      }
    }
    const soltar = (e) => {
      if (!dedos.delete(e.pointerId)) return
      if (dedos.size) empezar()
      else gesto = null
    }
    const rueda = (e) => {
      e.preventDefault()
      cancelAnimationFrame(vuelo.current)
      const { r, ancho, alto } = pantalla()
      const f = Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.01 : 0.002))
      poner(limitar(zoomEn(caja.current, f, (e.clientX - r.left) / ancho, (e.clientY - r.top) / alto)))
    }
    const girar = () => {
      const { ancho, alto } = pantalla()
      poner(limitar(formaDe(caja.current, ancho, alto)))
    }
    el.addEventListener('pointerdown', abajoDedo)
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
    el.addEventListener('wheel', rueda, { passive: false })
    window.addEventListener('resize', girar)
    return () => {
      el.removeEventListener('pointerdown', abajoDedo)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
      el.removeEventListener('wheel', rueda)
      window.removeEventListener('resize', girar)
    }
  }, [])

  // Al cambiar el detalle aparecen marcadores nuevos: hay que darles su tamaño.
  useLayoutEffect(() => {
    poner(caja.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detalle, estado])

  const ir = (nuevo) => setEstado(nuevo)
  // Tocar el mar (sin arrastrar) sube una capa.
  const subir = () => {
    if (estado.lugar && estado.caracol) return ir({ caracol: true })
    ir(z && (estado.lugar || estado.atajo) ? { z: z.n } : {})
  }
  const { migas, titulo, sub } = titulos(estado, zs)

  return (
    <div
      className="fixed inset-0 touch-none overflow-hidden bg-mar select-none"
      onClickCapture={(e) => {
        if (arrastro.current) {
          e.stopPropagation()
          e.preventDefault()
          arrastro.current = false
        }
      }}
      onClick={subir}
    >
      <MotionConfig reducedMotion={reducir ? 'always' : 'never'}>
      <svg ref={svg} viewBox={CAJA_MUNDO.join(' ')} preserveAspectRatio="xMidYMid slice" className="block size-full cursor-grab active:cursor-grabbing" role="group" aria-label="Mapa del plan: el caracol al centro y las zonas alrededor">
        <defs>
          {zs.map((x) => {
            const [a, b] = x.x < CARACOL.x ? [x, CARACOL] : [CARACOL, x]
            return <path key={x.id} id={`ruta-${x.n}`} d={`M${a.x} ${a.y} L${b.x} ${b.y}`} />
          })}
          {atajos.map((a) => (
            <path key={a.id} id={`atajo-${a.id}`} d={a.a.x <= a.b.x ? curvaAtajo(a.a, a.b) : curvaAtajo(a.b, a.a)} />
          ))}
        </defs>
        <rect x={-3000} y={-3000} width={7000} height={6600} className="fill-mar" />
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${i * 80 - 40} ${40 + ((i * 37) % 560)} q 14 -6 28 0 t 28 0`} fill="none" className="stroke-mar-ola" strokeWidth={3} strokeLinecap="round" />
        ))}
        {CONTINENTES.map((d) => (
          <path key={d} d={d} className="fill-tierra stroke-orilla" strokeWidth={3} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        ))}

        {/* Atajos por el mar, con su nombre encima. */}
        {atajos.map((a) => {
          const elegido = estado.atajo?.id === a.id
          return (
            <Tocable key={a.id} etiqueta={`Atajo entre ${a.a.corto} y ${a.b.corto}`} ir={() => ir(z && (z.n === a.a.n || z.n === a.b.n) ? { z: z.n, atajo: a } : { atajo: a })} elegido={elegido} tenue={enLugar}>
              <use href={`#atajo-${a.id}`} fill="none" stroke="transparent" strokeWidth={26} vectorEffect="non-scaling-stroke" />
              <use href={`#atajo-${a.id}`} fill="none" className="stroke-zinc-900" strokeOpacity={elegido ? 0.9 : 0.55} strokeWidth={elegido ? 6 : 3} strokeDasharray="9 8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              {rutas && !enLugar && <EnCamino id={`atajo-${a.id}`} halo="var(--color-mar)">{`atajo ${a.a.x <= a.b.x ? `${a.a.corto} – ${a.b.corto}` : `${a.b.corto} – ${a.a.corto}`}`}</EnCamino>}
            </Tocable>
          )
        })}

        {/* Caminos del caracol a cada zona, con su nombre encima y en su dirección. */}
        {zs.map((x) => {
          const elegido = estado.z === x.n && (!estado.lugar || estado.lugar === 'camino') && !estado.atajo
          const abiertoAqui = estado.z === x.n && estado.lugar === 'camino'
          return (
            <Tocable key={x.id} etiqueta={`Camino del caracol a ${x.corto}`} ir={() => ir({ z: x.n, lugar: 'camino' })} elegido={elegido} tenue={enLugar && !abiertoAqui}>
              <use href={`#ruta-${x.n}`} fill="none" stroke="transparent" strokeWidth={26} vectorEffect="non-scaling-stroke" />
              <use href={`#ruta-${x.n}`} fill="none" stroke={color(x)} strokeWidth={elegido ? 12 : 7} strokeDasharray={x.aprobada ? undefined : '3 11'} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              {rutas && !enLugar && <EnCamino id={`ruta-${x.n}`} halo="var(--color-tierra)">camino al caracol</EnCamino>}
            </Tocable>
          )
        })}

        {/* De cerca, cada zona es su guarida con sus puntos (islas). Solo la que abres despliega sus salas. */}
        <AnimatePresence>
          {detalle >= 2 &&
            zs.flatMap((x) =>
              lugaresDe(x).flatMap((L) => {
                const c = lugarPos(x, L.k)
                const elegido = estado.z === x.n && estado.lugar === L.k
                const llave = `${x.n}${L.k}`
                const piezas = []
                if (L.k === 'rama' || L.k === 'riesgo')
                  piezas.push(
                    <motion.path key={`${llave}-linea`} initial={{ opacity: 0 }} animate={{ opacity: enLugar ? 0.3 : 1 }} exit={{ opacity: 0 }} d={`M${x.x} ${x.y} L${c.x} ${c.y}`} stroke={PUNTO[L.k]} strokeWidth={2.5} strokeDasharray="5 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />,
                  )
                if (elegido && L.salas.length) return [...piezas, <Salas key={`${llave}-salas`} z={x} L={L} ir={() => ir({ z: x.n, lugar: L.k })} elegido />]
                if (L.k === 'camino') return piezas
                piezas.push(
                  <Isla key={`${llave}-isla`}>
                    <Tocable etiqueta={nombreLugar(x, L)} ir={() => ir({ z: x.n, lugar: L.k })} en={c} elegido={elegido} tenue={enLugar && !elegido}>
                      {L.k === 'guarida' ? (
                        <>
                          <circle cx={c.x} cy={c.y} r={20} fill="transparent" />
                          <path className="aro fill-white" d={`M${c.x - 9} ${c.y - 1} L${c.x} ${c.y - 10} L${c.x + 9} ${c.y - 1} V${c.y + 8} H${c.x - 9} Z`} stroke={color(x)} strokeWidth={2.5} strokeLinejoin="round" strokeDasharray={x.aprobada ? undefined : '3 2.5'} />
                          {!enLugar && <Nombre x={c.x} y={c.y + 22}>{nombreLugar(x, L)}</Nombre>}
                        </>
                      ) : (
                        <>
                          <circle cx={c.x} cy={c.y} r={16} fill="transparent" />
                          <circle className="aro" cx={c.x} cy={c.y} r={5.5} fill={PUNTO[L.k]} stroke="var(--color-blanco)" strokeWidth={1.8} />
                          {!enLugar && <Nombre x={c.x} y={c.y + 18} tam={11}>{L.nombre}</Nombre>}
                        </>
                      )}
                    </Tocable>
                  </Isla>,
                )
                return piezas
              }),
            )}
        </AnimatePresence>

        {/* De lejos, las zonas. */}
        <AnimatePresence>
          {detalle === 1 &&
            zs.map((x) => (
              <Isla key={x.id}>
                <Tocable etiqueta={`Zona ${x.n}, ${x.corto}, ${x.region}`} ir={() => ir({ z: x.n })} en={x} elegido={estado.z === x.n}>
                  <circle cx={x.x} cy={x.y} r={26} fill="transparent" />
                  <circle className="aro fill-white" cx={x.x} cy={x.y} r={15} stroke={color(x)} strokeWidth={estado.z === x.n ? 4 : 3} strokeDasharray={x.aprobada ? undefined : '5 4'} />
                  <text x={x.x} y={x.y + 4.5} textAnchor="middle" className="pointer-events-none fill-zinc-900 font-titulo font-bold" style={{ fontSize: 13 }}>{x.n}</text>
                  <Nombre x={x.x} y={x.y + 31} tam={13}>{x.corto}</Nombre>
                </Tocable>
              </Isla>
            ))}
        </AnimatePresence>

        {/* El caracol: una isla que se acerca como lo demás; al abrirla, sus lugares salen de ella. */}
        <Tocable etiqueta={CARACOL.nombre} ir={() => ir({ caracol: true })} elegido={estado.caracol && !estado.lugar}>
          <ellipse cx={CARACOL.x} cy={CARACOL.y} rx={30} ry={20} className="aro fill-tierra-isla stroke-orilla" strokeWidth={estado.caracol ? 4 : 3} vectorEffect="non-scaling-stroke" />
          <path d={`M${CARACOL.x} ${CARACOL.y - 2} a3 3 0 1 1 6 0 a6 6 0 1 1 -12 0 a9 9 0 1 1 18 0 a12 12 0 1 1 -24 0`} fill="none" className="stroke-zinc-900" strokeOpacity={estado.caracol ? 0.25 : 1} strokeWidth={2.2} vectorEffect="non-scaling-stroke" />
        </Tocable>
        <AnimatePresence>
          {!estado.caracol && (
            <Isla key="nombre-caracol">
              <g data-en={`${CARACOL.x} ${CARACOL.y + 20}`} className="pointer-events-none">
                <Nombre x={CARACOL.x} y={CARACOL.y + 20 + 14} tam={11} halo="var(--color-mar)">El caracol</Nombre>
              </g>
            </Isla>
          )}
          {estado.caracol &&
            CARACOL.lugares.map((l, i) => {
              const c = { x: CARACOL.x + l.dx, y: CARACOL.y + l.dy }
              return (
                <motion.g
                  key={l.k}
                  initial={{ x: -l.dx, y: -l.dy, scale: 0.2, opacity: 0 }}
                  animate={{ x: 0, y: 0, scale: 1, opacity: 1, transition: { ...RESORTE.suave, delay: 0.1 + i * 0.05 } }}
                  exit={{ x: -l.dx, y: -l.dy, scale: 0.2, opacity: 0, transition: { duration: 0.2 } }}
                >
                  <Tocable etiqueta={`${l.nombre}, en el caracol`} ir={() => ir({ caracol: true, lugar: l.k })} en={c} elegido={estado.lugar === l.k} tenue={enLugar && estado.lugar !== l.k}>
                    <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
                    <circle cx={c.x} cy={c.y} r={estado.lugar === l.k ? 6 : 4.5} className="aro fill-white stroke-zinc-900" strokeWidth={1.5} />
                    {(!enLugar || estado.lugar === l.k) && <Nombre x={c.x} y={c.y + 15} tam={10} halo="var(--color-tierra-isla)">{l.nombre}</Nombre>}
                  </Tocable>
                </motion.g>
              )
            })}
        </AnimatePresence>
      </svg>
      </MotionConfig>

      {/* Orillas: un leve desenfoque y un velo para que el texto blanco se lea. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 backdrop-blur-[3px] [mask-image:radial-gradient(ellipse_at_center,transparent_52%,black_100%)]" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_bottom,var(--color-velo)_0%,transparent_24%,transparent_52%,var(--color-velo)_100%)]" />

      {/* Arriba, el nombre y el almanaque. */}
      <header ref={arriba} className={`pointer-events-none fixed inset-x-0 top-[calc(max(0.75rem,env(safe-area-inset-top))+var(--alto-arriba,0px))] flex items-start gap-3 px-4 text-blanco sm:px-6 ${SOMBRA}`}>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {migas.length > 0 && (
            <nav aria-label="Dónde estás en el mapa" className="pointer-events-auto -ml-2 flex flex-wrap items-center font-dato text-xs" onClick={(e) => e.stopPropagation()}>
              {migas.map(([nombre, destino]) => (
                <button key={nombre} type="button" onClick={() => ir(destino)} className="flex min-h-8 items-center gap-0.5 rounded-full px-2 font-medium text-blanco/90">
                  <Flecha width={12} height={12} className="rotate-180" />
                  {nombre}
                </button>
              ))}
            </nav>
          )}
          <h2 className="max-w-xl font-titulo text-2xl leading-tight font-bold tracking-tight">{titulo}</h2>
          <p className="max-w-md text-sm leading-snug text-blanco/85">{sub}</p>
        </div>
        <Pulsable
          href={z ? hashZona(z.id) : '#/juego/almanaque'}
          onClick={(e) => e.stopPropagation()}
          aria-label={z ? `Abrir el almanaque en la zona ${z.n}, ${z.corto}` : 'Abrir el almanaque'}
          title="Almanaque"
          className="pointer-events-auto flex min-h-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl border border-blanco/85 px-2.5 text-blanco no-underline"
        >
          <Especies width={24} height={24} />
          <span className="text-[0.7rem] leading-none font-bold">Almanaque</span>
        </Pulsable>
      </header>

      {/* Abajo, todo el ancho para el contenido (siempre abierto mientras haya algo elegido). */}
      <div className={`pointer-events-none fixed inset-x-0 ${SOBRE_BARRA} flex px-4 sm:px-6`}>
        <AnimatePresence mode="wait">
          {abierto && (
            <motion.section
              ref={abajo}
              key={JSON.stringify({ ...estado, atajo: estado.atajo?.id })}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12, transition: { duration: 0.12 } }}
              transition={RESORTE.suave}
              aria-live="polite"
              aria-label={`Contenido: ${titulo}`}
              onClick={(e) => e.stopPropagation()}
              className={`pointer-events-auto flex max-h-[min(25rem,42dvh)] w-full max-w-xl flex-col gap-2 overflow-y-auto pt-6 pr-1 text-base leading-snug text-blanco ${SOMBRA} [scrollbar-width:thin] [mask-image:linear-gradient(to_bottom,transparent,black_1.75rem)]`}
            >
              <Contenido estado={estado} zs={zs} atajos={atajos} ir={ir} />
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
