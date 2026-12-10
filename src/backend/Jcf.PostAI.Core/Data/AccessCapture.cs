namespace Jcf.PostAI.Core.Data;

/// <summary>Registro de acesso à página interna /processos: quem acessou, de onde e com quê, com aviso prévio na tela.</summary>
public class AccessCapture
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;

    /// <summary>Endereço IP de quem acessou, lido pelo servidor (não enviado pelo navegador).</summary>
    public required string Ip { get; init; }

    /// <summary>Resumo do dispositivo, calculado a partir do User-Agent: por exemplo "Celular · Android".</summary>
    public required string DeviceType { get; init; }

    public required string UserAgent { get; init; }

    public double? Latitude { get; set; }

    public double? Longitude { get; set; }

    /// <summary>Precisão da localização em metros, como informada pelo navegador.</summary>
    public double? LocationAccuracy { get; set; }

    /// <summary>Endereço da foto tirada pela câmera no bucket; nulo se a pessoa não permitiu.</summary>
    public string? PhotoKey { get; set; }

    /// <summary>Endereço da captura de tela no bucket; nulo se a pessoa não permitiu.</summary>
    public string? ScreenshotKey { get; set; }
}
