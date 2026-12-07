namespace Jcf.PostAI.Core.Data;

/// <summary>Lista de stories com período e horário de disparo. Datas e horários estão no fuso da loja.</summary>
public class Campaign
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required Guid ProfileId { get; init; }

    public InstagramProfile Profile { get; private set; } = null!;

    public required string Name { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    public int IntervalHours { get; set; }

    public bool IsEnabled { get; set; }

    /// <summary>Define a prioridade: vence a campanha criada por último.</summary>
    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;

    /// <summary>Posição do próximo story; é por onde a campanha retoma.</summary>
    public int NextPosition { get; private set; }

    public List<CampaignStory> Stories { get; } = [];

    /// <summary>Troca a lista mantendo o ponto de retomada e a data da última publicação de quem continua nela.</summary>
    public void SetStories(IReadOnlyList<Guid> storyIds)
    {
        var next = InTurnOrder().FirstOrDefault(s => storyIds.Contains(s.StoryId))?.StoryId;

        Stories.RemoveAll(s => !storyIds.Contains(s.StoryId));
        for (var position = 0; position < storyIds.Count; position++)
        {
            var item = Stories.Find(s => s.StoryId == storyIds[position]);
            if (item is null)
            {
                item = new CampaignStory { CampaignId = Id, StoryId = storyIds[position] };
                Stories.Add(item);
            }
            item.Position = position;
        }
        NextPosition = next is null ? 0 : Stories.Single(s => s.StoryId == next).Position;
    }

    /// <summary>Próximo story a publicar, sem contar os arquivados.</summary>
    public CampaignStory? NextStory() => InTurnOrder().FirstOrDefault(s => !s.Story.IsArchived);

    /// <summary>Passa a vez para o story seguinte; depois do último, volta ao primeiro.</summary>
    public void AdvancePast(CampaignStory story) => NextPosition = (story.Position + 1) % Stories.Count;

    private IEnumerable<CampaignStory> InTurnOrder() =>
        Stories.OrderBy(s => s.Position < NextPosition).ThenBy(s => s.Position);
}

public class CampaignStory
{
    public required Guid CampaignId { get; init; }

    public required Guid StoryId { get; init; }

    public Story Story { get; init; } = null!;

    public int Position { get; set; }

    public DateTime? LastPublishedAt { get; private set; }
}
