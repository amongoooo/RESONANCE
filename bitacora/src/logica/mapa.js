// El mapa del plan (la pestaña de inicio): el caracol al centro y las zonas en su región real, por capas.
// Mundo › zona (sus lugares) › lugar (sus salas o lo que se practica). Los textos salen del temario
// (https://claude.ai/artifact/DbyJKAVF2UscUEqjR9UMiH). Las zonas salen de ZONAS: una zona nueva ahí
// aparece sola en el mapa; si todavía no tiene datos aquí, se acomoda en el círculo alrededor del caracol.
import { ZONAS } from './almanaque.js'

/** El mundo mide 1000 × 600. Lo que cabe en pantalla al abrir el mapa: [x, y, ancho, alto]. */
export const CAJA_MUNDO = [150, 40, 780, 520]
/** Ancho de la vista de una zona y de un lugar (de él salen el tamaño de los marcadores al hacer zoom). */
export const ANCHO_ZONA = 190

export const CARACOL = {
  x: 470,
  y: 228,
  nombre: 'El caracol',
  texto: 'No es de ninguna zona: de aquí sale cada camino. Aquí crece el árbol de los ritmos, que es donde se nombra lo aprendido (paso 2 del ciclo).',
  // Sus lugares, en la isla (dx y dy desde el centro). Se ven al acercarse.
  lugares: [
    { k: 'arbol', nombre: 'Árbol de los ritmos', dx: -14, dy: -7, texto: 'Nombra cada lección con un ejemplo real (paso 2 del ciclo). De aquí salen los géneros como recetas de piezas.' },
    { k: 'mercado', nombre: 'Mercado', dx: 14, dy: -6, texto: 'Un puesto para tradear con cada tribu; en luna llena, el mercado se llena.' },
    { k: 'cancion', nombre: 'La Gran Canción', dx: 12, dy: 9, texto: 'La práctica de 4.2: ritmo, melodía y armonía juntos, en luna llena.' },
    { k: 'hueco', nombre: 'Hueco para dormir', dx: -12, dy: 8, texto: 'Para dormir y cambiar la hora del día.' },
  ],
}

/** Los continentes a grandes rasgos: América, Europa, África y Asia. */
export const CONTINENTES = [
  'M150 110 C230 80 330 100 325 180 C318 235 275 250 285 292 C335 325 365 385 335 452 C305 522 262 570 242 560 C220 520 232 462 205 402 C175 352 140 300 160 250 C118 200 100 145 150 110 Z',
  'M468 82 C520 52 620 55 690 78 C708 122 682 168 640 186 C590 198 540 186 500 192 C470 172 448 122 468 82 Z',
  'M452 300 C472 268 560 262 642 278 C692 298 702 360 672 410 C652 462 622 532 582 560 C552 572 540 522 532 472 C520 432 470 422 452 382 C436 352 436 322 452 300 Z',
  'M690 70 C800 38 932 58 962 140 C982 222 942 300 882 330 C842 360 802 420 772 400 C752 360 762 320 722 300 C692 262 690 200 700 150 C690 120 678 90 690 70 Z',
]

const lec = (id, titulo, practica) => ({ id, titulo, practica })
const sala = (id, nombre, que) => ({ id, nombre, que })

