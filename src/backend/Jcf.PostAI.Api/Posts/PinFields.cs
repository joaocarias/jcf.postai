namespace Jcf.PostAI.Api.Posts;

/// <summary>Limites do Pinterest para os textos de um pin.</summary>
public static class PinFields
{
    public const int TitleLength = 100;
    public const string TitleTooLong = "Use no máximo 100 caracteres.";
    public const int DescriptionLength = 800;
    public const string DescriptionTooLong = "Use no máximo 800 caracteres.";
    public const int LinkLength = 2048;
    public const string LinkTooLong = "O link é longo demais.";
    public const int AltTextLength = 500;
    public const string AltTextTooLong = "Use no máximo 500 caracteres.";

    public static string? FindLinkProblem(string? link) =>
        string.IsNullOrWhiteSpace(link) || (Uri.TryCreate(link.Trim(), UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https")
            ? null
            : "Informe o endereço completo, começando com https://.";
}
