using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Jcf.PostAI.Api.Auth;
using Jcf.PostAI.Api.Posts;
using Jcf.PostAI.Core.Data;
using Jcf.PostAI.Core.Storage;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Api.Pinterest;

public record CreatedPinResponse(Guid Id);

/// <summary>Cadastra um pin completo, pela tela ou por outro programa. Não publica: ele sai por uma campanha.</summary>
public static class PinCreationEndpoints
{
    private const int MaxCampaignPosts = 200;

    public static void MapPinCreationEndpoints(this IEndpointRouteBuilder app)
    {
        // Sem token antifalsificação: o cookie de sessão é SameSite=Strict e não acompanha envios de outros sites.
        app.MapPost("/api/pinterest/pins", CreateAsync).WithTags("Pinterest").RequireAuthorization().DisableAntiforgery();

        app.MapPost("/api/integrations/pins", CreateAsync)
            .RequireAuthorization(PinIntegrationAuth.Policy)
            // A chave vai no cabeçalho, que outro site não consegue enviar.
            .DisableAntiforgery()
            // O login do Swagger não serve aqui; o uso está no README.
            .ExcludeFromDescription();
    }

    /// <param name="campaign">Nome da campanha do Pinterest que recebe o pin no fim da lista; vazio só cadastra.</param>
    private static async Task<Results<Created<CreatedPinResponse>, ValidationProblem, ProblemHttpResult>> CreateAsync(
        IFormFile? image,
        [FromForm, MaxLength(PinFields.TitleLength, ErrorMessage = PinFields.TitleTooLong)] string? title,
        [FromForm, MaxLength(PinFields.LinkLength, ErrorMessage = PinFields.LinkTooLong)] string? link,
        [FromForm, MaxLength(PinFields.DescriptionLength, ErrorMessage = PinFields.DescriptionTooLong)] string? description,
        [FromForm, MaxLength(PinFields.AltTextLength, ErrorMessage = PinFields.AltTextTooLong)] string? altText,
        [FromForm] string? campaign,
        ClaimsPrincipal principal,
        AppDbContext db,
        MediaStorage storage,
        ILogger<Post> logger)
    {
        // Verificados aqui porque, com [Required], a falta de um campo do formulário responde 400 sem dizer qual.
        if (image is null)
        {
            return PostEndpoints.Invalid("image", "Envie a imagem.");
        }
        if (string.IsNullOrWhiteSpace(title))
        {
            return PostEndpoints.Invalid("title", "Informe o título.");
        }
        if (string.IsNullOrWhiteSpace(link))
        {
            return PostEndpoints.Invalid("link", "Informe o link.");
        }
        if (await JpegUpload.FindProblemAsync(image) is { } imageProblem)
        {
            return PostEndpoints.Invalid("image", imageProblem);
        }
        if (PinFields.FindLinkProblem(link) is { } linkProblem)
        {
            return PostEndpoints.Invalid("link", linkProblem);
        }

        var post = new Post
        {
            UserId = principal.GetUserId(),
            Network = Network.Pinterest,
            Name = title.Trim(),
            Description = description?.Trim() ?? "",
            Link = link.Trim(),
            AltText = altText?.Trim() ?? "",
            ImageKey = PostEndpoints.NewKey(),
        };
        // Quem repete o pedido depois de uma falha de rede não pode criar dois pins iguais, que são permanentes.
        if (await db.Posts.AnyAsync(p => p.UserId == post.UserId && p.Network == post.Network && p.Name == post.Name && p.Link == post.Link))
        {
            return TypedResults.Problem("Já existe um pin com este título e este link.", statusCode: StatusCodes.Status409Conflict);
        }

        Campaign? target = null;
        if (!string.IsNullOrWhiteSpace(campaign))
        {
            var name = campaign.Trim().ToLowerInvariant();
            var found = await db.Campaigns
                .Include(c => c.Posts)
                .Where(c => c.Profile.UserId == post.UserId && c.Profile.Network == post.Network && c.Name.ToLower() == name)
                .Take(2)
                .ToListAsync();
            if (found.Count != 1)
            {
                return PostEndpoints.Invalid("campaign", found.Count == 0
                    ? "Não há campanha do Pinterest com este nome."
                    : "Há mais de uma campanha do Pinterest com este nome. Mude o nome de uma delas.");
            }
            target = found[0];
            if (target.Posts.Count >= MaxCampaignPosts)
            {
                return PostEndpoints.Invalid("campaign", $"A campanha já tem {MaxCampaignPosts} pins, o máximo.");
            }
        }

        if (await PostEndpoints.UploadAsync(post.ImageKey, image, storage, logger) is { } failure)
        {
            return failure;
        }
        db.Posts.Add(post);
        target?.SetPosts([.. target.Posts.OrderBy(p => p.Position).Select(p => p.PostId), post.Id]);
        await db.SaveChangesAsync();
        return TypedResults.Created($"/api/pinterest/posts/{post.Id}", new CreatedPinResponse(post.Id));
    }
}
