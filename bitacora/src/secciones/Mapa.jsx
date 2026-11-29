import { AnimatePresence, motion } from 'motion/react'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ANCHO_ZONA, atajosDe, CAJA_MUNDO, cajaDe, CARACOL, CONTINENTES, curvaAtajo, entreCajas, hashZona, lugaresDe, lugarPos, nombreLugar, salaPos, zonasDelMapa } from '../logica/mapa.js'
import { Especies, Flecha } from '../ui/Iconos.jsx'
import Pulsable from '../ui/Pulsable.jsx'
import { RESORTE } from '../ui/movimiento.js'
import { useReducido } from '../ui/useOpciones.js'
import { VIDRIO } from '../ui/vidrio.js'

const color = (z) => `var(--color-${z.color})`
const tinta = (z) => (z.color.startsWith('zinc') ? 'var(--color-zinc-600)' : `var(--color-${z.color}-tinta)`)
// Abajo hay que dejar sitio a la barra de páginas.
const SOBRE_BARRA = 'bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.25rem)]'
// Color del punto de cada lugar que no es la guarida ni el camino.
const PUNTO = { rama: 'var(--color-zinc-400)', riesgo: 'var(--color-riesgo)' }

/** Algo del mapa que se toca (zona, camino, atajo, lugar o el caracol). */
function Tocable({ etiqueta, ir, tenue, escala, children }) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={etiqueta}
      data-escala={escala ? `${escala.x} ${escala.y} ${escala.base}` : undefined}
      className={`cursor-pointer outline-none transition-opacity duration-300 motion-reduce:transition-none [&:focus-visible_.aro]:stroke-zinc-900 ${tenue ? 'opacity-30' : ''}`}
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

const Nombre = ({ x, y, tam, borde, children }) => (
  <text x={x} y={y} textAnchor="middle" className="pointer-events-none fill-zinc-900 font-titulo font-bold" style={{ fontSize: tam, stroke: 'var(--color-tierra)', strokeWidth: borde, paintOrder: 'stroke', strokeLinejoin: 'round' }}>
    {children}
  </text>
)

const Pendiente = ({ children }) => <span className="rounded border border-dashed border-zinc-400 px-1 font-dato text-xs text-zinc-500">{children}</span>
const Etiqueta = ({ children }) => <h4 className="mt-1 font-dato text-xs font-medium tracking-wider text-zinc-500 uppercase">{children}</h4>

/** Lista numerada con su clave de color (salas o lecciones). */
const Lista = ({ z, filas }) => (
  <ul className="flex flex-col gap-1">
    {filas.map(([id, texto]) => (
      <li key={id}>
        <span className="font-dato text-sm" style={{ color: tinta(z) }}>{id}</span> {texto}
      </li>
    ))}
  </ul>
)

/** Las salas de un lugar en cadena, en zigzag. */
function Salas({ z, L }) {
  const c = lugarPos(z, L.k)
  const n = L.salas.length
  return (
    <g aria-label={`Salas de ${nombreLugar(z, L)}`}>
      {L.salas.map((s, i) => {
        if (!i) return null
        const p = salaPos(c, n, i)
        const q = salaPos(c, n, i - 1)
        return <line key={`l${s.id}`} x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke={color(z)} strokeWidth={1.2} />
      })}
      {L.salas.map((s, i) => {
        const p = salaPos(c, n, i)
        return (
          <g key={s.id}>
            <title>{`${s.id} ${s.nombre}: ${s.que}`}</title>
            <rect x={p.x - 5.5} y={p.y - 4} width={11} height={8} rx={1.5} className="fill-white" stroke={color(z)} strokeWidth={1} strokeDasharray={L.pendiente ? '2 1.5' : undefined} />
            <text x={p.x} y={p.y + 1.4} textAnchor="middle" className="pointer-events-none fill-zinc-900 font-dato" style={{ fontSize: 3.6 }}>{s.id}</text>
            <Nombre x={p.x} y={p.y + (i % 2 ? 9 : -6)} tam={2.6} borde={0.8}>{s.nombre}</Nombre>
          </g>
        )
      })}
    </g>
  )
}

