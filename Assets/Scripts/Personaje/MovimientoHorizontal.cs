using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.Serialization;

/// <summary>
/// Caminar del personaje rectángulo, con aceleración y frenado.
/// Solo toca la velocidad horizontal; el salto (SaltoVariable) toca la vertical.
///
/// Se ajusta con tiempos, no con fuerzas:
/// - si sube el tiempo para arrancar, tarda más en llegar a su velocidad (se siente pesado);
/// - si sube el tiempo para frenar, se resbala más al soltar (se siente en hielo).
/// Con 0 en ambos, arranca y frena en seco.
/// En el aire hay inercia: al soltar la dirección sigue de largo y casi no frena.
///
/// Correr (botón Player/Sprint, mantenido): tiene su propia velocidad y sus propios tiempos.
/// - Corriendo hay más inercia: arranca, frena y se voltea más despacio que al caminar.
/// - Pasar de caminar a correr (y al revés) va rápido, con poca inercia.
/// - La marcha se decide en el suelo y se conserva en el aire: soltar el botón en pleno salto
///   no frena el impulso; al tocar el suelo vuelve a mandar el botón.
/// </summary>
[RequireComponent(typeof(Rigidbody2D))]
public class MovimientoHorizontal : MonoBehaviour
{
    [Header("Entrada")]
    [Tooltip("Acción Player/Move de InputSystem_Actions (A/D, flechas o palanca del control).")]
    [SerializeField] private InputActionReference accionMover;

    [Tooltip("Acción Player/Sprint de InputSystem_Actions (Shift o presionar la palanca). Opcional: sin ella no se corre.")]
    [SerializeField] private InputActionReference accionCorrer;

    [Header("Caminar")]
    [Tooltip("Velocidad al caminar, en tiles por segundo.")]
    [FormerlySerializedAs("velocidadMaxima")]
    [SerializeField, Min(0.1f)] private float velocidadCaminar = 7f;
    [Tooltip("Segundos para pasar de quieto a la velocidad máxima.")]
    [SerializeField, Min(0f)] private float tiempoParaArrancar = 0.08f;
    [Tooltip("Segundos para pasar de la velocidad máxima a quieto al soltar.")]
    [SerializeField, Min(0f)] private float tiempoParaFrenar = 0.05f;
    [Tooltip("Segundos para darse la vuelta (de máxima a un lado a máxima al otro).")]
    [SerializeField, Min(0f)] private float tiempoParaVoltear = 0.06f;

    [Header("Correr")]
    [Tooltip("Velocidad al correr, en tiles por segundo. Más alta = el salto llega más lejos (y las salas necesitan huecos más anchos).")]
    [SerializeField, Min(0.1f)] private float velocidadCorrer = 15f;
    [Tooltip("Segundos para arrancar corriendo. Más alto que al caminar = se siente más pesado, con más inercia.")]
    [SerializeField, Min(0f)] private float tiempoParaArrancarCorriendo = 0.15f;
    [Tooltip("Segundos para frenar al soltar la dirección yendo rápido. Más alto = patina más.")]
    [SerializeField, Min(0f)] private float tiempoParaFrenarCorriendo = 0.12f;
    [Tooltip("Segundos para darse la vuelta corriendo.")]
    [SerializeField, Min(0f)] private float tiempoParaVoltearCorriendo = 0.12f;
    [Tooltip("Segundos para pasar entre caminar y correr sin soltar la dirección. Más bajo = el cambio es casi inmediato; más alto = se nota una rampa.")]
    [SerializeField, Min(0f)] private float tiempoCambioDeMarcha = 0.1f;

    [Header("En el aire")]
    [Tooltip("Qué tanto control hay en el aire al arrancar o voltearse: 1 = igual que en el suelo, 0.5 = cambia la mitad de rápido.")]
    [SerializeField, Range(0f, 1f)] private float controlEnAire = 0.8f;
    [Tooltip("Inercia: segundos que tardaría en frenarse del todo en el aire si sueltas la dirección. " +
             "Más alto = conserva más su impulso (un salto completo dura unos 0.8 s); más bajo = se detiene antes.")]
    [SerializeField, Min(0.1f)] private float tiempoParaFrenarEnAire = 2f;

