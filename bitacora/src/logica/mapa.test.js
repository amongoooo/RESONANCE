import { describe, expect, it } from 'vitest'
import { ZONAS } from './almanaque.js'
import { atajosDe, CAJA_MUNDO, cajaDe, CARACOL, hashZona, lugaresDe, lugarPos, zonaPedida, zonasDelMapa } from './mapa.js'

describe('mapa del plan', () => {
  const zs = zonasDelMapa()

  it('lee las zonas de ZONAS, sin el caracol ni «Todas»', () => {
    expect(zs.map((z) => z.id)).toEqual(ZONAS.filter((z) => /^\d/.test(z.id)).map((z) => z.id))
    expect(zs.map((z) => z.n)).toEqual([1, 2, 3, 4])
  })

  it('pone lo grave abajo y lo agudo arriba: Ritmo abajo, Armonía arriba, Melodía a la derecha, Mezcla a la izquierda', () => {
    const [ritmo, melodia, armonia, mezcla] = zs
    expect(ritmo.y).toBeGreaterThan(CARACOL.y)
    expect(armonia.y).toBeLessThan(CARACOL.y)
    expect(melodia.x).toBeGreaterThan(CARACOL.x)
    expect(mezcla.x).toBeLessThan(CARACOL.x)
  })

  it('una zona nueva sin datos aparece sola en el círculo', () => {
    const mas = zonasDelMapa([...ZONAS, { id: '5 · Eco', nombre: 'Zona 5 · Eco', nota: '' }])
    const eco = mas.at(-1)
    expect(eco).toMatchObject({ n: 5, corto: 'Eco' })
    expect(Math.round(Math.hypot(eco.x - CARACOL.x, eco.y - CARACOL.y))).toBe(200)
    expect(lugaresDe(eco).every((l) => l.pendiente)).toBe(true)
  })

  it('une cada zona con su vecina, y la última con la primera', () => {
    expect(atajosDe(zs).map((a) => a.id)).toEqual(['1-2', '2-3', '3-4', '4-1'])
    expect(atajosDe(zs).every((a) => a.texto)).toBe(true)
  })

  it('la zona 1 tiene sus 11 salas: guarida S1-S5, camino S6-S8, rama gris S9-S10 y alto riesgo S11', () => {
    const salas = lugaresDe(zs[0]).flatMap((l) => l.salas.map((s) => s.id))
    expect(salas).toEqual(['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11'])
  })

  it('el camino de cada zona queda del lado del caracol', () => {
    for (const z of zs) {
      const c = lugarPos(z, 'camino')
      expect(Math.hypot(c.x - CARACOL.x, c.y - CARACOL.y)).toBeLessThan(Math.hypot(z.x - CARACOL.x, z.y - CARACOL.y))
    }
  })

  it('cada capa se acerca más', () => {
    expect(cajaDe({}, zs)).toEqual(CAJA_MUNDO)
    const zona = cajaDe({ z: 1 }, zs)
    const lugar = cajaDe({ z: 1, lugar: 'guarida' }, zs)
    expect(zona[2]).toBeLessThan(CAJA_MUNDO[2])
    expect(lugar[2]).toBeLessThan(zona[2])
  })

  it('abre el almanaque en una zona y la lee de vuelta', () => {
    expect(zonaPedida(hashZona('1 · Ritmo'))).toBe('1 · Ritmo')
    expect(zonaPedida('#/juego/almanaque')).toBe(null)
  })
})

describe('recorrer el mapa', () => {
  it('el detalle crece al acercarse', async () => {
    const { detalleDe } = await import('./mapa.js')
    expect(detalleDe([0, 0, 1000, 2000], 400)).toBe(1)
    expect(detalleDe([0, 0, 200, 400], 400)).toBe(2)
    expect(detalleDe([0, 0, 100, 200], 400)).toBe(3)
  })

  it('el zoom deja quieto el punto que se toca', async () => {
    const { zoomEn } = await import('./mapa.js')
    const c = zoomEn([0, 0, 100, 50], 0.5, 0.25, 0.5)
    expect(c[0] + 0.25 * c[2]).toBeCloseTo(25)
    expect(c[1] + 0.5 * c[3]).toBeCloseTo(25)
    expect(c[2]).toBe(50)
  })

  it('no se sale del mundo ni se acerca de más', async () => {
    const { limitar } = await import('./mapa.js')
    const lejos = limitar([5000, 5000, 100, 200])
    expect(lejos[0] + lejos[2] / 2).toBe(1000)
    expect(Math.min(limitar([0, 0, 4, 8])[2], limitar([0, 0, 4, 8])[3])).toBeCloseTo(40)
  })

  it('encuadra en el hueco libre y con la forma de la pantalla', async () => {
    const { encuadrar } = await import('./mapa.js')
    const c = encuadrar([100, 100, 100, 100], { ancho: 400, alto: 800, arriba: 100, abajo: 300 })
    expect(c[3] / c[2]).toBeCloseTo(2)
    const k = c[2] / 400
    expect(c[1] + (100 + 200) * k).toBeCloseTo(150)
  })

  it('al abrir un atajo, su nombre (la mitad del atajo) queda al centro', async () => {
    const { atajosDe, mitadAtajo } = await import('./mapa.js')
    for (const a of atajosDe(zs())) {
      const m = mitadAtajo(a.a, a.b)
      const c = cajaDe({ z: a.a.n, atajo: a }, zs())
      expect(c[0] + c[2] / 2).toBeCloseTo(m.x)
      expect(c[1] + c[3] / 2).toBeCloseTo(m.y)
      // la mitad no depende de hacia dónde se dibuje
      expect(mitadAtajo(a.b, a.a).x).toBeCloseTo(m.x, 0)
    }
  })

  it('el caracol también se acerca', () => {
    expect(cajaDe({ caracol: true }, zs())[2]).toBeLessThan(CAJA_MUNDO[2])
  })
})
const zs = () => zonasDelMapa()
