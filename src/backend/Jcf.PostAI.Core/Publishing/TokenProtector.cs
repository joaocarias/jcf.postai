using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;

namespace Jcf.PostAI.Core.Publishing;

/// <summary>
/// Criptografa os tokens das redes sociais (AES-256-GCM) com uma chave que fica fora do banco,
/// para que uma cópia do banco não permita publicar nas contas.
/// </summary>
public class TokenProtector
{
    private const int KeySize = 32;
    private static readonly int NonceSize = AesGcm.NonceByteSizes.MaxSize;
    private static readonly int TagSize = AesGcm.TagByteSizes.MaxSize;

    private readonly byte[] _key;

    public TokenProtector(IConfiguration configuration)
    {
        var key = new byte[KeySize];
        if (!Convert.TryFromBase64String(configuration["Instagram:TokenKey"] ?? "", key, out var written) || written != KeySize)
        {
            throw new InvalidOperationException("Instagram:TokenKey precisa ter 32 bytes em base64. Gere com: openssl rand -base64 32");
        }
        _key = key;
    }

    /// <returns>nonce + tag + texto cifrado.</returns>
    public byte[] Protect(string token)
    {
        var plain = Encoding.UTF8.GetBytes(token);
        var result = new byte[NonceSize + TagSize + plain.Length];
        var nonce = result.AsSpan(0, NonceSize);
        RandomNumberGenerator.Fill(nonce);
        using var aes = new AesGcm(_key, TagSize);
        aes.Encrypt(nonce, plain, result.AsSpan(NonceSize + TagSize), result.AsSpan(NonceSize, TagSize));
        return result;
    }

    /// <exception cref="CryptographicException">A chave mudou ou o dado foi alterado.</exception>
    public string Unprotect(byte[] data)
    {
        var plain = new byte[data.Length - NonceSize - TagSize];
        using var aes = new AesGcm(_key, TagSize);
        aes.Decrypt(data.AsSpan(0, NonceSize), data.AsSpan(NonceSize + TagSize), data.AsSpan(NonceSize, TagSize), plain);
        return Encoding.UTF8.GetString(plain);
    }
}