    private Rigidbody2D cuerpo;
    private SaltoVariable salto; // opcional: solo para saber si está en el suelo
    private float direccion;     // -1 izquierda, 0 nada, 1 derecha
    private bool correrPulsado;  // el botón está mantenido ahora
    private bool corriendo;      // marcha vigente: solo cambia en el suelo

    private void Awake()
    {
        cuerpo = GetComponent<Rigidbody2D>();
        cuerpo.freezeRotation = true;
        salto = GetComponent<SaltoVariable>();
    }

    private void OnEnable()
    {
        if (accionMover != null) accionMover.action.Enable();
        if (accionCorrer != null) accionCorrer.action.Enable();
    }

    private void OnDisable()
    {
        if (accionMover != null) accionMover.action.Disable();
        if (accionCorrer != null) accionCorrer.action.Disable();
    }

    private void Update()
    {
        if (accionMover == null) return;
        float x = accionMover.action.ReadValue<Vector2>().x;
        // La palanca da valores intermedios; aquí se camina a todo o nada.
        direccion = Mathf.Abs(x) < 0.3f ? 0f : Mathf.Sign(x);
        correrPulsado = accionCorrer != null && accionCorrer.action.IsPressed();
    }

    private void FixedUpdate()
    {
        Vector2 v = cuerpo.linearVelocity;
        bool enSuelo = salto == null || salto.EnSuelo;

        // La marcha se decide en el suelo; en el aire se conserva.
        if (enSuelo) corriendo = correrPulsado;

        float vMarcha = corriendo ? velocidadCorrer : velocidadCaminar;
        float objetivo = direccion * vMarcha;
        float vAbs = Mathf.Abs(v.x);
        bool mismoLado = v.x != 0f && Mathf.Sign(v.x) == direccion;

        // Qué tiempo usar y sobre qué rango de velocidad: arrancar, frenar, voltearse
        // o cambiar de marcha. En el aire, soltar la dirección no frena casi nada
        // (inercia); el control en el aire solo afecta a arrancar, voltearse y cambiar de marcha.
        float tiempo;
        float rango = vMarcha;
        if (direccion == 0f)
        {
            // Si va más rápido que caminando, frena con el tiempo de correr.
            bool veniaCorriendo = vAbs > velocidadCaminar + 0.01f;
            rango = veniaCorriendo ? velocidadCorrer : velocidadCaminar;
            if (!enSuelo) tiempo = tiempoParaFrenarEnAire;
            else tiempo = veniaCorriendo ? tiempoParaFrenarCorriendo : tiempoParaFrenar;
        }
        else if (v.x != 0f && !mismoLado)
        {
            tiempo = corriendo ? tiempoParaVoltearCorriendo : tiempoParaVoltear;
        }
        else if (mismoLado && vAbs >= velocidadCaminar - 0.01f)
        {
            // Ya va a paso de caminar o más y la meta es otra marcha: cambio rápido,
            // solo sobre la diferencia entre las dos velocidades.
            tiempo = tiempoCambioDeMarcha;
            rango = Mathf.Max(0.1f, velocidadCorrer - velocidadCaminar);
        }
        else
        {
            tiempo = corriendo ? tiempoParaArrancarCorriendo : tiempoParaArrancar;
        }

        // Cuánto puede cambiar la velocidad en este paso de física.
        float cambio = tiempo <= 0f
            ? float.PositiveInfinity
            : rango / tiempo * Time.fixedDeltaTime;

        if (!enSuelo && direccion != 0f) cambio *= controlEnAire;

        v.x = Mathf.MoveTowards(v.x, objetivo, cambio);
        cuerpo.linearVelocity = v;
    }
}
