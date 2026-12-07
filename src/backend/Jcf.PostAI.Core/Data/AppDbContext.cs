using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Jcf.PostAI.Core.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<User, IdentityRole<Guid>, Guid>(options), IDataProtectionKeyContext
{
    public DbSet<InstagramProfile> InstagramProfiles => Set<InstagramProfile>();
    public DbSet<Story> Stories => Set<Story>();
    public DbSet<Campaign> Campaigns => Set<Campaign>();
    public DbSet<CampaignStory> CampaignStories => Set<CampaignStory>();
    public DbSet<Publication> Publications => Set<Publication>();
    public DbSet<PublishingSettings> PublishingSettings => Set<PublishingSettings>();

    // Chaves que cifram o cookie de login; no banco, as sessões sobrevivem à troca do container.
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(user =>
        {
            user.ToTable("Users");
            user.Property(u => u.Name).HasMaxLength(100);
            user.HasIndex(u => u.NormalizedEmail).HasDatabaseName("EmailIndex").IsUnique();
        });
        modelBuilder.Entity<InstagramProfile>(profile =>
        {
            profile.Property(p => p.Username).HasMaxLength(30);
            profile.Property(p => p.Name).HasMaxLength(100);
            profile.Property(p => p.Description).HasMaxLength(1000);
            profile.Property(p => p.InstagramUserId).HasMaxLength(50);
            profile.HasIndex(p => new { p.UserId, p.Username }).IsUnique();
            profile.HasOne<User>().WithMany().HasForeignKey(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
        });
        modelBuilder.Entity<Story>(story =>
        {
            story.Property(s => s.Name).HasMaxLength(100);
            story.Property(s => s.ImageKey).HasMaxLength(200);
            story.HasOne<User>().WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Cascade);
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
            campaign.HasOne(c => c.Profile).WithMany().HasForeignKey(c => c.ProfileId).OnDelete(DeleteBehavior.Cascade);
            campaign.HasMany(c => c.Stories).WithOne().HasForeignKey(s => s.CampaignId).OnDelete(DeleteBehavior.Cascade);
        });
        modelBuilder.Entity<CampaignStory>(item =>
        {
            item.HasKey(s => new { s.CampaignId, s.StoryId });
            item.HasOne(s => s.Story).WithMany().HasForeignKey(s => s.StoryId).OnDelete(DeleteBehavior.Cascade);
        });
        modelBuilder.Entity<Publication>(publication =>
        {
            publication.Property(p => p.CampaignName).HasMaxLength(100);
            publication.Property(p => p.StoryName).HasMaxLength(100);
            publication.Property(p => p.Error).HasMaxLength(1000);
            publication.Property(p => p.Status).HasConversion<string>().HasMaxLength(20);
            // Impede que o mesmo horário seja publicado duas vezes. Envios avulsos têm PlannedAt nulo e não colidem.
            publication.HasIndex(p => new { p.ProfileId, p.PlannedAt }).IsUnique();
            publication.HasIndex(p => new { p.ProfileId, p.StartedAt });
            publication.HasOne(p => p.Profile).WithMany().HasForeignKey(p => p.ProfileId).OnDelete(DeleteBehavior.Cascade);
            publication.HasOne<Campaign>().WithMany().HasForeignKey(p => p.CampaignId).OnDelete(DeleteBehavior.SetNull);
            publication.HasOne<Story>().WithMany().HasForeignKey(p => p.StoryId).OnDelete(DeleteBehavior.SetNull);
        });
        modelBuilder.Entity<PublishingSettings>(settings =>
        {
            settings.Property(s => s.Id).ValueGeneratedNever();
            settings.HasData(new PublishingSettings());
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
