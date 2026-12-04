using UnityEngine;

/// <summary>
/// Sintetizador mínimo: una onda senoidal que suena mientras `Sonando` sea verdadero.
/// Es solo el sonido; no dibuja nada. La onda que se ve saldrá del mismo valor de
/// `Frecuencia`, para que lo que se ve y lo que se oye sean siempre lo mismo.
///
/// Cómo funciona: Unity pide el audio en bloques pequeños y `OnAudioFilterRead`
/// los llena a mano, muestra por muestra. Un AudioSource con un clip de silencio
/// en bucle mantiene vivo ese proceso.
///
/// Sin chasquidos:
/// - un chasquido es un salto brusco de volumen; por eso el volumen sube y baja en
///   milisegundos en vez de prender y apagar de golpe (si sube el tiempo, el comienzo se oye más suave);
/// - lo mismo con la frecuencia: cambia suave hacia el valor nuevo aunque lo cambies de golpe.
///
/// Ojo con el volumen: es sonido generado, así que sale parejo y se siente más fuerte
/// que una grabación. Empieza bajo (0.2) sobre todo si usas audífonos.
/// </summary>
[RequireComponent(typeof(AudioSource))]
public class GeneradorTono : MonoBehaviour
{
    [Header("Tono")]
    [Tooltip("Frecuencia en Hz. Si sube, el tono suena más agudo; si baja, más grave. 440 es el La central.")]
    [SerializeField, Range(20f, 5000f)] private float frecuencia = 440f;
    [Tooltip("Volumen de la onda (0 a 0.5). Con audífonos, mejor bajo.")]
    [SerializeField, Range(0f, 0.5f)] private float volumen = 0.2f;

    [Header("Sin chasquidos (segundos)")]
    [Tooltip("Cuánto tarda el volumen en subir al empezar. Más alto = empieza más suave.")]
    [SerializeField, Min(0.001f)] private float tiempoEntrada = 0.01f;
    [Tooltip("Cuánto tarda el volumen en bajar al soltar.")]
    [SerializeField, Min(0.001f)] private float tiempoSalida = 0.02f;
    [Tooltip("Cuánto tarda la frecuencia en llegar a un valor nuevo. Más alto = el tono se desliza; 0.001 = casi de golpe.")]
    [SerializeField, Min(0.001f)] private float tiempoCambioFrecuencia = 0.01f;

    /// <summary>Frecuencia pedida, en Hz.</summary>
    public float Frecuencia
    {
        get => frecuencia;
        set => frecuencia = Mathf.Clamp(value, 20f, 5000f);
    }

    /// <summary>true = suena; false = silencio (con bajada suave).</summary>
    public bool Sonando { get => sonando; set => sonando = value; }

    private volatile bool sonando;
    private int frecuenciaMuestreo = 48000;
    // Estado que solo toca el hilo de audio:
    private double fase;           // 0 a 2π
    private float frecuenciaActual = 440f;
    private float envolvente;      // 0 = silencio, 1 = volumen completo

    private void Awake()
    {
        // El hilo de audio no puede pedirle esto a Unity: se guarda aquí.
        frecuenciaMuestreo = AudioSettings.outputSampleRate;
        frecuenciaActual = frecuencia;

        // Clip de silencio en bucle: así el AudioSource sigue "tocando" y Unity
        // sigue llamando a OnAudioFilterRead.
        var fuente = GetComponent<AudioSource>();
        fuente.clip = AudioClip.Create("Silencio", frecuenciaMuestreo, 1, frecuenciaMuestreo, false);
        fuente.loop = true;
        fuente.spatialBlend = 0f; // 2D: suena igual en todo el mundo
        fuente.playOnAwake = false;
        fuente.Play();
    }

    // Corre en el hilo de audio, no en el de Unity: no llames a Unity desde aquí
    // (nada de transform ni de Debug.Log; los campos simples sí).
    private void OnAudioFilterRead(float[] datos, int canales)
    {
        float pasoSubida = 1f / (frecuenciaMuestreo * tiempoEntrada);
        float pasoBajada = 1f / (frecuenciaMuestreo * tiempoSalida);
        // Cuánto se acerca la frecuencia a su meta en cada muestra (independiente de la tasa).
        float acercar = 1f - (float)System.Math.Exp(-1.0 / (frecuenciaMuestreo * tiempoCambioFrecuencia));

        bool prendido = sonando;
        float meta = frecuencia;
        float vol = volumen;
        double dosPi = 2.0 * System.Math.PI;

        for (int i = 0; i < datos.Length; i += canales)
        {
            envolvente += prendido ? pasoSubida : -pasoBajada;
            if (envolvente > 1f) envolvente = 1f;
            else if (envolvente < 0f) envolvente = 0f;

            frecuenciaActual += (meta - frecuenciaActual) * acercar;
            fase += dosPi * frecuenciaActual / frecuenciaMuestreo;
            if (fase >= dosPi) fase -= dosPi;

            float muestra = (float)System.Math.Sin(fase) * envolvente * vol;
            for (int c = 0; c < canales; c++) datos[i + c] = muestra; // mismo sonido en todos los canales
        }
    }
}