/** Lo que el mapa sabe de cada zona, por el id de ZONAS. */
const EN_EL_MAPA = {
  '1 · Ritmo': {
    n: 1,
    corto: 'Ritmo',
    del: 'del Ritmo',
    region: 'África occidental',
    x: 520,
    y: 350,
    color: 'naranja',
    aprobada: true,
    intro: 'El tiempo del sonido. Abajo, en la tierra y las raíces: lo grave.',
    lecciones: [
      lec('1.1', 'El pulso', 'El enjambre te deja pasar si igualas su ritmo. Ramas que se mecen al pulso.'),
      lec('1.2', 'El tempo', 'Ajustar el tempo para cruzar una sala; al atardecer los insectos se hacen lentos.'),
      lec('1.3', 'El «1» del compás', 'Plataformas de bombo que solo suben en el 1; el Pisotón a tiempo rompe más.'),
      lec('1.4', 'Contestar: el 2 y el 4', 'Ranas que se turnan: pasar en su silencio. Troncos que suenan huecos.'),
      lec('1.5', 'Partir el pulso', 'Escalera de hojas que se mueven en los pedazos. De noche, los hi-hats te esconden.'),
      lec('1.6', 'Capas', 'Usar a la fauna del camino como capas para despistar o para abrir paso.'),
      lec('1.7', 'Lo grave viaja por el suelo', 'El que siente el suelo: caminar despacio, o usar al bombo de cebo. La sonaja de semillas.'),
      lec('1.8', 'El sonido necesita por dónde viajar', 'Cruzar la sala sin sonido sabiendo que nadie te oye, pero que tú tampoco oyes a nadie.'),
      lec('1.9', 'Resonancia', 'Eco hueco para encontrar salas escondidas. El pájaro carpintero.'),
    ],
    lugares: [
      {
        k: 'guarida',
        nombre: 'Guarida',
        que: 'Sentir · casi segura',
        texto: 'En la guarida se siente cada lección en orden, con la tribu, donde fallar no cuesta.',
        salas: [
          sala('S1', 'Entrada', '1.1 pulso: brillar y la sala se pinta'),
          sala('S2', 'Bombo', '1.3 el «1» · regalo: Pisotón (1.7)'),
          sala('S3', 'Caja', '1.4 contestar en el 2 y el 4 · regalo: Eco hueco'),
          sala('S4', 'Hi-hat', '1.5 partir el pulso · favor: 1.2 tempo'),
          sala('S5', 'Arboleda', '1.6 capas · la cosecha: 1.9 resonancia'),
        ],
      },
      {
        k: 'camino',
        nombre: 'Camino al caracol',
        que: 'Practicar',
        texto: 'Aquí se practica lo que la guarida enseña: primero sin depredadores y luego con uno a la vez. Si sobra la semana 12, sale de aquí la madriguera de alto riesgo.',
        salas: [
          sala('S6', 'Ranas', '1.4 pasar en su silencio · flores de néctar'),
          sala('S7', 'Enjambre', '1.1 igualar su ritmo · escabullirse'),
          sala('S8', 'El que siente el suelo', '1.7 caminar despacio, bombo de cebo'),
        ],
      },
      {
        k: 'rama',
        nombre: 'Rama gris',
        que: 'Opcional · la abre el Eco hueco',
        texto: 'Si la semana 9 se aprieta, la rama baja a 1 sala.',
        salas: [sala('S9', 'Sin sonido', '1.8 · pulso'), sala('S10', 'Hueco', '1.9 eco hueco · pulso')],
      },
      {
        k: 'riesgo',
        nombre: 'Alto riesgo',
        que: 'Solo si sobra la semana 12',
        pendiente: true,
        texto: 'La tribu avisa antes. Recompensa: un ritmo difícil para el árbol.',
        salas: [sala('S11', 'Madriguera', 'del que siente el suelo: 1.7 y 1.1 combinadas')],
      },
    ],
  },
  '2 · Melodía': {
    n: 2,
    corto: 'Melodía',
    del: 'de la Melodía',
    region: 'Asia (por ahora)',
    x: 820,
    y: 235,
    color: 'azul',
    intro: 'La altura del sonido. A la derecha: el camino empieza a subir.',
    lecciones: [
      lec('2.1', 'Grave y agudo', 'Abrir flores de néctar con su nota; lo grave abajo y lo agudo arriba en cada sala.'),
      lec('2.2', 'La cuerda', 'Cuerdas-puente que hay que afinar para cruzar.'),
      lec('2.3', 'Afinar: casi bien no es bien', 'El imitador canta casi igual que la tribu: se descubre porque tiembla.'),
      lec('2.4', 'Una melodía', 'Plataformas que suben con la nota; reconocer la frase de la tribu en el camino.'),
    ],
  },
  '3 · Armonía': {
    n: 3,
    corto: 'Armonía',
    del: 'de la Armonía',
    region: 'Europa (por ahora)',
    x: 585,
    y: 125,
    color: 'rosa',
    intro: 'Sonidos a la vez. Arriba, en las copas y entre aves: lo agudo.',
    lecciones: [
      lec('3.1', 'Notas a la vez', 'Abrir paso con un acorde que suena tranquilo.'),
      lec('3.2', 'Volumen', 'El medidor del escándalo: si subes demasiado, llega el que llega con el escándalo.'),
      lec('3.3', 'Dejar espacio', 'Esconderte dentro de un coro; no saturar para no atraer al escándalo.'),
    ],
  },
  '4 · La mezcla': {
    n: 4,
    corto: 'Mezcla',
    del: 'de la Mezcla',
    region: 'Latinoamérica y México',
    x: 270,
    y: 300,
    color: 'turquesa',
    intro: 'Mezclar lo aprendido. A la izquierda, vecina del Ritmo: de África occidental a Latinoamérica.',
    lecciones: [lec('4.1', 'Así nace un género', 'Recetas de género en el árbol.'), lec('4.2', 'Todo junto', 'La Gran Canción en el caracol, en luna llena.')],
  },
}

