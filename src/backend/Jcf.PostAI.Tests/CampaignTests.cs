using Jcf.PostAI.Core.Data;
using Xunit;

namespace Jcf.PostAI.Tests;

public class CampaignTests
{
    private readonly Campaign _campaign = new() { ProfileId = Guid.Empty, Name = "Teste" };

    private void SetPosts(params Post[] posts)
    {
        // No sistema, quem preenche a navegação é o banco.
        _campaign.SetPosts([.. posts.Select(s => s.Id)]);
        for (var i = 0; i < _campaign.Posts.Count; i++)
        {
            var item = _campaign.Posts[i];
            typeof(CampaignPost).GetProperty(nameof(CampaignPost.Post))!.SetValue(item, posts.Single(s => s.Id == item.PostId));
        }
    }

    private static Post New(string name) => new() { UserId = Guid.Empty, Network = Network.Pinterest, Name = name, ImageKey = name };

    private string Send()
    {
        var next = _campaign.NextPost()!;
        _campaign.AdvancePast(next);
        return next.Post.Name;
    }

    [Fact]
    public void A_lista_gira_em_ciclo_e_pula_os_arquivados()
    {
        var b = New("b");
        SetPosts(New("a"), b, New("c"));

        Assert.Equal(["a", "b", "c", "a"], [Send(), Send(), Send(), Send()]);
        b.IsArchived = true;
        Assert.Equal(["c", "a", "c"], [Send(), Send(), Send()]);
    }

    [Fact]
    public void Editar_a_lista_mantem_o_ponto_de_retomada()
    {
        Post a = New("a"), b = New("b"), c = New("c"), d = New("d");
        SetPosts(a, b, c);
        Send();

        SetPosts(d, c, b, a);
        Assert.Equal("b", _campaign.NextPost()!.Post.Name);

        SetPosts(d, a, c);
        Assert.Equal("a", _campaign.NextPost()!.Post.Name);
    }

    [Fact]
    public void Sem_repeticao_cada_um_sai_uma_vez_e_a_campanha_conclui()
    {
        Post a = New("a"), b = New("b"), c = New("c");
        _campaign.RepeatsPosts = false;
        SetPosts(a, b);
        Assert.False(_campaign.IsCompleted);

        Assert.Equal(["a", "b"], [Send(), Send()]);
        Assert.Null(_campaign.NextPost());
        Assert.True(_campaign.IsCompleted);

        // Reordenar não repete os que já saíram; acrescentar retoma.
        SetPosts(b, a);
        Assert.True(_campaign.IsCompleted);
        SetPosts(b, c, a);
        Assert.Equal("c", Send());
        Assert.True(_campaign.IsCompleted);
    }

    [Fact]
    public void Sem_repeticao_o_que_falhou_volta_no_fim()
    {
        _campaign.RepeatsPosts = false;
        SetPosts(New("a"), New("b"));
        var failed = _campaign.NextPost()!;
        _campaign.AdvancePast(failed);
        failed.IsDone = false;

        Assert.Equal(["b", "a"], [Send(), Send()]);
        Assert.True(_campaign.IsCompleted);
    }

    [Fact]
    public void Sem_post_ativo_nao_ha_proximo()
    {
        Assert.Null(_campaign.NextPost());
    }
}
