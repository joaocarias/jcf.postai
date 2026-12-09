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
                Posts.ForEach(p => p.IsDone = p.IsDeferred = false);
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

    /// <summary>
    /// Próximo a publicar, sem contar os arquivados nem, se a lista não recomeça, os que já saíram.
    /// Quem saiu há pouco por outra campanha do perfil fica para o fim da volta, se houver outro para sair antes.
    /// </summary>
    /// <param name="recentElsewhere">Posts que o perfil publicou nas últimas 24 horas fora desta campanha.</param>
    public CampaignPost? NextPost(IReadOnlySet<Guid>? recentElsewhere = null)
    {
        var candidates = Candidates().ToList();
        return candidates.FirstOrDefault(p => !IsHeldBack(p, recentElsewhere)) ?? candidates.FirstOrDefault();
    }

    /// <summary>Passa a vez para o seguinte; depois do último, volta ao primeiro. Na ordem aleatória, sorteia o seguinte.</summary>
    /// <param name="recentElsewhere">O mesmo conjunto usado para escolher o post.</param>
    public void AdvancePast(CampaignPost post, Random? random = null, IReadOnlySet<Guid>? recentElsewhere = null)
    {
        // Quem ficou para trás por ter saído em outra campanha guarda isso, mesmo depois que as 24 horas passarem.
        var candidates = Candidates().Where(p => p != post);
        if (!IsRandomOrder)
        {
            candidates = Candidates().TakeWhile(p => p != post);
        }
        foreach (var skipped in candidates.Where(p => IsHeldBack(p, recentElsewhere)).ToList())
        {
            skipped.IsDeferred = true;
        }

        post.IsDone = true;
        post.IsDeferred = false;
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
            Posts.ForEach(p => p.IsDone = p.IsDeferred = false);
            remaining = active.Count > 1 ? [.. active.Where(p => p != post)] : active;
        }
        var first = remaining.Where(p => !IsHeldBack(p, recentElsewhere)).ToList();
        if (first.Count > 0)
        {
            remaining = first;
        }
        if (remaining.Count > 0)
        {
            NextPosition = remaining[(random ?? Random.Shared).Next(remaining.Count)].Position;
        }
    }

    /// <summary>Os que podem sair agora, na ordem de vez. No sorteio, o sorteado vem primeiro.</summary>
    private IEnumerable<CampaignPost> Candidates()
    {
        var active = InTurnOrder().Where(p => !p.Post.IsArchived).ToList();
        if (!IsRandomOrder)
        {
            return RepeatsPosts ? active : active.Where(p => !p.IsDone);
        }
        var pending = active.Where(p => !p.IsDone).ToList();
        return pending.Count > 0 || !RepeatsPosts ? pending : active;
    }

    /// <summary>
    /// Deve esperar os outros da volta. No sorteio, vale até o fim da volta. Na ordem da lista, ele é pulado uma vez
    /// e sai quando a lista der a volta e chegar nele de novo, ou seja, depois de todos os outros.
    /// </summary>
    private bool IsHeldBack(CampaignPost post, IReadOnlySet<Guid>? recentElsewhere)
    {
        var isRecent = recentElsewhere?.Contains(post.PostId) == true;
        return IsRandomOrder ? post.IsDeferred || isRecent : isRecent && !post.IsDeferred;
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

    /// <summary>Ficou para o fim da volta porque tinha acabado de sair por outra campanha do perfil.</summary>
    public bool IsDeferred { get; set; }

    public DateTime? LastPublishedAt { get; private set; }
}
