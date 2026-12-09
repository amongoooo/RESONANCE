# Plan del sintonizador v0
editado: 2026-12-08
etiquetas: diseño, mecánicas, unity, sonido

El plan para la primera versión del sintonizador: una sola perilla (la frecuencia), una onda que suena y se ve igual, y una onda objetivo que hay que igualar. Es propuesta de Claude del 8 dic.; todo lo que no está probado espera mi OK y se ajusta al probarlo en Unity.

## La idea que lo amarra todo

- Hay **un solo valor**: la posición de la perilla, de 0 (tope grave) a 1 (tope agudo). De ahí salen el sonido y el dibujo. Si alguna vez no coinciden, el error está en uno de los dos, nunca en la idea.
- El sonido ya existe: `GeneradorTono` (probado el 4 dic.). La perilla solo le dice qué frecuencia tocar.

## Cómo suena

- **Rango: tres octavas, de 110 a 880 Hz**, guardado en datos (`RangoSintonizador`, un ScriptableObject). Una octava es cuando la frecuencia se duplica: 110, 220, 440, 880. En bocinas de laptop lo de 110 se oye débil; si estorba, se sube el tope grave sin tocar código.
- **La perilla avanza por octavas parejas, no en línea recta.** Cada tercio de la perilla duplica la frecuencia. Así, girar lo mismo siempre se *oye* como el mismo salto. En línea recta, la octava más grave quedaría apretada en la primera séptima parte de la perilla y la más aguda ocuparía más de la mitad: abajo todo cambiaría de golpe y arriba casi nada.
- **Velocidad pareja:** manteniendo el botón, la perilla va de un tope al otro en 3 s. Si sube ese tiempo, gira más lento y es más fácil atinarle; si baja, es más ágil pero menos precisa. Se afina el vie 11 dic. con los controles.
- **Sin clics al girar rápido:** ya lo resuelve `GeneradorTono`, que desliza la frecuencia hacia el valor nuevo en 0.01 s.
- **Cuándo suena:** mientras giras y 0.6 s después, o mientras mantienes la tecla de escuchar (T). Un tono que suena siempre cansa en segundos.
- **La onda objetivo, ¿se oye?** Propuesta: no siempre. Con un botón se oye la objetivo (más suave) junto con la tuya. Si dos tonos casi iguales suenan juntos, el sonido «tiembla»: mientras más cerca estás, más lento tiembla, y al igualarla el temblor desaparece. Es una pista de oído muy clara y cuesta poco (un segundo `GeneradorTono`). Se prueba el jue 10 dic. y se decide oyéndolo.

## Cómo se dibuja

- **Píxel por píxel en una textura pequeña, en lugar de LineRenderer.** Una línea de 1 px con LineRenderer a 480×270 se rompe en huecos o sale borrosa; pintando una textura de unos 128×32 px (8×2 tiles), columna por columna, cada punto cae justo en un píxel y la onda siempre se ve limpia. Cambiar el color de una parte de la onda también es más fácil así.
- **Si sube el tono, las crestas se juntan:** en el tope grave cabe 1 cresta en la ventana y en el tope agudo 8. Cada octava duplica las crestas, igual que duplica la frecuencia. El dibujo es una «cámara lenta» de la onda real (440 Hz no se podrían ver).
- **La onda avanza despacio** hacia un lado, más rápido mientras más agudo, para que se sienta viva.
- **Lo grave abajo y lo agudo arriba:** una marca a un lado de la ventana sube con el tono. Opcional: va si sobra tiempo.
- **La amplitud es fija** en la v0; la perilla de amplitud viene después.
- **Dónde está:** en v0, fija en la pantalla, abajo al centro. Cuando haya arte, se decide si vive en el mundo (por ejemplo, sobre la criatura).

## La onda objetivo y qué tan cerca estoy

- **La objetivo se dibuja en gris**, detrás de la mía, en la misma ventana.
- **La cercanía se mide en pasos musicales, no en Hz.** Una distancia de 10 Hz es enorme abajo (110 contra 120) y casi nada arriba (870 contra 880); en pasos de la escala (semitonos, 12 por octava) se siente igual en todo el rango.
- **Margen: 1 semitono a cada lado**, en datos. Si el margen sube, es más fácil pero enseña menos; si baja, pide precisión de afinador.
- **El color llega antes de igualarla:** a 3 semitonos mi onda empieza a tomar color y dentro del margen tiene todo el color. Si me acerco, más color; si me alejo, vuelve al gris.
- **Hay que sostenerla medio segundo** dentro del margen para que cuente, así no se iguala por accidente al pasar girando.

## Cómo se conecta con la zona 1

La zona 1 enseña ritmo, pero el sintonizador v0 trabaja con grave y agudo. Ya hay un puente en la zona 1: la lección 1.7 (lo grave viaja por el suelo) y el que siente el suelo, que sigue lo grave. Propuesta: el primer puzzle del sintonizador usa eso (por ejemplo, un tono grave mueve algo del suelo y uno agudo no) y no agrega lecciones nuevas. Se decide el dom 13 dic. con el plan del primer puzzle.

## Lo que se probó

- 8 dic.: la perilla de frecuencia (`PerillaFrecuencia` y `RangoSintonizador`). Falta probarla en Unity.