/** Lo que se combina en cada atajo, por los números de las dos zonas. */
const COMBINA = {
  '1-2': '1.7 grave por el suelo y 2.1 grave y agudo: grave quiere decir vibración lenta.',
  '2-3': '2.4 una melodía y 3.1 notas a la vez.',
  '3-4': '3.3 dejar espacio y 4.2 todo junto.',
  '4-1': '1.6 capas y 4.1 así nace un género: los ritmos de África occidental llegaron a Latinoamérica.',
}

/** Una zona del mapa es la que tiene número (no el caracol ni «Todas»). */
const esZona = (z) => /^\d/.test(z.id)

/** Las zonas del mapa en el orden de ZONAS, con su lugar en el mundo. */
export const zonasDelMapa = (zonas = ZONAS) => {
  const lista = zonas.filter(esZona)
  return lista.map((z, i) => {
    const info = EN_EL_MAPA[z.id]
    if (info) return { ...info, id: z.id, nombre: z.nombre }
    // Sin datos todavía: en el círculo alrededor del caracol, la primera abajo y luego contra el reloj.
    const a = ((90 - (360 * i) / lista.length) * Math.PI) / 180
    const n = Number.parseInt(z.id, 10) || i + 1
    return { id: z.id, nombre: z.nombre, n, corto: z.nombre.replace(/^Zona \d+ · /, ''), region: z.nota || 'por decidir', x: Math.round(CARACOL.x + 200 * Math.cos(a)), y: Math.round(CARACOL.y + 200 * Math.sin(a)), color: 'zinc-500', intro: '', lecciones: [] }
  })
}

/** Los lugares de una zona; si todavía no se deciden, la guarida y el camino quedan por decidir. */
export const lugaresDe = (z) =>
  z.lugares ?? [
    { k: 'guarida', nombre: 'Guarida', que: 'Sentir', pendiente: true, salas: [] },
    { k: 'camino', nombre: 'Camino al caracol', que: 'Practicar', pendiente: true, salas: [] },
  ]

/** Cada zona con su vecina (la última con la primera), y lo que se combina entre las dos. */
export const atajosDe = (zs) =>
  zs.length < 3 ? [] : zs.map((a, i) => {
    const b = zs[(i + 1) % zs.length]
    return { id: `${a.n}-${b.n}`, a, b, texto: COMBINA[`${a.n}-${b.n}`] ?? '' }
  })

/** El atajo es una curva que se aleja del caracol: salta por fuera, por el mar. */
const controlAtajo = (a, b, centro) => {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  const dx = mx - centro.x
  const dy = my - centro.y
  const l = Math.hypot(dx, dy) || 1
  return { x: Math.round(mx + (dx / l) * 110), y: Math.round(my + (dy / l) * 110) }
}

export const curvaAtajo = (a, b, centro = CARACOL) => {
  const q = controlAtajo(a, b, centro)
  return `M${a.x} ${a.y} Q${q.x} ${q.y} ${b.x} ${b.y}`
}

/** El punto a la mitad del atajo, medido por su largo: ahí va su nombre. */
export const mitadAtajo = (a, b, centro = CARACOL) => {
  const q = controlAtajo(a, b, centro)
  const en = (t) => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * q.x + t ** 2 * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * q.y + t ** 2 * b.y })
  const pts = Array.from({ length: 201 }, (_, i) => en(i / 200))
  const tramos = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y))
  let falta = tramos.reduce((x, y) => x + y, 0) / 2
  for (let i = 0; i < tramos.length; i++) {
    if (falta <= tramos[i]) {
      const k = falta / tramos[i]
      return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y: pts[i].y + (pts[i + 1].y - pts[i].y) * k }
    }
    falta -= tramos[i]
  }
  return pts[100]
}

/** Dónde va cada lugar dentro de su zona: la guarida en el centro, el camino hacia el caracol y las ramas a los lados. */
export const lugarPos = (z, k, centro = CARACOL) => {
  const l = Math.hypot(centro.x - z.x, centro.y - z.y) || 1
  const ux = (centro.x - z.x) / l
  const uy = (centro.y - z.y) / l
  const [px, py] = [-uy, ux]
  const o = { guarida: [0, 0], camino: [ux * 40, uy * 40], rama: [px * 48 - ux * 6, py * 48 - uy * 6], riesgo: [-px * 48 - ux * 6, -py * 48 - uy * 6] }[k] ?? [0, 0]
  return { x: Math.round(z.x + o[0]), y: Math.round(z.y + o[1]) }
}

