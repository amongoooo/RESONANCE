using UnityEngine;

/// <summary>
/// Datos del sintonizador: entre qué frecuencias se mueve la perilla y qué tan rápido gira.
/// Es un archivo aparte (ScriptableObject) para poder tener rangos distintos por sala o
/// por reto sin tocar código. Se crea con clic derecho → Create → Resonancia → Rango del sintonizador.
/// </summary>
[CreateAssetMenu(fileName = "RangoSintonizador", menuName = "Resonancia/Rango del sintonizador")]
public class RangoSintonizador : ScriptableObject
{
    [Tooltip("Tope grave, en Hz. Si baja, la perilla llega más grave (en bocinas de laptop lo muy grave casi no se oye).")]
    [Min(20f)] public float frecuenciaMinima = 110f;

    [Tooltip("Tope agudo, en Hz. Cada vez que se duplica, la perilla gana una octava. 110 → 880 son tres octavas.")]
    [Min(20f)] public float frecuenciaMaxima = 880f;

    [Tooltip("Segundos que tarda la perilla en ir de un tope al otro manteniendo el botón. Si sube, gira más lento y es más fácil atinarle; si baja, es más rápida pero menos precisa.")]
    [Min(0.1f)] public float segundosRecorrido = 3f;

    /// <summary>
    /// Convierte la posición de la perilla (0 = tope grave, 1 = tope agudo) en Hz.
    /// Por octavas parejas: cada tercio de la perilla duplica la frecuencia (con 3 octavas),
    /// así que girar lo mismo siempre se oye como el mismo salto.
    /// </summary>
    public float FrecuenciaEn(float posicion)
    {
        posicion = Mathf.Clamp01(posicion);
        return frecuenciaMinima * Mathf.Pow(frecuenciaMaxima / frecuenciaMinima, posicion);
    }

    /// <summary>Lo contrario: en qué posición de la perilla queda una frecuencia.</summary>
    public float PosicionDe(float frecuencia)
    {
        frecuencia = Mathf.Clamp(frecuencia, frecuenciaMinima, frecuenciaMaxima);
        return Mathf.Log(frecuencia / frecuenciaMinima) / Mathf.Log(frecuenciaMaxima / frecuenciaMinima);
    }

    private void OnValidate()
    {
        if (frecuenciaMaxima <= frecuenciaMinima) frecuenciaMaxima = frecuenciaMinima * 2f;
    }
}
