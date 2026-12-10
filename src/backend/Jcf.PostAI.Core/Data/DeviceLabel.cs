namespace Jcf.PostAI.Core.Data;

/// <summary>Lê o tipo de aparelho e o sistema a partir do User-Agent enviado pelo navegador.</summary>
public static class DeviceLabel
{
    public static string From(string? userAgent)
    {
        var ua = userAgent ?? "";
        var kind = ua.Contains("Mobi", StringComparison.OrdinalIgnoreCase) || ua.Contains("Android", StringComparison.OrdinalIgnoreCase) && !ua.Contains("Windows", StringComparison.OrdinalIgnoreCase)
            ? ua.Contains("iPad", StringComparison.OrdinalIgnoreCase) ? "Tablet" : "Celular"
            : "PC";
        var system = ua switch
        {
            _ when ua.Contains("Windows", StringComparison.OrdinalIgnoreCase) => "Windows",
            _ when ua.Contains("Android", StringComparison.OrdinalIgnoreCase) => "Android",
            _ when ua.Contains("iPhone", StringComparison.OrdinalIgnoreCase) || ua.Contains("iPad", StringComparison.OrdinalIgnoreCase) => "iOS",
            _ when ua.Contains("Mac OS", StringComparison.OrdinalIgnoreCase) => "macOS",
            _ when ua.Contains("Linux", StringComparison.OrdinalIgnoreCase) => "Linux",
            _ => null,
        };
        return system is null ? kind : $"{kind} · {system}";
    }
}
