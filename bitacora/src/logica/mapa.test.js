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
