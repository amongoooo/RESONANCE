import { AnimatePresence, motion } from 'motion/react'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { atajosDe, CAJA_MUNDO, cajaDe, CARACOL, CONTINENTES, curvaAtajo, entreCajas, hashZona, lugaresDe, lugarPos, salaPos, ANCHO_ZONA, zonasDelMapa } from '../logica/mapa.js'
import { Especies } from '../ui/Iconos.jsx'
import Pulsable from '../ui/Pulsable.jsx'
import { RESORTE } from '../ui/movimiento.js'
import { useReducido } from '../ui/useOpciones.js'
import { VIDRIO } from '../ui/vidrio.js'

const color = (z) => `var(--color-${z.color})`
const tinta = (z) => (z.color.startsWith('zinc') ? 'var(--color-zinc-600)' : `var(--color-${z.color}-tinta)`)
// Abajo hay que dejar sitio a la barra de páginas.
const SOBRE_BARRA = 'bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.25rem)]'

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

const Nombre = ({ x, y, tam, borde, children, ...p }) => (
  <text x={x} y={y} textAnchor="middle" className="pointer-events-none fill-zinc-900 font-titulo font-bold" style={{ fontSize: tam, stroke: 'var(--color-tierra)', strokeWidth: borde, paintOrder: 'stroke', strokeLinejoin: 'round' }} {...p}>
    {children}
  </text>
)

