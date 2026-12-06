using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Options;

namespace Jcf.PostAI.Api.Storage;

public class StorageOptions
{
    /// <summary>Endereço da API S3, como https://CONTA.r2.cloudflarestorage.com ou https://s3.sa-east-1.amazonaws.com.</summary>
    public string ServiceUrl { get; set; } = "";
    public string Region { get; set; } = "auto";
    public string Bucket { get; set; } = "";
    public string AccessKey { get; set; } = "";
    public string SecretKey { get; set; } = "";

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(ServiceUrl) && !string.IsNullOrWhiteSpace(Bucket)
        && !string.IsNullOrWhiteSpace(AccessKey) && !string.IsNullOrWhiteSpace(SecretKey);
}

/// <summary>Guarda arquivos por pouco tempo em um bucket privado compatível com S3.</summary>
public sealed class MediaStorage(IOptions<StorageOptions> options) : IDisposable
{
    private readonly StorageOptions _options = options.Value;
    private AmazonS3Client? _client;

    public bool IsConfigured => _options.IsConfigured;

    private AmazonS3Client Client => _client ??= new AmazonS3Client(
        new BasicAWSCredentials(_options.AccessKey, _options.SecretKey),
        new AmazonS3Config
        {
            ServiceURL = _options.ServiceUrl,
            AuthenticationRegion = _options.Region,
            ForcePathStyle = true,
            // O R2 não aceita os checksums que o SDK da AWS envia por padrão.
            RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
            ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
        });

    public Task UploadAsync(string key, Stream content, string contentType) =>
        Client.PutObjectAsync(new PutObjectRequest
        {
            BucketName = _options.Bucket,
            Key = key,
            InputStream = content,
            ContentType = contentType,
            AutoCloseStream = false,
            UseChunkEncoding = false,
        });

    /// <summary>Link que permite baixar o arquivo sem credenciais até vencer.</summary>
    public Task<string> GetTemporaryUrlAsync(string key, TimeSpan duration) =>
        Client.GetPreSignedURLAsync(new GetPreSignedUrlRequest
        {
            BucketName = _options.Bucket,
            Key = key,
            Verb = HttpVerb.GET,
            Expires = DateTime.UtcNow.Add(duration),
            Protocol = _options.ServiceUrl.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ? Protocol.HTTP : Protocol.HTTPS,
        });

    public Task DeleteAsync(string key) => Client.DeleteObjectAsync(_options.Bucket, key);

    public void Dispose() => _client?.Dispose();
}
