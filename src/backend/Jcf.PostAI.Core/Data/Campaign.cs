namespace Jcf.PostAI.Core.Data;

/// <summary>Lista de stories ou de pins com período e horário de disparo. Datas e horários estão no fuso da loja.</summary>
public class Campaign
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required Guid ProfileId { get; init; }

    public SocialProfile Profile { get; private set; } = null!;

    public required string Name { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    public int IntervalHours { get; set; }

    public bool IsEnabled { get; set; }

    /// <summary>Define a prioridade: vence a campanha criada por último.</summary>
    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;

    /// <summary>Pasta do Pinterest que recebe os pins; nula nas campanhas do Instagram.</summary>
    public string? BoardId { get; set; }

    public string? BoardName { get; set; }

    /// <summary>
    /// Recomeça a lista depois do último. Um story some em 24 horas e pode voltar; um pin é permanente,
    /// e repetir criaria pins iguais na conta.
    /// </summary>
    public bool RepeatsPosts { get; set; } = true;

    /// <summary>
    /// Sorteia o próximo entre os que ainda não saíram nesta volta. Um item só sai de novo depois que todos saíram;
    /// aí a volta recomeça, se a lista recomeça.
    /// </summary>
    public bool IsRandomOrder { get; private set; }

    /// <summary>
    /// Ao ligar o sorteio numa lista que recomeça, a volta começa do zero: na ordem da lista, os já enviados
    /// continuam marcados e deixariam de fora quem ainda não saiu nesta volta. O primeiro também é sorteado.
    /// </summary>
    public void SetRandomOrder(bool isRandomOrder, Random? random = null)
    {
        if (isRandomOrder && !IsRandomOrder)
        {
            if (RepeatsPosts)
            {
                Posts.ForEach(p => p.IsDone = false);
            }
            var pending = Posts.Where(p => !p.IsDone).ToList();
            if (pending.Count > 0)
            {
                NextPosition = pending[(random ?? Random.Shared).Next(pending.Count)].Position;
            }
        }
        IsRandomOrder = isRandomOrder;
    }

    /// <summary>Todos já saíram e a lista não recomeça. Exige os posts carregados.</summary>
    public bool IsCompleted => !RepeatsPosts && Posts.Any(p => p.IsDone) && NextPost() is null;

    /// <summary>Posição do próximo da lista; é por onde a campanha retoma.</summary>
    public int NextPosition { get; private set; }

    public List<CampaignPost> Posts { get; } = [];

    /// <summary>Troca a lista mantendo o ponto de retomada e a data da última publicação de quem continua nela.</summary>
    public void SetPosts(IReadOnlyList<Guid> postIds)
    {
        var next = InTurnOrder().FirstOrDefault(p => postIds.Contains(p.PostId))?.PostId;

        Posts.RemoveAll(p => !postIds.Contains(p.PostId));
        for (var position = 0; position < postIds.Count; position++)
        {
            var item = Posts.Find(p => p.PostId == postIds[position]);
            if (item is null)
            {
                item = new CampaignPost { CampaignId = Id, PostId = postIds[position] };
                Posts.Add(item);
            }
            item.Position = position;
        }
        NextPosition = next is null ? 0 : Posts.Single(p => p.PostId == next).Position;
    }

    /// <summary>Próximo a publicar, sem contar os arquivados nem, se a lista não recomeça, os que já saíram.</summary>
    public CampaignPost? NextPost()
    {
        if (!IsRandomOrder)
        {
            return InTurnOrder().FirstOrDefault(p => !p.Post.IsArchived && (RepeatsPosts || !p.IsDone));
        }
        // O sorteio já foi feito ao passar a vez e está em NextPosition, que vem primeiro.
        var active = InTurnOrder().Where(p => !p.Post.IsArchived).ToList();
        return active.FirstOrDefault(p => !p.IsDone) ?? (RepeatsPosts ? active.FirstOrDefault() : null);
    }

    /// <summary>Passa a vez para o seguinte; depois do último, volta ao primeiro. Na ordem aleatória, sorteia o seguinte.</summary>
    public void AdvancePast(CampaignPost post, Random? random = null)
    {
        post.IsDone = true;
        NextPosition = (post.Position + 1) % Posts.Count;
        if (!IsRandomOrder)
        {
            return;
        }

        var active = Posts.Where(p => !p.Post.IsArchived).ToList();
        var remaining = active.Where(p => !p.IsDone).ToList();
        if (remaining.Count == 0 && RepeatsPosts)
        {
            // Todos saíram: começa outra volta, sem repetir em seguida o que acabou de sair.
            Posts.ForEach(p => p.IsDone = false);
            remaining = active.Count > 1 ? [.. active.Where(p => p != post)] : active;
        }
        if (remaining.Count > 0)
        {
            NextPosition = remaining[(random ?? Random.Shared).Next(remaining.Count)].Position;
        }
    }

    private IEnumerable<CampaignPost> InTurnOrder() =>
        Posts.OrderBy(p => p.Position < NextPosition).ThenBy(p => p.Position);
}

public class CampaignPost
{
    public required Guid CampaignId { get; init; }

    public required Guid PostId { get; init; }

    public Post Post { get; init; } = null!;

    public int Position { get; set; }

    /// <summary>
    /// Já foi enviado por esta campanha. É marcado antes do envio e só desfeito se a rede recusar,
    /// para uma queda no meio não duplicar a publicação.
    /// </summary>
    public bool IsDone { get; set; }

    public DateTime? LastPublishedAt { get; private set; }
}
