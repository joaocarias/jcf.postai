namespace Jcf.PostAI.Core.Data;

/// <summary>Imagem que pode ser usada em várias campanhas. Não é apagada: quem não a quer mais, arquiva.</summary>
public class Story
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required Guid UserId { get; init; }

    public required string Name { get; set; }

    /// <summary>Endereço do JPEG no bucket.</summary>
    public required string ImageKey { get; set; }

    public bool IsArchived { get; set; }

    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;
}
