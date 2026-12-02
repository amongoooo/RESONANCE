using UnityEngine;
using UnityEngine.InputSystem;

/// <summary>
/// Caminar del personaje rectángulo, con aceleración y frenado.
/// Solo toca la velocidad horizontal; el salto (SaltoVariable) toca la vertical.
///
/// Se ajusta con tiempos, no con fuerzas:
/// - si sube el tiempo para arrancar, tarda más en llegar a su velocidad (se siente pesado);
/// - si sube el tiempo para frenar, se resbala más al soltar (se siente en hielo).
/// Con 0 en ambos, arranca y frena en seco.
/// </summary>
[RequireComponent(typeof(Rigidbody2D))]
public class MovimientoHorizontal : MonoBehaviour
{
    [Header("Entrada")]
    [Tooltip("Acción Player/Move de InputSystem_Actions (A/D, flechas o palanca del control).")]
    [SerializeField] private InputActionReference accionMover;

    [Header("Velocidad")]
    [Tooltip("Velocidad máxima, en tiles por segundo.")]
    [SerializeField, Min(0.1f)] private float velocidadMaxima = 7f;
    [Tooltip("Segundos para pasar de quieto a la velocidad máxima.")]
    [SerializeField, Min(0f)] private float tiempoParaArrancar = 0.08f;
    [Tooltip("Segundos para pasar de la velocidad máxima a quieto al soltar.")]
    [SerializeField, Min(0f)] private float tiempoParaFrenar = 0.05f;
    [Tooltip("Segundos para darse la vuelta (de máxima a un lado a máxima al otro).")]
    [SerializeField, Min(0f)] private float tiempoParaVoltear = 0.06f;

    [Header("En el aire")]
    [Tooltip("Qué tanto control hay en el aire: 1 = igual que en el suelo, 0.5 = cambia la mitad de rápido.")]
    [SerializeField, Range(0f, 1f)] private float controlEnAire = 0.8f;

    private Rigidbody2D cuerpo;
    private SaltoVariable salto; // opcional: solo para saber si está en el suelo
    private float direccion;     // -1 izquierda, 0 nada, 1 derecha

    private void Awake()
    {
        cuerpo = GetComponent<Rigidbody2D>();
        cuerpo.freezeRotation = true;
        salto = GetComponent<SaltoVariable>();
    }

    private void OnEnable()
    {
        if (accionMover != null) accionMover.action.Enable();
    }

    private void OnDisable()
    {
        if (accionMover != null) accionMover.action.Disable();
    }

    private void Update()
    {
        if (accionMover == null) return;
        float x = accionMover.action.ReadValue<Vector2>().x;
        // La palanca da valores intermedios; aquí se camina a todo o nada.
        direccion = Mathf.Abs(x) < 0.3f ? 0f : Mathf.Sign(x);
    }

    private void FixedUpdate()
    {
        Vector2 v = cuerpo.linearVelocity;
        float objetivo = direccion * velocidadMaxima;

        // Qué tiempo usar: arrancar, frenar o voltearse.
        float tiempo;
        if (direccion == 0f) tiempo = tiempoParaFrenar;
        else if (v.x != 0f && Mathf.Sign(v.x) != direccion) tiempo = tiempoParaVoltear;
        else tiempo = tiempoParaArrancar;

        // Cuánto puede cambiar la velocidad en este paso de física.
        float cambio = tiempo <= 0f
            ? float.PositiveInfinity
            : velocidadMaxima / tiempo * Time.fixedDeltaTime;

        bool enSuelo = salto == null || salto.EnSuelo;
        if (!enSuelo) cambio *= controlEnAire;

        v.x = Mathf.MoveTowards(v.x, objetivo, cambio);
        cuerpo.linearVelocity = v;
    }
}
