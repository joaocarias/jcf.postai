using Jcf.PostAI.Core.Campaigns;
using Jcf.PostAI.Core.Data;
using Xunit;

namespace Jcf.PostAI.Tests;

public class CampaignRulesTests
{
    private static readonly DateOnly Day = new(2026, 12, 10);
    private static int _created;

    private static DateTime At(int hour, int minute = 0, int second = 0) =>
        Day.ToDateTime(new TimeOnly(hour, minute, second));

    private static Campaign Create(int from, int to, int interval = 2) => new()
    {
        ProfileId = Guid.Empty,
        Name = $"{from}-{to}",
        StartDate = Day,
        EndDate = Day,
        StartTime = new TimeOnly(from, 0),
        EndTime = new TimeOnly(to, 0),
        IntervalHours = interval,
        IsEnabled = true,
        CreatedAt = DateTime.UnixEpoch.AddMinutes(_created++),
    };

    /// <summary>Percorre o dia como o worker, publicando tudo o que é devido.</summary>
    private static List<(string Time, string Campaign)> RunDay(Campaign[] campaigns, Func<DateTime, bool>? isDown = null)
    {
        var sent = new List<(string, string)>();
        DateTime? last = null;
        for (var now = At(0); now < At(0).AddDays(1); now = now.AddSeconds(20))
        {
            if (isDown?.Invoke(now) == true || CampaignRules.FindWinner(campaigns, now) is not { } winner) continue;
            if (CampaignRules.FindNextSlot(winner, last, last, now) is { } slot && slot <= now)
            {
                last = slot;
                sent.Add((slot.ToString("HH:mm"), winner.Name));
            }
        }
        return sent;
    }

    [Fact]
    public void Exemplo_do_documento_fecha_o_dia_com_8_publicacoes()
    {
        Campaign[] campaigns = [Create(7, 14), Create(9, 16), Create(14, 21)];

        Assert.Equal(
            [
                ("07:00", "7-14"), ("09:00", "9-16"), ("11:00", "9-16"), ("13:00", "9-16"),
                ("15:00", "14-21"), ("17:00", "14-21"), ("19:00", "14-21"), ("21:00", "14-21"),
            ],
            RunDay(campaigns));
    }

    [Theory]
    [InlineData(6, "OutsideHours", "OutsideHours", "OutsideHours")]
    [InlineData(8, "Active", "OutsideHours", "OutsideHours")]
    [InlineData(10, "Waiting", "Active", "OutsideHours")]
    [InlineData(14, "Waiting", "Waiting", "Active")]
    [InlineData(15, "OutsideHours", "Waiting", "Active")]
    [InlineData(22, "OutsideHours", "OutsideHours", "OutsideHours")]
    public void Status_do_exemplo_do_documento(int hour, params string[] expected)
    {
        Campaign[] campaigns = [Create(7, 14), Create(9, 16), Create(14, 21)];

        Assert.Equal(expected, campaigns.Select(c => CampaignRules.GetStatus(c, campaigns, At(hour)).ToString()));
    }

    [Fact]
    public void Status_segue_a_ordem_da_tabela()
    {
        var campaign = Create(7, 14);

        Assert.Equal(CampaignStatus.Scheduled, CampaignRules.GetStatus(campaign, [], At(8).AddDays(-1)));
        campaign.IsEnabled = false;
        Assert.Equal(CampaignStatus.Disabled, CampaignRules.GetStatus(campaign, [], At(8)));
        Assert.Equal(CampaignStatus.Ended, CampaignRules.GetStatus(campaign, [], At(8).AddDays(1)));
    }

