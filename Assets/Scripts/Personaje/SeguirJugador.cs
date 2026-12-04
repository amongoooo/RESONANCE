using UnityEngine;

/// <summary>
/// Cámara que sigue al personaje. Va en la Main Camera, junto a la Pixel Perfect Camera.
///
/// Se mueve en LateUpdate, después de que el personaje ya se movió y se interpoló
/// ese cuadro: así los dos van juntos y no hay temblor. La alineación a píxeles
/// la hace la Pixel Perfect Camera (modo Upscale Render Texture); este script no redondea nada.
///
/// Se ajusta con relaciones simples:
/// - si sube el suavizado, la cámara llega más tarde y el personaje se adelanta en pantalla; con 0 va pegada;
/// - si sube la zona muerta, el personaje puede moverse más sin que la cámara reaccione
///   (con una vertical de 2 tiles, un salto normal ni la mueve);
/// - al estar en el suelo y caer, la cámara baja con el suavizado vertical, así no da tirones.
///
/// Todo va en tiles (1 tile = 16 px = 1 unidad).
/// </summary>
[DefaultExecutionOrder(100)]
public class SeguirJugador : MonoBehaviour
{
    [Header("A quién sigue")]
    [Tooltip("Si se deja vacío, busca solo al personaje que tenga el script SaltoVariable.")]
    [SerializeField] private Transform objetivo;
    [Tooltip("Dónde queda el personaje respecto al centro de la pantalla, en tiles. " +
             "Y positivo = el personaje queda más abajo y se ve más cielo.")]
    [SerializeField] private Vector2 desfase = Vector2.zero;

    [Header("Zona muerta (tiles)")]
    [Tooltip("Cuánto se puede alejar el personaje del centro, a los lados, sin que la cámara se mueva.")]
    [SerializeField, Min(0f)] private float zonaMuertaX = 0f;
    [Tooltip("Lo mismo hacia arriba y abajo. Con 2 un salto de 3 tiles casi no mueve la cámara.")]
    [SerializeField, Min(0f)] private float zonaMuertaY = 2f;

    [Header("Suavizado (segundos)")]
    [Tooltip("Cuánto tarda la cámara en alcanzarlo en horizontal. 0 = pegada.")]
    [SerializeField, Min(0f)] private float suavizadoX = 0.1f;
    [Tooltip("Cuánto tarda en vertical. Más alto que el horizontal evita sacudidas en cada salto.")]
    [SerializeField, Min(0f)] private float suavizadoY = 0.25f;

    [Header("Límites de la sala (opcional)")]
    [Tooltip("Si está activo, el centro de la cámara no sale de estos límites (en unidades del mundo).")]
    [SerializeField] private bool usarLimites = false;
    [SerializeField] private Vector2 limiteMinimo = new Vector2(-20f, -10f);
    [SerializeField] private Vector2 limiteMaximo = new Vector2(20f, 10f);

    private void Start()
    {
        if (objetivo == null)
        {
            var salto = FindFirstObjectByType<SaltoVariable>();
            if (salto != null) objetivo = salto.transform;
        }
        if (objetivo == null)
        {
            Debug.LogWarning("SeguirJugador: no hay a quién seguir. Arrastra al personaje al campo Objetivo.", this);
            enabled = false;
            return;
        }
        // Al empezar, directo sobre el personaje (sin viaje desde donde estaba puesta la cámara).
        transform.position = Poner(PosicionMeta(transform.position));
    }

    private void LateUpdate()
    {
        Vector3 actual = transform.position;
        Vector3 meta = PosicionMeta(actual);

        // Suavizado independiente de los cuadros por segundo: con 0 se pega, con más se retrasa.
        float dt = Time.deltaTime;
        float kx = suavizadoX <= 0f ? 1f : 1f - Mathf.Exp(-dt / suavizadoX);
        float ky = suavizadoY <= 0f ? 1f : 1f - Mathf.Exp(-dt / suavizadoY);

        Vector3 nueva = new Vector3(
            Mathf.Lerp(actual.x, meta.x, kx),
            Mathf.Lerp(actual.y, meta.y, ky),
            actual.z);

        transform.position = Poner(nueva);
    }

    // Hacia dónde tendría que ir la cámara: se mueve solo lo que el personaje se sale de la zona muerta.
    private Vector3 PosicionMeta(Vector3 camaraActual)
    {
        Vector3 p = objetivo.position;
        Vector2 centro = new Vector2(camaraActual.x, camaraActual.y);
        Vector2 deseado = new Vector2(p.x + desfase.x, p.y + desfase.y);

        float x = Mathf.Clamp(centro.x, deseado.x - zonaMuertaX, deseado.x + zonaMuertaX);
        float y = Mathf.Clamp(centro.y, deseado.y - zonaMuertaY, deseado.y + zonaMuertaY);
        return new Vector3(x, y, camaraActual.z);
    }

    private Vector3 Poner(Vector3 pos)
    {
        if (usarLimites)
        {
            pos.x = Mathf.Clamp(pos.x, limiteMinimo.x, limiteMaximo.x);
            pos.y = Mathf.Clamp(pos.y, limiteMinimo.y, limiteMaximo.y);
        }
        return pos;
    }
}
