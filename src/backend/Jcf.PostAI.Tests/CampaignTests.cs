using Jcf.PostAI.Core.Data;
using Xunit;

namespace Jcf.PostAI.Tests;

public class CampaignTests
{
    private readonly Campaign _campaign = new() { ProfileId = Guid.Empty, Name = "Teste" };

    private void SetStories(params Story[] stories)
    {
        // No sistema, quem preenche a navegação é o banco.
        _campaign.SetStories([.. stories.Select(s => s.Id)]);
        for (var i = 0; i < _campaign.Stories.Count; i++)
        {
            var item = _campaign.Stories[i];
            typeof(CampaignStory).GetProperty(nameof(CampaignStory.Story))!.SetValue(item, stories.Single(s => s.Id == item.StoryId));
        }
    }

    private static Story New(string name) => new() { UserId = Guid.Empty, Name = name, ImageKey = name };

    private string Send()
    {
        var next = _campaign.NextStory()!;
        _campaign.AdvancePast(next);
        return next.Story.Name;
    }

    [Fact]
    public void A_lista_gira_em_ciclo_e_pula_os_arquivados()
    {
        var b = New("b");
        SetStories(New("a"), b, New("c"));

        Assert.Equal(["a", "b", "c", "a"], [Send(), Send(), Send(), Send()]);
        b.IsArchived = true;
        Assert.Equal(["c", "a", "c"], [Send(), Send(), Send()]);
    }

    [Fact]
    public void Editar_a_lista_mantem_o_ponto_de_retomada()
    {
        Story a = New("a"), b = New("b"), c = New("c"), d = New("d");
        SetStories(a, b, c);
        Send();

        SetStories(d, c, b, a);
        Assert.Equal("b", _campaign.NextStory()!.Story.Name);

        SetStories(d, a, c);
        Assert.Equal("a", _campaign.NextStory()!.Story.Name);
    }

    [Fact]
    public void Sem_story_ativo_nao_ha_proximo()
    {
        Assert.Null(_campaign.NextStory());
    }
}
