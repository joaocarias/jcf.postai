namespace Jcf.PostAI.Api.Posts;

/// <summary>Regras da imagem de um story, definidas pela Meta; os pins usam as mesmas.</summary>
public static class JpegUpload
{
    private const int MaxBytes = 8 * 1024 * 1024;

    /// <returns>O problema da imagem, ou nulo se ela pode ser enviada.</returns>
    public static async Task<string?> FindProblemAsync(IFormFile image)
    {
        if (image.Length > MaxBytes)
        {
            return "A imagem precisa ter no máximo 8 MB.";
        }
        await using var content = image.OpenReadStream();
        var header = new byte[3];
        var read = await content.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false);
        return read == header.Length && header is [0xFF, 0xD8, 0xFF] ? null : "Envie uma imagem JPEG.";
    }
}