/** Arriba: dónde estás (para volver) y el nombre de lo que tocaste. */
function Arriba({ estado, zs, ir }) {
  const z = zs.find((x) => x.n === estado.z)
  const L = z && estado.lugar ? lugaresDe(z).find((l) => l.k === estado.lugar) : null
  const migas = []
  let titulo = 'El mundo'
  let sub = 'Toca una zona, un camino o un atajo.'
  if (estado.caracol) [titulo, sub] = ['El caracol', 'Lugar central']
  if (z || estado.caracol || estado.atajo) migas.push(['Mundo', {}])
  if (z && (L || estado.atajo)) migas.push([`Zona ${z.n} · ${z.corto}`, { z: z.n }])
  if (z && !L && !estado.atajo) [titulo, sub] = [`Zona ${z.n} · ${z.corto}`, z.region]
  if (L) [titulo, sub] = [nombreLugar(z, L), L.que]
  if (estado.atajo) [titulo, sub] = [`Atajo entre ${estado.atajo.a.corto} y ${estado.atajo.b.corto}`, 'Del mundo: une dos zonas vecinas']
  const borde = z ? color(z) : estado.atajo ? 'var(--color-zinc-400)' : 'transparent'
  return (
    <header className={`pointer-events-auto flex max-w-md min-w-0 flex-col gap-0.5 rounded-3xl border-l-4 px-4 py-2.5 ${VIDRIO}`} style={{ borderLeftColor: borde }} onClick={(e) => e.stopPropagation()}>
      {migas.length > 0 && (
        <nav aria-label="Dónde estás en el mapa" className="-ml-1.5 flex flex-wrap items-center font-dato text-xs text-zinc-500">
          {migas.map(([nombre, destino]) => (
            <button key={nombre} type="button" onClick={() => ir(destino)} className="flex min-h-7 items-center gap-0.5 rounded-full px-1.5 font-medium text-sky-500">
              <Flecha width={12} height={12} className="rotate-180" />
              {nombre}
            </button>
          ))}
        </nav>
      )}
      <h2 className="font-titulo text-xl leading-tight font-bold tracking-tight text-zinc-900">{titulo}</h2>
      <p className="text-sm leading-snug text-zinc-600">{sub}</p>
    </header>
  )
}

/** Un renglón de la ficha de la zona que lleva a uno de sus lugares o atajos. */
const Renglon = ({ nombre, detalle, punto, ir }) => (
  <li>
    <button type="button" onClick={ir} className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-zinc-200 bg-white/60 px-3 py-2 text-left">
      <span className="size-3 shrink-0 rounded-full" style={{ background: punto }} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold text-zinc-900">{nombre}</span>
        <span className="text-sm leading-snug text-zinc-500">{detalle}</span>
      </span>
      <Flecha width={18} height={18} className="shrink-0 text-zinc-400" />
    </button>
  </li>
)

