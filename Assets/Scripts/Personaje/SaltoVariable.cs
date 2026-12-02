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

    [Header("Suelo")]
    [Tooltip("Capas que cuentan como suelo (la del Tilemap del terreno).")]
    [SerializeField] private LayerMask capasSuelo = ~0;

    private Rigidbody2D cuerpo;
    private ContactFilter2D filtroSuelo;
    private bool pidioSalto;      // se pulsó en este cuadro (Update) y se usa en FixedUpdate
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
        if (accionSalto.action.WasPressedThisFrame()) pidioSalto = true;
        if (accionSalto.action.WasReleasedThisFrame()) soltoBoton = true;
    }

    private void FixedUpdate()
    {
        EnSuelo = cuerpo.IsTouching(filtroSuelo);
        Vector2 v = cuerpo.linearVelocity;

        if (pidioSalto && EnSuelo)
        {
            v.y = VelocidadParaAltura(alturaMaxima, gravedadSubida);
            subiendoConSalto = true;
            soltoBoton = false;
        }
        pidioSalto = false; // mañana: el buffer de salto guarda esto unos cuadros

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
        soltoBoton = false;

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