    [Fact]
    public void Campanha_concluida_libera_a_vez_para_a_mais_antiga()
    {
        var older = Create(7, 14);
        var newer = Create(7, 14);
        newer.RepeatsPosts = false;
        var post = new Post { UserId = Guid.Empty, Network = Network.Pinterest, Name = "a", ImageKey = "a" };
        newer.Posts.Add(new CampaignPost { CampaignId = newer.Id, PostId = post.Id, Post = post });
        Assert.Equal(newer, CampaignRules.FindWinner([older, newer], At(8)));

        newer.AdvancePast(newer.Posts[0]);
        Assert.Equal(CampaignStatus.Completed, CampaignRules.GetStatus(newer, [older, newer], At(8)));
        Assert.Equal(CampaignStatus.Active, CampaignRules.GetStatus(older, [older, newer], At(8)));
        Assert.Equal(older, CampaignRules.FindWinner([older, newer], At(8)));
    }

    [Fact]
    public void O_minuto_final_da_janela_e_inclusivo()
    {
        var campaign = Create(7, 21);

        Assert.Equal(CampaignStatus.Active, CampaignRules.GetStatus(campaign, [], At(21, 0, 59)));
        Assert.Equal(CampaignStatus.OutsideHours, CampaignRules.GetStatus(campaign, [], At(21, 1)));
    }

    [Theory]
    [InlineData(1, 15)]
    [InlineData(3, 17)]
    public void Quem_assume_espera_o_proprio_intervalo(int interval, int expectedHour) =>
        Assert.Equal(At(expectedHour), CampaignRules.FindNextSlot(Create(14, 21, interval), At(14), At(14), At(14, 5)));

    [Fact]
    public void Horario_perdido_sai_quando_o_worker_volta_e_os_seguintes_contam_dali()
    {
        var sent = RunDay([Create(7, 15)], now => now > At(8) && now < At(11, 16));

        Assert.Equal(["07:00", "11:16", "13:16"], sent.Select(s => s.Time));
    }

    [Fact]
    public void Computador_ligado_no_meio_do_dia_publica_na_hora() =>
        Assert.Equal(At(11, 10), CampaignRules.FindNextSlot(Create(6, 22), At(22).AddDays(-1), At(22).AddDays(-1), At(11, 10, 37)));

    [Fact]
    public void Varios_horarios_perdidos_viram_um_envio_so()
    {
        var sent = RunDay([Create(6, 22, interval: 1)], now => now < At(11, 10));

        Assert.Equal(["11:10", "12:10", "13:10"], sent.Select(s => s.Time).Take(3));
    }

    [Fact]
    public void Falha_no_envio_atrasado_nao_repete_na_hora() =>
        Assert.Equal(At(12), CampaignRules.FindNextSlot(Create(6, 22), At(22).AddDays(-1), At(11, 10), At(11, 11)));

    [Fact]
    public void Atraso_de_ate_15_minutos_mantem_o_horario_planejado() =>
        Assert.Equal(At(9), CampaignRules.FindNextSlot(Create(7, 15), At(7), At(7), At(9, 15)));

    [Fact]
    public void Falha_nao_repete_o_horario_nem_empurra_os_seguintes() =>
        Assert.Equal(At(11), CampaignRules.FindNextSlot(Create(7, 15), lastPublished: At(7), lastAttempt: At(9), At(9, 1)));

    [Fact]
    public void Nao_ha_disparo_depois_do_fim_da_janela() =>
        Assert.Null(CampaignRules.FindNextSlot(Create(7, 14), At(13), At(13), At(13, 30)));

    [Fact]
    public void Substitui_so_as_mais_antigas_que_coincidem()
    {
        var older = Create(7, 14);
        var apart = Create(20, 22);
        var campaign = Create(14, 18);
        var newer = Create(7, 22);

        Assert.Equal([older], CampaignRules.FindReplaced(campaign, [older, apart, campaign, newer], Day));
        campaign.IsEnabled = false;
        Assert.Empty(CampaignRules.FindReplaced(campaign, [older], Day));
    }

    [Fact]
    public void A_virada_do_dia_segue_o_fuso_da_loja() =>
        Assert.Equal(new DateTime(2026, 12, 10, 22, 0, 0), StoreClock.ToLocal(new DateTime(2026, 12, 11, 1, 0, 0, DateTimeKind.Utc)));
}
