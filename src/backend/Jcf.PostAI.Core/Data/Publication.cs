using System.Text.Json.Serialization;

namespace Jcf.PostAI.Core.Data;

[JsonConverter(typeof(JsonStringEnumConverter<PublicationStatus>))]
public enum PublicationStatus
{
    Publishing,
    Published,
    Failed,

    /// <summary>O pedido foi feito, mas não se sabe se a publicação saiu.</summary>
    Unconfirmed,
}

/// <summary>Registro de um envio, automático ou avulso.</summary>
public class Publication
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required Guid ProfileId { get; init; }

    public SocialProfile Profile { get; private set; } = null!;

    /// <summary>Nulo em envio avulso ou depois que a campanha é excluída.</summary>
    public Guid? CampaignId { get; init; }

    public Guid? PostId { get; set; }

    // Os nomes são copiados para o histórico não mudar com edições e exclusões.
    public string? CampaignName { get; init; }

    public string? PostName { get; set; }

    /// <summary>Horário previsto pela campanha; nulo em envio avulso. É único por perfil.</summary>
    public DateTime? PlannedAt { get; init; }

    public DateTime StartedAt { get; init; } = DateTime.UtcNow;

    public DateTime? FinishedAt { get; private set; }

    public PublicationStatus Status { get; private set; }

    public string? Error { get; private set; }

    /// <summary>ID do pin criado no Pinterest, usado para abrir a publicação.</summary>
    public string? ExternalId { get; set; }

    public void Finish(PublicationStatus status, string? error = null)
    {
        Status = status;
        Error = error is { Length: > 1000 } ? error[..1000] : error;
        FinishedAt = DateTime.UtcNow;
    }
}

/// <summary>Configuração única, controlada pelo admin.</summary>
public class PublishingSettings
{
    public const int SingleId = 1;

    public int Id { get; init; } = SingleId;

    /// <summary>Interrompe todos os envios, automáticos e avulsos.</summary>
    public bool IsPaused { get; set; }
}
