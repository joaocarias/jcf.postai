using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Core.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<User, IdentityRole<Guid>, Guid>(options), IDataProtectionKeyContext
{
    public DbSet<SocialProfile> SocialProfiles => Set<SocialProfile>();
    public DbSet<Post> Posts => Set<Post>();
    public DbSet<Campaign> Campaigns => Set<Campaign>();
    public DbSet<CampaignPost> CampaignPosts => Set<CampaignPost>();
    public DbSet<Publication> Publications => Set<Publication>();
    public DbSet<PublishingSettings> PublishingSettings => Set<PublishingSettings>();
    public DbSet<AccessCapture> AccessCaptures => Set<AccessCapture>();

    // Chaves que cifram o cookie de login; no banco, as sessões sobrevivem à troca do container.
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(user =>
        {
            user.ToTable("Users");
            user.Property(u => u.Name).HasMaxLength(100);
            user.Property(u => u.InstagramEnabled).HasDefaultValue(true);
            user.Property(u => u.PinterestEnabled).HasDefaultValue(false);
            user.HasIndex(u => u.NormalizedEmail).HasDatabaseName("EmailIndex").IsUnique();
        });
        modelBuilder.Entity<SocialProfile>(profile =>
        {
            profile.Property(p => p.Username).HasMaxLength(30);
            profile.Property(p => p.Name).HasMaxLength(100);
            profile.Property(p => p.Description).HasMaxLength(1000);
            profile.Property(p => p.AccountId).HasMaxLength(50);
            profile.Property(p => p.Network).HasConversion<string>().HasMaxLength(20);
            profile.HasIndex(p => new { p.UserId, p.Network, p.Username }).IsUnique();
            profile.HasOne<User>().WithMany().HasForeignKey(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
        });
        modelBuilder.Entity<Post>(post =>
        {
            post.Property(p => p.Network).HasConversion<string>().HasMaxLength(20);
            post.Property(p => p.Name).HasMaxLength(100);
            post.Property(p => p.ImageKey).HasMaxLength(200);
            // Limites do Pinterest.
            post.Property(p => p.Description).HasMaxLength(800);
            post.Property(p => p.Link).HasMaxLength(2048);
            post.Property(p => p.AltText).HasMaxLength(500);
            post.HasOne<User>().WithMany().HasForeignKey(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
        });
        modelBuilder.Entity<Campaign>(campaign =>
        {
            campaign.ToTable(table =>
            {
                table.HasCheckConstraint("CK_Campaigns_IntervalHours", "\"IntervalHours\" BETWEEN 1 AND 10");
                table.HasCheckConstraint("CK_Campaigns_Dates", "\"EndDate\" >= \"StartDate\"");
                table.HasCheckConstraint("CK_Campaigns_Times", "\"EndTime\" > \"StartTime\"");
            });
            campaign.Property(c => c.Name).HasMaxLength(100);
            campaign.Property(c => c.BoardId).HasMaxLength(50);
            campaign.Property(c => c.BoardName).HasMaxLength(200);
            campaign.HasOne(c => c.Profile).WithMany().HasForeignKey(c => c.ProfileId).OnDelete(DeleteBehavior.Cascade);
            campaign.HasMany(c => c.Posts).WithOne().HasForeignKey(s => s.CampaignId).OnDelete(DeleteBehavior.Cascade);
        });
        modelBuilder.Entity<CampaignPost>(item =>
        {
            item.HasKey(s => new { s.CampaignId, s.PostId });
            item.HasOne(s => s.Post).WithMany().HasForeignKey(s => s.PostId).OnDelete(DeleteBehavior.Cascade);
        });
        modelBuilder.Entity<Publication>(publication =>
        {
            publication.Property(p => p.CampaignName).HasMaxLength(100);
            publication.Property(p => p.PostName).HasMaxLength(100);
            publication.Property(p => p.Error).HasMaxLength(1000);
            publication.Property(p => p.ExternalId).HasMaxLength(50);
            publication.Property(p => p.Status).HasConversion<string>().HasMaxLength(20);
            // Impede que o mesmo horário seja publicado duas vezes. Envios avulsos têm PlannedAt nulo e não colidem.
            publication.HasIndex(p => new { p.ProfileId, p.PlannedAt }).IsUnique();
            publication.HasIndex(p => new { p.ProfileId, p.StartedAt });
            publication.HasOne(p => p.Profile).WithMany().HasForeignKey(p => p.ProfileId).OnDelete(DeleteBehavior.Cascade);
            publication.HasOne<Campaign>().WithMany().HasForeignKey(p => p.CampaignId).OnDelete(DeleteBehavior.SetNull);
            publication.HasOne<Post>().WithMany().HasForeignKey(p => p.PostId).OnDelete(DeleteBehavior.SetNull);
        });
        modelBuilder.Entity<PublishingSettings>(settings =>
        {
            settings.Property(s => s.Id).ValueGeneratedNever();
            settings.HasData(new PublishingSettings());
        });
        modelBuilder.Entity<AccessCapture>(capture =>
        {
            capture.Property(c => c.Ip).HasMaxLength(45);
            capture.Property(c => c.DeviceType).HasMaxLength(50);
            capture.Property(c => c.UserAgent).HasMaxLength(500);
            capture.Property(c => c.PhotoKey).HasMaxLength(200);
            capture.Property(c => c.ScreenshotKey).HasMaxLength(200);
            capture.HasIndex(c => c.CreatedAt);
        });
        modelBuilder.Entity<IdentityRole<Guid>>(role =>
        {
            role.ToTable("Roles");
            role.HasData(new IdentityRole<Guid>
            {
                Id = new Guid("0193a000-0000-7000-8000-000000000001"),
                Name = RoleNames.Admin,
                NormalizedName = RoleNames.Admin.ToUpperInvariant(),
                ConcurrencyStamp = "0193a000-0000-7000-8000-000000000001",
            });
        });
        modelBuilder.Entity<IdentityUserRole<Guid>>().ToTable("UserRoles");
        modelBuilder.Entity<IdentityUserClaim<Guid>>().ToTable("UserClaims");
        modelBuilder.Entity<IdentityUserLogin<Guid>>().ToTable("UserLogins");
        modelBuilder.Entity<IdentityUserToken<Guid>>().ToTable("UserTokens");
        modelBuilder.Entity<IdentityRoleClaim<Guid>>().ToTable("RoleClaims");
    }
}
