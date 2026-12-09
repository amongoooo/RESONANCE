using UnityEngine;
using UnityEngine.InputSystem;

/// <summary>
/// Prueba del tono: suena mientras mantienes la tecla (T por defecto).
/// Es solo para probar el sonido; la perilla real viene después.
/// </summary>
public class TonoConTecla : MonoBehaviour
{
    [Tooltip("Si se deja vacío, usa el GeneradorTono de este mismo objeto.")]
    [SerializeField] private GeneradorTono generador;
    [SerializeField] private Key tecla = Key.T;

    private void Awake()
    {
        if (generador == null) generador = GetComponent<GeneradorTono>();
    }

    private void Update()
    {
        if (generador == null || Keyboard.current == null) return;
        generador.Sonando = Keyboard.current[tecla].isPressed;
    }
}