/** Abajo: el contenido de lo que tocaste. */
function Contenido({ estado, zs, atajos, ir }) {
  const z = zs.find((x) => x.n === estado.z)
  if (estado.caracol)
    return (
      <>
        <p>{CARACOL.texto}</p>
        <ul className="flex list-disc flex-col gap-1 pl-5">{CARACOL.lista.map((x) => <li key={x}>{x}</li>)}</ul>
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
        <p className="text-sm text-zinc-500"><Pendiente>por pensar</Pendiente> Quizá no haya atajos sino tirolesas o algo parecido que las tribus no puedan usar; por eso migran juntas al caracol.</p>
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
        {L.salas.length > 0 ? <Lista z={z} filas={L.salas.map((s) => [s.id, <><b>{s.nombre}</b> · {s.que}</>])} /> : <p><Pendiente>por decidir</Pendiente> Cuántas salas lleva se decide al retomar la zona.</p>}
        {L.k === 'guarida' && z.lecciones.length > 0 && (
          <>
            <Etiqueta>Lo que se siente aquí</Etiqueta>
            <Lista z={z} filas={z.lecciones.map((l) => [l.id, l.titulo])} />
          </>
        )}
        {L.k === 'camino' && z.lecciones.length > 0 && (
          <>
            <Etiqueta>Lo que se practica</Etiqueta>
            <Lista z={z} filas={z.lecciones.map((l) => [l.id, l.practica])} />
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
      {!z.aprobada && <p className="text-sm text-zinc-500">Idea a futuro: se retoma después de cerrar la zona 1 y puede cambiar.</p>}
      <ul className="flex flex-col gap-1.5">
        {de('guarida') && <Renglon nombre={nombreLugar(z, de('guarida'))} detalle={`${de('guarida').que} · ${salas(de('guarida'))}`} punto={color(z)} ir={() => ir({ z: z.n, lugar: 'guarida' })} />}
        {de('camino') && <Renglon nombre={de('camino').nombre} detalle={`${de('camino').que} · ${salas(de('camino'))}`} punto={color(z)} ir={() => ir({ z: z.n, lugar: 'camino' })} />}
        {vecinos.map((a) => {
          const otra = a.a.n === z.n ? a.b : a.a
          return <Renglon key={a.id} nombre={`Atajo a la zona ${otra.n} · ${otra.corto}`} detalle="Combinar con la zona vecina" punto="var(--color-zinc-400)" ir={() => ir({ z: z.n, atajo: a })} />
        })}
        {['rama', 'riesgo'].map((k) => de(k) && <Renglon key={k} nombre={de(k).nombre} detalle={`${de(k).que} · ${salas(de(k))}`} punto={PUNTO[k]} ir={() => ir({ z: z.n, lugar: k })} />)}
      </ul>
    </>
  )
}

/**
 * El mapa del plan a pantalla completa. Empieza en el mundo; al tocar una zona se acerca y la zona se vuelve
 * su guarida, con su camino, sus atajos y sus puntos (rama gris y alto riesgo); al tocar un lugar, sus salas.
 * Lo que tocas sale flotando: el nombre arriba y el contenido abajo. El almanaque queda en un botón flotante.
 */
export default function Mapa() {
  const zs = useMemo(() => zonasDelMapa(), [])
  const atajos = useMemo(() => atajosDe(zs), [zs])
  const [estado, setEstado] = useState({})
  const [conFicha, setConFicha] = useState(false)
  const reducir = useReducido()
  const svg = useRef(null)
  const caja = useRef(CAJA_MUNDO)
  const z = zs.find((x) => x.n === estado.z)

  // Los marcadores guardan su tamaño en pantalla aunque el mapa se acerque.
  const escalar = () => {
    svg.current?.querySelectorAll('[data-escala]').forEach((g) => {
      const [x, y, base] = g.dataset.escala.split(' ').map(Number)
      const s = Math.min(1, caja.current[2] / base)
      g.setAttribute('transform', `translate(${x} ${y}) scale(${s.toFixed(4)}) translate(${-x} ${-y})`)
    })
  }

  // Al cambiar de capa, el mapa viaja a su nueva caja.
  useLayoutEffect(() => {
    // En el teléfono (pantalla alta) lo de abajo tapa parte del mapa: lo que miras sube a la parte libre.
    const c = cajaDe(estado, zs)
    const alta = svg.current && svg.current.clientHeight > svg.current.clientWidth
    const a = conFicha && alta && z ? [c[0], c[1] - c[3] * 0.15, c[2], c[3] * 1.9] : c
    const de = caja.current
    const t0 = performance.now()
    const dur = reducir ? 0 : 550
    let id
    const paso = (t) => {
      const k = dur ? Math.min(1, (t - t0) / dur) : 1
      caja.current = entreCajas(de, a, k)
      svg.current?.setAttribute('viewBox', caja.current.join(' '))
      escalar()
      if (k < 1) id = requestAnimationFrame(paso)
    }
    escalar()
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [estado, zs, z, reducir, conFicha])

  const ir = (nuevo) => {
    setEstado(nuevo)
    setConFicha(Object.keys(nuevo).length > 0)
  }
  // Tocar el mar sube una capa.
  const subir = () => ir(z && (estado.lugar || estado.atajo) ? { z: z.n } : {})
  const enfoque = estado.z
  const lugares = z ? lugaresDe(z) : []

  return (
    <div className="fixed inset-0 overflow-hidden bg-mar" onClick={subir}>
      <svg ref={svg} viewBox={CAJA_MUNDO.join(' ')} preserveAspectRatio="xMidYMid meet" className="block size-full touch-manipulation select-none" role="group" aria-label="Mapa del plan: el caracol al centro y las zonas alrededor">
        <rect x={-2000} y={-2000} width={5000} height={4600} className="fill-mar" />
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${i * 80 - 40} ${40 + ((i * 37) % 560)} q 14 -6 28 0 t 28 0`} fill="none" className="stroke-mar-ola" strokeWidth={3} strokeLinecap="round" />
        ))}
        {CONTINENTES.map((d) => (
          <path key={d} d={d} className="fill-tierra stroke-orilla" strokeWidth={3} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        ))}

        {/* Atajos: por fuera, por el mar. Los de la zona elegida se resaltan. */}
        {atajos.map((a) => {
          const d = curvaAtajo(a.a, a.b)
          const suyo = !enfoque || enfoque === a.a.n || enfoque === a.b.n
          const elegido = estado.atajo?.id === a.id
          return (
            <Tocable key={a.id} etiqueta={`Atajo entre ${a.a.corto} y ${a.b.corto}`} ir={() => ir(enfoque && suyo ? { z: enfoque, atajo: a } : { atajo: a })} tenue={!suyo || (estado.atajo && !elegido)}>
              <path d={d} fill="none" stroke="transparent" strokeWidth={26} vectorEffect="non-scaling-stroke" />
              <path d={d} fill="none" className="stroke-zinc-900" strokeOpacity={elegido || enfoque ? 0.85 : 0.5} strokeWidth={elegido ? 6 : enfoque ? 4 : 3} strokeDasharray="9 8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </Tocable>
          )
        })}

        {/* Caminos del caracol a cada zona. El de la zona elegida se resalta. */}
        {zs.map((x) => {
          const d = `M${CARACOL.x} ${CARACOL.y} L${x.x} ${x.y}`
          const suyo = enfoque === x.n
          return (
            <Tocable key={x.id} etiqueta={`Camino del caracol a ${x.corto}`} ir={() => ir({ z: x.n, lugar: 'camino' })} tenue={(enfoque && !suyo) || (suyo && estado.lugar && estado.lugar !== 'camino') || estado.atajo}>
              <path d={d} fill="none" stroke="transparent" strokeWidth={26} vectorEffect="non-scaling-stroke" />
              <path d={d} fill="none" stroke={color(x)} strokeWidth={suyo ? 12 : 7} strokeDasharray={x.aprobada ? undefined : suyo ? '4 10' : '3 11'} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </Tocable>
          )
        })}

        {/* La zona elegida: su guarida en su lugar, y los puntos de la rama gris y el alto riesgo. */}
        {z &&
          lugares
            .filter((L) => L.k !== 'guarida' && L.k !== 'camino')
            .map((L) => {
              const c = lugarPos(z, L.k)
              return (
                <path key={`c${L.k}`} d={`M${z.x} ${z.y} L${c.x} ${c.y}`} stroke={PUNTO[L.k]} strokeWidth={3} strokeDasharray="5 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" className={`transition-opacity duration-300 ${estado.lugar && estado.lugar !== L.k ? 'opacity-30' : ''}`} />
              )
            })}
        {z &&
          lugares.map((L) => {
            if (estado.lugar === L.k && L.salas.length) return <Salas key={L.k} z={z} L={L} />
            if (L.k === 'camino') return null
            const c = lugarPos(z, L.k)
            const tenue = (estado.lugar && estado.lugar !== L.k) || estado.atajo
            if (L.k === 'guarida')
              return (
                <Tocable key={L.k} etiqueta={nombreLugar(z, L)} ir={() => ir({ z: z.n, lugar: L.k })} tenue={tenue} escala={{ x: c.x, y: c.y, base: ANCHO_ZONA }}>
                  <circle cx={c.x} cy={c.y} r={18} fill="transparent" />
                  <path className="aro fill-white" d={`M${c.x - 9} ${c.y - 1} L${c.x} ${c.y - 10} L${c.x + 9} ${c.y - 1} V${c.y + 8} H${c.x - 9} Z`} stroke={color(z)} strokeWidth={2.5} strokeLinejoin="round" strokeDasharray={z.aprobada ? undefined : '3 2.5'} />
                  <Nombre x={c.x} y={c.y + 19} tam={7.5} borde={2}>Guarida</Nombre>
                </Tocable>
              )
            return (
              <Tocable key={L.k} etiqueta={nombreLugar(z, L)} ir={() => ir({ z: z.n, lugar: L.k })} tenue={tenue} escala={{ x: c.x, y: c.y, base: ANCHO_ZONA }}>
                <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
                <circle className="aro" cx={c.x} cy={c.y} r={5.5} fill={PUNTO[L.k]} stroke="var(--color-white)" strokeWidth={1.8} />
                <Nombre x={c.x} y={c.y + 15} tam={6.5} borde={2}>{L.nombre}</Nombre>
              </Tocable>
            )
          })}

        {/* Las zonas (la elegida ya se ve como su guarida). */}
        {zs.map((x) =>
          enfoque === x.n ? null : (
            <Tocable key={x.id} etiqueta={`Zona ${x.n}, ${x.corto}, ${x.region}`} ir={() => ir({ z: x.n })} tenue={(enfoque && enfoque !== x.n) || (estado.atajo && estado.atajo.a.n !== x.n && estado.atajo.b.n !== x.n)} escala={{ x: x.x, y: x.y, base: CAJA_MUNDO[2] }}>
              <circle cx={x.x} cy={x.y} r={44} fill="transparent" />
              <circle className="aro fill-white" cx={x.x} cy={x.y} r={26} stroke={color(x)} strokeWidth={4} strokeDasharray={x.aprobada ? undefined : '6 5'} />
              <text x={x.x} y={x.y + 7} textAnchor="middle" className="pointer-events-none fill-zinc-900 font-titulo font-bold" style={{ fontSize: 20 }}>{x.n}</text>
              <Nombre x={x.x} y={x.y + 50} tam={22} borde={5}>{x.corto}</Nombre>
            </Tocable>
          ),
        )}

        <Tocable etiqueta={CARACOL.nombre} ir={() => ir({ caracol: true })} tenue={!!enfoque || !!estado.atajo} escala={{ x: CARACOL.x, y: CARACOL.y, base: CAJA_MUNDO[2] }}>
          <ellipse cx={CARACOL.x} cy={CARACOL.y} rx={30} ry={20} className="aro fill-tierra-isla stroke-orilla" strokeWidth={3} />
          <path d={`M${CARACOL.x} ${CARACOL.y - 2} a3 3 0 1 1 6 0 a6 6 0 1 1 -12 0 a9 9 0 1 1 18 0 a12 12 0 1 1 -24 0`} fill="none" className="stroke-zinc-900" strokeWidth={2.2} />
        </Tocable>
      </svg>

      {/* Arriba, el nombre de lo que tocaste. */}
      <div className="pointer-events-none fixed inset-x-0 top-[calc(max(0.75rem,env(safe-area-inset-top))+var(--alto-arriba,0px))] flex px-3 sm:px-5">
        <Arriba estado={estado} zs={zs} ir={ir} />
      </div>

      {/* Abajo, su contenido y el almanaque. */}
      <div className={`pointer-events-none fixed inset-x-0 ${SOBRE_BARRA} flex items-end gap-2 px-3 sm:px-5`}>
        <div className="flex min-w-0 flex-1">
          <AnimatePresence mode="wait">
            {conFicha && (
              <motion.section
                key={JSON.stringify({ ...estado, atajo: estado.atajo?.id })}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16, transition: { duration: 0.12 } }}
                transition={RESORTE.suave}
                aria-live="polite"
                aria-label="Contenido"
                onClick={(e) => e.stopPropagation()}
                className={`pointer-events-auto relative flex max-h-[min(20rem,38dvh)] w-full max-w-md flex-col gap-2 overflow-y-auto rounded-3xl border-t-4 px-4 pt-4 pb-4 [&>*:first-child]:pr-8 text-base leading-snug text-zinc-700 ${VIDRIO}`}
                style={{ borderTopColor: z ? color(z) : 'var(--color-zinc-400)' }}
              >
                <Contenido estado={estado} zs={zs} atajos={atajos} ir={ir} />
                <Pulsable onClick={() => setConFicha(false)} aria-label="Cerrar" className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-zinc-100 text-base font-bold text-zinc-700">
                  ×
                </Pulsable>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
        <Pulsable
          href={z ? hashZona(z.id) : '#/juego/almanaque'}
          onClick={(e) => e.stopPropagation()}
          aria-label={z ? `Abrir el almanaque en la zona ${z.n}, ${z.corto}` : 'Abrir el almanaque'}
          title="Almanaque"
          className="pointer-events-auto ml-auto flex min-h-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl bg-zinc-900 px-2.5 text-fondo no-underline shadow-[0_8px_24px_rgb(16_18_28/0.3)]"
        >
          <Especies width={24} height={24} />
          <span className="text-[0.7rem] leading-none font-bold">Almanaque</span>
        </Pulsable>
      </div>
    </div>
  )
}
