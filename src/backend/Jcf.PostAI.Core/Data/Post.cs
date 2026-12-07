namespace Jcf.PostAI.Core.Data;

/// <summary>Story ou pin que pode ser usado em várias campanhas da mesma rede. Não é apagado: quem não o quer mais, arquiva.</summary>
public class Post
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required Guid UserId { get; init; }

    public required Network Network { get; init; }

    /// <summary>Em um pin, é também o título que aparece no Pinterest.</summary>
    public required string Name { get; set; }

    /// <summary>Endereço do JPEG no bucket.</summary>
    public required string ImageKey { get; set; }

    // Só os pins usam os campos abaixo; um story é só a imagem.

    public string Description { get; set; } = "";

    /// <summary>Página aberta ao clicar no pin.</summary>
    public string Link { get; set; } = "";

    /// <summary>Descreve a imagem para quem usa leitor de tela.</summary>
    public string AltText { get; set; } = "";

    public bool IsArchived { get; set; }

    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;
}
