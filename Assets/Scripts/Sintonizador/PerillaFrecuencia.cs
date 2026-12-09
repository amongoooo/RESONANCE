using UnityEngine;
using UnityEngine.InputSystem;

/// <summary>
/// Perilla de frecuencia del sintonizador v0. Mantener J la gira hacia lo grave y K hacia
/// lo agudo (en control: botones traseros L1 y R1; E y el botón de arriba ya son de «Interact»). Si la giras hacia arriba, el tono sube.
///
/// Guarda una posición de 0 (tope grave) a 1 (tope agudo) y la convierte en Hz con el
/// RangoSintonizador, por octavas parejas. El dibujo de la onda leerá esta misma
/// `Frecuencia`, para que lo que se ve y lo que se oye salgan del mismo valor.
///
/// Suena mientras giras y un momento después, o mientras mantienes la tecla de escuchar (T).
/// Reemplaza a TonoConTecla: quita ese componente del objeto «Tono» antes de probar.
/// </summary>
public class PerillaFrecuencia : MonoBehaviour
{
    [Tooltip("Si se deja vacío, usa el GeneradorTono de este mismo objeto.")]
    [SerializeField] private GeneradorTono generador;

    [Tooltip("Rango y velocidad de la perilla. Si se deja vacío, usa 110 a 880 Hz y 3 s de recorrido.")]
    [SerializeField] private RangoSintonizador rango;

    [Tooltip("Dónde empieza la perilla: 0 = tope grave, 1 = tope agudo.")]
    [SerializeField, Range(0f, 1f)] private float posicionInicial = 0.5f;

    [Header("Controles")]
    [Tooltip("Eje: negativo = hacia lo grave, positivo = hacia lo agudo.")]
    [SerializeField] private InputAction girar = new InputAction("Girar", InputActionType.Value, expectedControlType: "Axis");
    [Tooltip("Mantener para oír el tono sin girar.")]
    [SerializeField] private InputAction escuchar = new InputAction("Escuchar", InputActionType.Button);

    [Header("Sonido")]
    [Tooltip("Segundos que sigue sonando después de soltar la perilla.")]
    [SerializeField, Min(0f)] private float sonarDespuesDeGirar = 0.6f;

    [Header("Prueba")]
    [Tooltip("Muestra la frecuencia en la esquina de la pantalla mientras juegas.")]
    [SerializeField] private bool mostrarFrecuencia = true;

    /// <summary>Posición de la perilla, de 0 (grave) a 1 (agudo).</summary>
    public float Posicion { get; private set; }

    /// <summary>Frecuencia en Hz que corresponde a la posición actual.</summary>
    public float Frecuencia => rango != null ? rango.FrecuenciaEn(Posicion) : 110f * Mathf.Pow(8f, Posicion);

    private float segundosRecorrido => rango != null ? rango.segundosRecorrido : 3f;
    private float tiempoUltimoGiro = -10f;

    private void Reset() => PonerControlesPorDefecto();

    private void Awake()
    {
        if (generador == null) generador = GetComponent<GeneradorTono>();
        if (girar.bindings.Count == 0 && escuchar.bindings.Count == 0) PonerControlesPorDefecto();
        Posicion = posicionInicial;
    }

    private void OnEnable() { girar.Enable(); escuchar.Enable(); }
    private void OnDisable() { girar.Disable(); escuchar.Disable(); }

    private void Update()
    {
        float eje = Mathf.Clamp(girar.ReadValue<float>(), -1f, 1f);
        if (Mathf.Abs(eje) > 0.1f)
        {
            // Velocidad pareja: recorrer todo el rango tarda `segundosRecorrido`.
            Posicion = Mathf.Clamp01(Posicion + eje * Time.deltaTime / segundosRecorrido);
            tiempoUltimoGiro = Time.time;
        }

        if (generador == null) return;
        generador.Frecuencia = Frecuencia;
        generador.Sonando = escuchar.IsPressed() || Time.time - tiempoUltimoGiro < sonarDespuesDeGirar;
    }

    private void PonerControlesPorDefecto()
    {
        girar = new InputAction("Girar", InputActionType.Value, expectedControlType: "Axis");
        girar.AddCompositeBinding("1DAxis")
            .With("Negative", "<Keyboard>/j")
            .With("Positive", "<Keyboard>/k");
        girar.AddCompositeBinding("1DAxis")
            .With("Negative", "<Gamepad>/leftShoulder")
            .With("Positive", "<Gamepad>/rightShoulder");

        escuchar = new InputAction("Escuchar", InputActionType.Button);
        escuchar.AddBinding("<Keyboard>/t");
        escuchar.AddBinding("<Gamepad>/leftTrigger");
    }

    private void OnGUI()
    {
        if (!mostrarFrecuencia) return;
        GUI.Label(new Rect(10, 10, 300, 24), $"Perilla {Posicion:0.00} · {Frecuencia:0} Hz");
    }
}