/** Lo que dice la ficha de abajo según lo que tocaste. */
function Ficha({ estado, zs, cerrar }) {
  const z = zs.find((x) => x.n === estado.z)
  let kind, titulo, cuerpo, pc
  if (estado.caracol) {
    kind = 'Lugar central'
    titulo = CARACOL.nombre
    cuerpo = (
      <>
        <p>{CARACOL.texto}</p>
        <ul className="flex list-disc flex-col gap-1 pl-5">{CARACOL.lista.map((x) => <li key={x}>{x}</li>)}</ul>
      </>
    )
  } else if (estado.atajo) {
    const a = estado.atajo
    kind = 'Atajo · del mundo'
    titulo = `Entre ${a.a.corto} y ${a.b.corto}`
    cuerpo = (
      <>
        <p>Une dos zonas vecinas sin pasar por el caracol. Aquí se combinan lecciones de las dos zonas (paso 4 del ciclo).</p>
        {a.texto && <ul className="flex list-disc flex-col gap-1 pl-5"><li>{a.texto}</li></ul>}
        <p className="text-sm text-zinc-500"><Pendiente>por pensar</Pendiente> Quizá no haya atajos sino tirolesas o algo parecido que las tribus no puedan usar; por eso migran juntas al caracol.</p>
      </>
    )
  } else if (z && estado.lugar) {
    const L = lugaresDe(z).find((l) => l.k === estado.lugar)
    pc = color(z)
    kind = `Zona ${z.n} · ${z.corto}`
    titulo = `${L.nombre}: ${L.que.toLowerCase()}`
    const practica = L.k === 'camino' && z.lecciones.length > 0
    cuerpo = (
      <>
        {L.texto && <p>{L.texto}</p>}
        {L.salas.length > 0 ? (
          <ol className="flex flex-col gap-1">
            {L.salas.map((s) => (
              <li key={s.id}>
                <span className="font-dato text-sm" style={{ color: tinta(z) }}>{s.id}</span> <b>{s.nombre}</b> · {s.que}
              </li>
            ))}
          </ol>
        ) : (
          <p><Pendiente>por decidir</Pendiente> Cuántas salas lleva se decide al retomar la zona.</p>
        )}
        {practica && (
          <>
            <h4 className="font-dato text-xs font-medium tracking-wider text-zinc-500 uppercase">Lo que se practica</h4>
            <ul className="flex flex-col gap-1">
              {z.lecciones.map((l) => (
                <li key={l.id}>
                  <span className="font-dato text-sm" style={{ color: tinta(z) }}>{l.id}</span> {l.practica}
                </li>
              ))}
            </ul>
          </>
        )}
      </>
    )
  } else if (z) {
    pc = color(z)
    kind = `Zona ${z.n} · ${z.region}`
    titulo = z.corto
    cuerpo = (
      <>
        {z.intro && <p>{z.intro}</p>}
        {z.lecciones.length > 0 && (
          <ul className="flex flex-col gap-1">
            {z.lecciones.map((l) => (
              <li key={l.id}>
                <span className="font-dato text-sm" style={{ color: tinta(z) }}>{l.id}</span> {l.titulo}
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-zinc-500">{z.aprobada ? 'Toca un lugar para ver sus salas.' : 'Idea a futuro: se retoma después de cerrar la zona 1 y puede cambiar.'}</p>
      </>
    )
  } else return null
  return (
    <motion.section
      key={kind + titulo}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16, transition: { duration: 0.12 } }}
      transition={RESORTE.suave}
      aria-live="polite"
      onClick={(e) => e.stopPropagation()}
      className={`pointer-events-auto relative flex max-h-[min(18rem,34dvh)] w-full max-w-md flex-col gap-2 overflow-y-auto rounded-3xl border-t-4 px-4 pt-3 pb-4 text-base leading-snug text-zinc-700 ${VIDRIO}`}
      style={{ borderTopColor: pc ?? 'var(--color-zinc-400)' }}
    >
      <span className="pr-10 font-dato text-xs font-medium tracking-wider uppercase" style={{ color: z ? tinta(z) : 'var(--color-zinc-500)' }}>{kind}</span>
      <h3 className="pr-10 font-titulo text-xl leading-tight font-bold tracking-tight text-zinc-900">{titulo}</h3>
      {cuerpo}
      <Pulsable onClick={cerrar} aria-label="Cerrar" className="absolute top-2.5 right-2.5 flex size-9 items-center justify-center rounded-full bg-zinc-100 text-lg font-bold text-zinc-700">
        ×
      </Pulsable>
    </motion.section>
  )
}

const Pendiente = ({ children }) => <span className="rounded border border-dashed border-zinc-400 px-1 font-dato text-xs text-zinc-500">{children}</span>

/**
 * El mapa del plan a pantalla completa: el mundo con el caracol y las zonas; al tocar una zona se acerca y
 * muestra sus lugares; al tocar un lugar, sus salas. El almanaque queda en un botón flotante.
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
    const de = caja.current
    // En el teléfono (pantalla alta) la ficha tapa la parte de abajo: lo que miras sube a la parte libre.
    const c = cajaDe(estado, zs)
    const alta = svg.current && svg.current.clientHeight > svg.current.clientWidth
    const a = conFicha && alta && Object.keys(estado).length ? [c[0], c[1] - c[3] * 0.05, c[2], c[3] * 1.8] : c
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
  }, [estado, zs, reducir, conFicha])

  const ir = (nuevo) => {
    setEstado(nuevo)
    setConFicha(Object.keys(nuevo).length > 0)
  }
  // Tocar el mar sube una capa.
  const subir = () => ir(estado.lugar ? { z: estado.z } : {})

  const migas = [['Mundo', {}]]
  if (z) migas.push([`Zona ${z.n} · ${z.corto}`, { z: z.n }])
  if (z && estado.lugar) migas.push([lugaresDe(z).find((l) => l.k === estado.lugar)?.nombre, estado])
  const enfoque = estado.z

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

        {atajos.map((a) => {
          const d = curvaAtajo(a.a, a.b)
          return (
            <Tocable key={a.id} etiqueta={`Atajo entre ${a.a.corto} y ${a.b.corto}`} ir={() => ir({ atajo: a })} tenue={enfoque && enfoque !== a.a.n && enfoque !== a.b.n}>
              <path d={d} fill="none" stroke="transparent" strokeWidth={26} vectorEffect="non-scaling-stroke" />
              <path d={d} fill="none" className="stroke-zinc-900" strokeOpacity={estado.atajo === a ? 0.9 : 0.5} strokeWidth={estado.atajo === a ? 5 : 3} strokeDasharray="9 8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </Tocable>
          )
        })}

        {zs.map((x) => {
          const d = `M${CARACOL.x} ${CARACOL.y} L${x.x} ${x.y}`
          return (
            <Tocable key={x.id} etiqueta={`Camino del caracol a ${x.corto}`} ir={() => ir({ z: x.n, lugar: 'camino' })} tenue={enfoque && enfoque !== x.n}>
              <path d={d} fill="none" stroke="transparent" strokeWidth={26} vectorEffect="non-scaling-stroke" />
              <path d={d} fill="none" stroke={color(x)} strokeWidth={7} strokeDasharray={x.aprobada ? undefined : '3 11'} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </Tocable>
          )
        })}

        {z &&
          lugaresDe(z).map((L) => {
            const c = lugarPos(z, L.k)
            const aqui = estado.lugar === L.k
            const punteado = L.pendiente || !z.aprobada
            return (
              <g key={L.k}>
                {L.k === 'camino' && <path d={`M${z.x} ${z.y} L${c.x} ${c.y}`} stroke={color(z)} strokeWidth={4} strokeDasharray={z.aprobada ? undefined : '2 6'} vectorEffect="non-scaling-stroke" />}
                {aqui ? (
                  <g aria-label={`Salas de ${L.nombre}`}>
                    {L.salas.map((s, i) => {
                      if (!i) return null
                      const p = salaPos(c, L.salas.length, i)
                      const q = salaPos(c, L.salas.length, i - 1)
                      return <line key={`l${s.id}`} x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke={color(z)} strokeWidth={1.2} />
                    })}
                    {L.salas.map((s, i) => {
                      const p = salaPos(c, L.salas.length, i)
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
                ) : (
                  <Tocable etiqueta={`${L.nombre} de ${z.corto}`} ir={() => ir({ z: z.n, lugar: L.k })} tenue={!!estado.lugar} escala={{ x: c.x, y: c.y, base: ANCHO_ZONA }}>
                    <circle cx={c.x} cy={c.y} r={16} fill="transparent" />
                    <rect className="aro fill-white" x={c.x - 11} y={c.y - 8} width={22} height={16} rx={4} stroke={color(z)} strokeWidth={2} strokeDasharray={punteado ? '4 3' : undefined} />
                    <text x={c.x} y={c.y + 3.5} textAnchor="middle" className="pointer-events-none fill-zinc-700 font-dato" style={{ fontSize: 9 }}>{L.salas.length || '?'}</text>
                    <Nombre x={c.x} y={c.y + 19} tam={7.5} borde={2}>{L.nombre}</Nombre>
                  </Tocable>
                )}
              </g>
            )
          })}

        {zs.map((x) => (
          <Tocable key={x.id} etiqueta={`Zona ${x.n}, ${x.corto}, ${x.region}`} ir={() => ir({ z: x.n })} tenue={enfoque && enfoque !== x.n} escala={{ x: x.x, y: x.y, base: CAJA_MUNDO[2] }}>
            <circle cx={x.x} cy={x.y} r={44} fill="transparent" />
            <circle className="aro fill-white" cx={x.x} cy={x.y} r={26} stroke={color(x)} strokeWidth={4} strokeDasharray={x.aprobada ? undefined : '6 5'} />
            <text x={x.x} y={x.y + 7} textAnchor="middle" className="pointer-events-none fill-zinc-900 font-titulo font-bold" style={{ fontSize: 20 }}>{x.n}</text>
            <Nombre x={x.x} y={x.y + 50} tam={22} borde={5}>{x.corto}</Nombre>
          </Tocable>
        ))}

        <Tocable etiqueta={CARACOL.nombre} ir={() => ir({ caracol: true })} tenue={!!enfoque} escala={{ x: CARACOL.x, y: CARACOL.y, base: CAJA_MUNDO[2] }}>
          <ellipse cx={CARACOL.x} cy={CARACOL.y} rx={30} ry={20} className="aro fill-tierra-isla stroke-orilla" strokeWidth={3} />
          <path d={`M${CARACOL.x} ${CARACOL.y - 2} a3 3 0 1 1 6 0 a6 6 0 1 1 -12 0 a9 9 0 1 1 18 0 a12 12 0 1 1 -24 0`} fill="none" className="stroke-zinc-900" strokeWidth={2.2} />
        </Tocable>
      </svg>

      {/* Dónde estás, arriba. */}
      <div className="pointer-events-none fixed inset-x-0 top-[calc(max(0.75rem,env(safe-area-inset-top))+var(--alto-arriba,0px))] flex flex-wrap items-center gap-2 px-3 sm:px-5" onClick={(e) => e.stopPropagation()}>
        <nav aria-label="Dónde estás en el mapa" className={`pointer-events-auto flex min-h-11 flex-wrap items-center gap-0.5 rounded-full px-2 font-dato text-sm text-zinc-500 ${VIDRIO}`}>
          {migas.map(([nombre, destino], i) => (
            <span key={i} className="flex items-center gap-0.5">
              {i > 0 && <span aria-hidden="true">›</span>}
              {i === migas.length - 1 ? (
                <span aria-current="location" className="px-1.5 font-medium text-zinc-900">{nombre}</span>
              ) : (
                <button type="button" onClick={() => ir(destino)} className="min-h-9 rounded-full px-1.5 font-medium text-sky-500">
                  {nombre}
                </button>
              )}
            </span>
          ))}
        </nav>
        <span className={`hidden rounded-full px-3 py-1.5 font-dato text-xs text-zinc-500 sm:inline ${VIDRIO}`}>agudo ↑ · grave ↓</span>
      </div>

      {/* La ficha y el almanaque, abajo. */}
      <div className={`pointer-events-none fixed inset-x-0 ${SOBRE_BARRA} flex items-end gap-2 px-3 sm:px-5`}>
        <div className="flex min-w-0 flex-1">
          <AnimatePresence mode="wait">{conFicha && <Ficha key="ficha" estado={estado} zs={zs} cerrar={() => setConFicha(false)} />}</AnimatePresence>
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