/** El nombre completo de un lugar: «Guarida del Ritmo», «Rama gris del Ritmo»… */
export const nombreLugar = (z, L) => (L.k === 'camino' ? L.nombre : `${L.nombre} ${z.del ?? `de ${z.corto}`}`)

/** Las salas de un lugar en zigzag, de izquierda a derecha. */
export const salaPos = (c, n, i) => ({ x: c.x - ((n - 1) * 15) / 2 + i * 15, y: c.y + (i % 2 ? 5 : -5) })

/** Lo que se ve en pantalla según dónde estás: el mundo, una zona o un lugar. */
export const cajaDe = (estado, zs) => {
  if (estado.caracol) return estado.lugar ? [CARACOL.x - 35, CARACOL.y - 25, 70, 50] : [CARACOL.x - 45, CARACOL.y - 32, 90, 64]
  // Un atajo se encuadra con su mitad (donde va su nombre) al centro.
  if (estado.atajo) {
    const { a, b } = estado.atajo
    const m = mitadAtajo(a, b)
    const w = Math.max(Math.abs(a.x - m.x), Math.abs(b.x - m.x)) + 20
    const h = Math.max(Math.abs(a.y - m.y), Math.abs(b.y - m.y)) + 20
    return [m.x - w, m.y - h, 2 * w, 2 * h]
  }
  const z = zs.find((x) => x.n === estado.z)
  if (!z) return CAJA_MUNDO
  if (!estado.lugar) return [z.x - ANCHO_ZONA / 2, z.y - 80, ANCHO_ZONA, 160]
  const c = lugarPos(z, estado.lugar)
  const n = lugaresDe(z).find((l) => l.k === estado.lugar)?.salas.length || 2
  const w = Math.max(60, n * 15 + 26)
  return [c.x - w / 2, c.y - w * 0.42, w, w * 0.84]
}

/**
 * Qué tanto detalle se ve según qué tan cerca estás (unidades del mundo por píxel de pantalla):
 * 1 el mundo con sus zonas, 2 las guaridas, los lugares y el caracol por dentro, 3 las salas.
 */
export const detalleDe = (caja, ancho) => {
  const k = caja[2] / ancho
  return k < 0.36 ? 3 : k < 0.75 ? 2 : 1
}

/**
 * La caja que se ve en pantalla para mostrar `caja` en el hueco libre entre el título (arriba) y el contenido (abajo).
 * pantalla: { ancho, alto, arriba, abajo } en píxeles. Siempre tiene la forma de la pantalla.
 */
export const encuadrar = (caja, { ancho, alto, arriba, abajo }) => {
  const libre = Math.max(alto - arriba - abajo, alto * 0.3)
  const k = Math.max((caja[2] * 1.12) / ancho, (caja[3] * 1.12) / libre)
  return [caja[0] + caja[2] / 2 - (ancho * k) / 2, caja[1] + caja[3] / 2 - (arriba + libre / 2) * k, ancho * k, alto * k]
}

/** Acercar o alejar (f < 1 acerca) dejando quieto el punto de la pantalla en (fx, fy), de 0 a 1. */
export const zoomEn = (caja, f, fx, fy) => {
  const [x, y, w, h] = caja
  const px = x + fx * w
  const py = y + fy * h
  return [px - fx * w * f, py - fy * h * f, w * f, h * f]
}

/** Que no se salga del mundo ni se acerque o aleje de más (la forma de la caja no cambia). */
export const limitar = (caja) => {
  let [x, y, w, h] = caja
  const m = Math.min(w, h)
  const grande = Math.max(w, h) / 2400
  const f = m < 40 ? 40 / m : grande > 1 ? 1 / grande : 1
  if (f !== 1) [x, y, w, h] = zoomEn([x, y, w, h], f, 0.5, 0.5)
  const cx = Math.min(Math.max(x + w / 2, 0), 1000)
  const cy = Math.min(Math.max(y + h / 2, 0), 600)
  return [cx - w / 2, cy - h / 2, w, h]
}

/** Paso intermedio entre dos cajas (k de 0 a 1, con entrada y salida suaves). */
export const entreCajas = (de, a, k) => {
  const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
  return de.map((v, i) => v + (a[i] - v) * e)
}

/** Dirección del almanaque abierto en «Por zonas» en una zona, y cómo leerla de vuelta. */
export const hashZona = (id) => `#/juego/almanaque?z=${encodeURIComponent(id)}`
export const zonaPedida = (hash = '') => new URLSearchParams(hash.split('?')[1] ?? '').get('z')
