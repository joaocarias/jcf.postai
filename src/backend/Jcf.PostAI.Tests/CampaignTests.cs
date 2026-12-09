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

    private string SendRandom(Random random)
    {
        var next = _campaign.NextPost()!;
        _campaign.AdvancePast(next, random);
        return next.Post.Name;
    }

    [Theory]
    [InlineData(1)]
    [InlineData(2)]
    [InlineData(3)]
    public void Aleatoria_so_repete_depois_que_todos_sairam(int seed)
    {
        var random = new Random(seed);
        _campaign.SetRandomOrder(true);
        SetPosts(New("a"), New("b"), New("c"), New("d"));

        for (var volta = 0; volta < 5; volta++)
        {
            var sent = Enumerable.Range(0, 4).Select(_ => SendRandom(random)).ToList();
            Assert.Equal(["a", "b", "c", "d"], sent.Order());
        }
    }

    [Fact]
    public void Aleatoria_varia_a_ordem_desde_o_primeiro()
    {
        var firsts = new HashSet<string>();
        var orders = new HashSet<string>();
        for (var seed = 0; seed < 40; seed++)
        {
            var campaign = new CampaignTests();
            var random = new Random(seed);
            campaign.SetPosts(New("a"), New("b"), New("c"), New("d"));
            campaign._campaign.SetRandomOrder(true, random);
            var sent = string.Concat(Enumerable.Range(0, 4).Select(_ => campaign.SendRandom(random)));
            firsts.Add(sent[..1]);
            orders.Add(sent);
        }
        Assert.Equal(4, firsts.Count);
        Assert.True(orders.Count > 10);
    }

    [Fact]
    public void Aleatoria_nao_repete_em_seguida_na_virada_da_volta()
    {
        var random = new Random(7);
        _campaign.SetRandomOrder(true);
        SetPosts(New("a"), New("b"), New("c"));

        var sent = Enumerable.Range(0, 60).Select(_ => SendRandom(random)).ToList();
        Assert.All(sent.Zip(sent.Skip(1)), pair => Assert.NotEqual(pair.First, pair.Second));
    }

    [Fact]
    public void Aleatoria_sem_repeticao_conclui_depois_de_todos()
    {
        var random = new Random(1);
        _campaign.SetRandomOrder(true);
        _campaign.RepeatsPosts = false;
        SetPosts(New("a"), New("b"), New("c"));

        Assert.Equal(["a", "b", "c"], new[] { SendRandom(random), SendRandom(random), SendRandom(random) }.Order());
        Assert.Null(_campaign.NextPost());
        Assert.True(_campaign.IsCompleted);
    }

    [Fact]
    public void Aleatoria_ligada_depois_de_publicar_em_ordem_continua_saindo()
    {
        var random = new Random(1);
        SetPosts(New("a"), New("b"), New("c"));
        Send();
        Send();
        Send();
        _campaign.SetRandomOrder(true);

        var sent = Enumerable.Range(0, 9).Select(_ => SendRandom(random)).ToList();
        Assert.All(sent.Chunk(3), volta => Assert.Equal(["a", "b", "c"], volta.Order()));
    }

    [Fact]
    public void Aleatoria_pula_os_arquivados()
    {
        var random = new Random(3);
        var b = New("b");
        b.IsArchived = true;
        _campaign.SetRandomOrder(true);
        SetPosts(New("a"), b, New("c"));

        Assert.DoesNotContain("b", Enumerable.Range(0, 20).Select(_ => SendRandom(random)));
    }

    private string Send(IReadOnlySet<Guid> recent, Random? random = null)
    {
        var next = _campaign.NextPost(recent)!;
        _campaign.AdvancePast(next, random, recent);
        return next.Post.Name;
    }

    [Theory]
    [InlineData(1)]
    [InlineData(2)]
    [InlineData(3)]
    public void Aleatoria_o_que_saiu_em_outra_campanha_espera_os_outros(int seed)
    {
        var random = new Random(seed);
        Post a = New("a"), b = New("b"), c = New("c"), d = New("d");
        SetPosts(a, b, c, d);
        _campaign.SetRandomOrder(true, random);

        // b saiu há pouco pela campanha A; as 24 horas acabam no meio da volta.
        var sent = new List<string> { Send(new HashSet<Guid> { b.Id }, random), Send(new HashSet<Guid> { b.Id }, random) };
        sent.Add(Send(new HashSet<Guid>(), random));
        sent.Add(Send(new HashSet<Guid>(), random));

        Assert.Equal("b", sent[3]);
        // Na volta seguinte, b concorre como os outros.
        var next = Enumerable.Range(0, 4).Select(_ => Send(new HashSet<Guid>(), random)).ToList();
        Assert.Equal(["a", "b", "c", "d"], next.Order());
    }

    [Fact]
    public void Na_ordem_da_lista_o_que_saiu_em_outra_campanha_vai_para_o_fim_da_volta()
    {
        Post a = New("a"), b = New("b"), c = New("c");
        SetPosts(a, b, c);
        var recentA = new HashSet<Guid> { a.Id };

        Assert.Equal(["b", "c", "a"], new[] { Send(recentA), Send(recentA), Send(recentA) });
        // Passadas as 24 horas, a lista segue a partir de onde parou.
        var none = new HashSet<Guid>();
        Assert.Equal(["b", "c", "a"], new[] { Send(none), Send(none), Send(none) });
    }

    [Fact]
    public void Se_todos_sairam_em_outra_campanha_segue_a_ordem()
    {
        Post a = New("a"), b = New("b");
        SetPosts(a, b);
        var all = new HashSet<Guid> { a.Id, b.Id };

        Assert.Equal(["a", "b"], new[] { Send(all), Send(all) });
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
