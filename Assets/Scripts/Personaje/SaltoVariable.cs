using UnityEngine;
using UnityEngine.InputSystem;

/// <summary>
/// Salto variable del personaje rectángulo.
/// Si mantienes el botón, sube hasta la altura máxima; si lo sueltas antes,
/// el salto se corta y queda más bajo (nunca menos que la altura mínima).
///
/// Solo toca la velocidad vertical, así que convive con el script que
/// camina y corre (ese solo debe tocar la horizontal).
///
/// Incluye coyote time (saltar un instante después de salir del borde) y
/// buffer (el salto pulsado un poco antes de tocar el suelo cuenta).
///
/// Las alturas van en tiles (1 tile = 16 px = 1 unidad). El script calcula
/// solo con qué fuerza salir: si subes la altura, sale más rápido; si subes
/// la gravedad, también tiene que salir más rápido para llegar igual de alto.
/// </summary>
[RequireComponent(typeof(Rigidbody2D))]
public class SaltoVariable : MonoBehaviour
{
    [Header("Entrada")]
    [Tooltip("Acción Player/Jump de InputSystem_Actions (Espacio o botón A/X del control).")]
    [SerializeField] private InputActionReference accionSalto;

    [Header("Alturas (en tiles)")]
    [Tooltip("Altura si mantienes el botón todo el salto.")]
    [SerializeField, Min(0.1f)] private float alturaMaxima = 3f;
    [Tooltip("Altura si solo tocas el botón.")]
    [SerializeField, Min(0.1f)] private float alturaMinima = 1f;

    [Header("Gravedad")]
    [Tooltip("Gravedad al subir. Más alta = el salto dura menos y se siente más pesado.")]
    [SerializeField, Min(0.1f)] private float gravedadSubida = 3f;
    [Tooltip("Gravedad al caer. Más alta que la de subida = cae rápido y no se siente flotando.")]
    [SerializeField, Min(0.1f)] private float gravedadCaida = 5f;
    [Tooltip("Velocidad máxima de caída, en tiles por segundo.")]
    [SerializeField, Min(1f)] private float caidaMaxima = 18f;

    [Header("Ayudas (en segundos)")]
    [Tooltip("Coyote time: cuánto después de salir de un borde todavía puedes saltar.")]
    [SerializeField, Min(0f)] private float tiempoCoyote = 0.1f;
    [Tooltip("Buffer: cuánto antes de tocar el suelo cuenta el salto que pulsaste.")]
    [SerializeField, Min(0f)] private float tiempoBuffer = 0.1f;

    [Header("Suelo")]
    [Tooltip("Capas que cuentan como suelo (la del Tilemap del terreno).")]
    [SerializeField] private LayerMask capasSuelo = ~0;

    private Rigidbody2D cuerpo;
    private ContactFilter2D filtroSuelo;
    private float relojBuffer;    // > 0: hay un salto pulsado esperando suelo
    private float relojCoyote;    // > 0: todavía cuenta como si estuviera en el suelo
    private bool soltoBoton;      // se soltó mientras subía
    private bool subiendoConSalto;

    public bool EnSuelo { get; private set; }

    private void Awake()
    {
        cuerpo = GetComponent<Rigidbody2D>();
        cuerpo.freezeRotation = true;
        cuerpo.gravityScale = gravedadSubida;

        // Cuenta como suelo solo lo que toca por debajo (normal hacia arriba),
        // así las paredes y los techos no dejan saltar.
        filtroSuelo = new ContactFilter2D();
        filtroSuelo.SetLayerMask(capasSuelo);
        filtroSuelo.SetNormalAngle(45f, 135f);
    }

    private void OnEnable()
    {
        if (accionSalto != null) accionSalto.action.Enable();
    }

    private void OnDisable()
    {
        if (accionSalto != null) accionSalto.action.Disable();
    }

    private void Update()
    {
        if (accionSalto == null) return;
        // La entrada se lee aquí; la física se aplica en FixedUpdate.
        if (accionSalto.action.WasPressedThisFrame()) relojBuffer = tiempoBuffer + Time.fixedDeltaTime;
        if (accionSalto.action.WasReleasedThisFrame()) soltoBoton = true;
    }

    private void FixedUpdate()
    {
        Vector2 v = cuerpo.linearVelocity;
        // Mientras sube con el salto no cuenta como suelo (justo al despegar
        // todavía lo toca, y eso daría un segundo salto).
        EnSuelo = !subiendoConSalto && v.y <= 0.01f && cuerpo.IsTouching(filtroSuelo);

        relojCoyote = EnSuelo ? tiempoCoyote : relojCoyote - Time.fixedDeltaTime;
        relojBuffer -= Time.fixedDeltaTime;

        if (relojBuffer > 0f && (EnSuelo || relojCoyote > 0f))
        {
            v.y = VelocidadParaAltura(alturaMaxima, gravedadSubida);
            subiendoConSalto = true;
            relojBuffer = 0f;
            relojCoyote = 0f;
            // Si ya soltó el botón mientras esperaba (buffer), el salto sale corto.
            soltoBoton = accionSalto != null && !accionSalto.action.IsPressed();
        }

        // Corte del salto: si sueltas mientras sube, la velocidad baja a la que
        // alcanza para subir "una altura mínima" más desde donde estás.
        // Soltar enseguida = altura mínima; mantener más = más alto, hasta la máxima.
        if (subiendoConSalto && soltoBoton && v.y > 0f)
        {
            float vMinima = VelocidadParaAltura(Mathf.Min(alturaMinima, alturaMaxima), gravedadSubida);
            v.y = Mathf.Min(v.y, vMinima);
            subiendoConSalto = false;
        }
        if (v.y <= 0f) subiendoConSalto = false;
        if (!subiendoConSalto) soltoBoton = false;

        // Más gravedad al caer y un tope de velocidad.
        cuerpo.gravityScale = v.y > 0f ? gravedadSubida : gravedadCaida;
        v.y = Mathf.Max(v.y, -caidaMaxima);

        cuerpo.linearVelocity = v;
    }

    /// <summary>Velocidad de salida para llegar a cierta altura con cierta gravedad.</summary>
    private static float VelocidadParaAltura(float altura, float escalaGravedad)
    {
        float g = Mathf.Abs(Physics2D.gravity.y) * escalaGravedad;
        return Mathf.Sqrt(2f * g * altura);
    }
}
