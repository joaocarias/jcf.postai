using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Jcf.PostAI.Core.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddPinterest : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // O EF geraria DROP e CREATE; renomear mantém os perfis, stories e campanhas que já existem.
            migrationBuilder.RenameTable(name: "InstagramProfiles", newName: "SocialProfiles");
            migrationBuilder.RenameTable(name: "Stories", newName: "Posts");
            migrationBuilder.RenameTable(name: "CampaignStories", newName: "CampaignPosts");
            migrationBuilder.RenameColumn(name: "InstagramUserId", table: "SocialProfiles", newName: "AccountId");
            migrationBuilder.RenameColumn(name: "StoryId", table: "CampaignPosts", newName: "PostId");
            migrationBuilder.RenameColumn(name: "StoryId", table: "Publications", newName: "PostId");
            migrationBuilder.RenameColumn(name: "StoryName", table: "Publications", newName: "PostName");
            migrationBuilder.RenameIndex(name: "IX_CampaignStories_StoryId", table: "CampaignPosts", newName: "IX_CampaignPosts_PostId");
            migrationBuilder.RenameIndex(name: "IX_Publications_StoryId", table: "Publications", newName: "IX_Publications_PostId");
            migrationBuilder.RenameIndex(name: "IX_Stories_UserId", table: "Posts", newName: "IX_Posts_UserId");
            migrationBuilder.Sql("""ALTER TABLE "SocialProfiles" RENAME CONSTRAINT "PK_InstagramProfiles" TO "PK_SocialProfiles";""");
            migrationBuilder.Sql("""ALTER TABLE "SocialProfiles" RENAME CONSTRAINT "FK_InstagramProfiles_Users_UserId" TO "FK_SocialProfiles_Users_UserId";""");
            migrationBuilder.Sql("""ALTER TABLE "Posts" RENAME CONSTRAINT "PK_Stories" TO "PK_Posts";""");
            migrationBuilder.Sql("""ALTER TABLE "Posts" RENAME CONSTRAINT "FK_Stories_Users_UserId" TO "FK_Posts_Users_UserId";""");
            migrationBuilder.Sql("""ALTER TABLE "CampaignPosts" RENAME CONSTRAINT "PK_CampaignStories" TO "PK_CampaignPosts";""");
            migrationBuilder.Sql("""ALTER TABLE "CampaignPosts" RENAME CONSTRAINT "FK_CampaignStories_Campaigns_CampaignId" TO "FK_CampaignPosts_Campaigns_CampaignId";""");
            migrationBuilder.Sql("""ALTER TABLE "CampaignPosts" RENAME CONSTRAINT "FK_CampaignStories_Stories_StoryId" TO "FK_CampaignPosts_Posts_PostId";""");
            migrationBuilder.Sql("""ALTER TABLE "Campaigns" RENAME CONSTRAINT "FK_Campaigns_InstagramProfiles_ProfileId" TO "FK_Campaigns_SocialProfiles_ProfileId";""");
            migrationBuilder.Sql("""ALTER TABLE "Publications" RENAME CONSTRAINT "FK_Publications_InstagramProfiles_ProfileId" TO "FK_Publications_SocialProfiles_ProfileId";""");
            migrationBuilder.Sql("""ALTER TABLE "Publications" RENAME CONSTRAINT "FK_Publications_Stories_StoryId" TO "FK_Publications_Posts_PostId";""");

            // Tudo o que já existe é do Instagram, onde a lista sempre recomeça.
            migrationBuilder.AddColumn<string>(name: "Network", table: "SocialProfiles", type: "character varying(20)", maxLength: 20, nullable: false, defaultValue: "Instagram");
            migrationBuilder.AddColumn<byte[]>(name: "EncryptedRefreshToken", table: "SocialProfiles", type: "bytea", nullable: true);
            migrationBuilder.AddColumn<string>(name: "Network", table: "Posts", type: "character varying(20)", maxLength: 20, nullable: false, defaultValue: "Instagram");
            migrationBuilder.AddColumn<string>(name: "Description", table: "Posts", type: "character varying(800)", maxLength: 800, nullable: false, defaultValue: "");
            migrationBuilder.AddColumn<string>(name: "Link", table: "Posts", type: "character varying(2048)", maxLength: 2048, nullable: false, defaultValue: "");
            migrationBuilder.AddColumn<string>(name: "AltText", table: "Posts", type: "character varying(500)", maxLength: 500, nullable: false, defaultValue: "");
            migrationBuilder.AddColumn<bool>(name: "IsDone", table: "CampaignPosts", type: "boolean", nullable: false, defaultValue: false);
            migrationBuilder.AddColumn<string>(name: "BoardId", table: "Campaigns", type: "character varying(50)", maxLength: 50, nullable: true);
            migrationBuilder.AddColumn<string>(name: "BoardName", table: "Campaigns", type: "character varying(200)", maxLength: 200, nullable: true);
            migrationBuilder.AddColumn<bool>(name: "RepeatsPosts", table: "Campaigns", type: "boolean", nullable: false, defaultValue: true);
            migrationBuilder.AddColumn<string>(name: "ExternalId", table: "Publications", type: "character varying(50)", maxLength: 50, nullable: true);

            migrationBuilder.DropIndex(name: "IX_InstagramProfiles_UserId_Username", table: "SocialProfiles");
            migrationBuilder.CreateIndex(
                name: "IX_SocialProfiles_UserId_Network_Username",
                table: "SocialProfiles",
                columns: new[] { "UserId", "Network", "Username" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Sem a coluna da rede, os dados do Pinterest virariam dados do Instagram.
            migrationBuilder.Sql("""DELETE FROM "SocialProfiles" WHERE "Network" = 'Pinterest';""");
            migrationBuilder.Sql("""DELETE FROM "Posts" WHERE "Network" = 'Pinterest';""");

            migrationBuilder.DropIndex(name: "IX_SocialProfiles_UserId_Network_Username", table: "SocialProfiles");
            migrationBuilder.DropColumn(name: "Network", table: "SocialProfiles");
            migrationBuilder.DropColumn(name: "EncryptedRefreshToken", table: "SocialProfiles");
            migrationBuilder.DropColumn(name: "Network", table: "Posts");
            migrationBuilder.DropColumn(name: "Description", table: "Posts");
            migrationBuilder.DropColumn(name: "Link", table: "Posts");
            migrationBuilder.DropColumn(name: "AltText", table: "Posts");
            migrationBuilder.DropColumn(name: "IsDone", table: "CampaignPosts");
            migrationBuilder.DropColumn(name: "BoardId", table: "Campaigns");
            migrationBuilder.DropColumn(name: "BoardName", table: "Campaigns");
            migrationBuilder.DropColumn(name: "RepeatsPosts", table: "Campaigns");
            migrationBuilder.DropColumn(name: "ExternalId", table: "Publications");

            migrationBuilder.Sql("""ALTER TABLE "SocialProfiles" RENAME CONSTRAINT "PK_SocialProfiles" TO "PK_InstagramProfiles";""");
            migrationBuilder.Sql("""ALTER TABLE "SocialProfiles" RENAME CONSTRAINT "FK_SocialProfiles_Users_UserId" TO "FK_InstagramProfiles_Users_UserId";""");
            migrationBuilder.Sql("""ALTER TABLE "Posts" RENAME CONSTRAINT "PK_Posts" TO "PK_Stories";""");
            migrationBuilder.Sql("""ALTER TABLE "Posts" RENAME CONSTRAINT "FK_Posts_Users_UserId" TO "FK_Stories_Users_UserId";""");
            migrationBuilder.Sql("""ALTER TABLE "CampaignPosts" RENAME CONSTRAINT "PK_CampaignPosts" TO "PK_CampaignStories";""");
            migrationBuilder.Sql("""ALTER TABLE "CampaignPosts" RENAME CONSTRAINT "FK_CampaignPosts_Campaigns_CampaignId" TO "FK_CampaignStories_Campaigns_CampaignId";""");
            migrationBuilder.Sql("""ALTER TABLE "CampaignPosts" RENAME CONSTRAINT "FK_CampaignPosts_Posts_PostId" TO "FK_CampaignStories_Stories_StoryId";""");
            migrationBuilder.Sql("""ALTER TABLE "Campaigns" RENAME CONSTRAINT "FK_Campaigns_SocialProfiles_ProfileId" TO "FK_Campaigns_InstagramProfiles_ProfileId";""");
            migrationBuilder.Sql("""ALTER TABLE "Publications" RENAME CONSTRAINT "FK_Publications_SocialProfiles_ProfileId" TO "FK_Publications_InstagramProfiles_ProfileId";""");
            migrationBuilder.Sql("""ALTER TABLE "Publications" RENAME CONSTRAINT "FK_Publications_Posts_PostId" TO "FK_Publications_Stories_StoryId";""");
            migrationBuilder.RenameIndex(name: "IX_CampaignPosts_PostId", table: "CampaignPosts", newName: "IX_CampaignStories_StoryId");
            migrationBuilder.RenameIndex(name: "IX_Publications_PostId", table: "Publications", newName: "IX_Publications_StoryId");
            migrationBuilder.RenameIndex(name: "IX_Posts_UserId", table: "Posts", newName: "IX_Stories_UserId");
            migrationBuilder.RenameColumn(name: "AccountId", table: "SocialProfiles", newName: "InstagramUserId");
            migrationBuilder.RenameColumn(name: "PostId", table: "CampaignPosts", newName: "StoryId");
            migrationBuilder.RenameColumn(name: "PostId", table: "Publications", newName: "StoryId");
            migrationBuilder.RenameColumn(name: "PostName", table: "Publications", newName: "StoryName");
            migrationBuilder.RenameTable(name: "SocialProfiles", newName: "InstagramProfiles");
            migrationBuilder.RenameTable(name: "Posts", newName: "Stories");
            migrationBuilder.RenameTable(name: "CampaignPosts", newName: "CampaignStories");
            migrationBuilder.CreateIndex(
                name: "IX_InstagramProfiles_UserId_Username",
                table: "InstagramProfiles",
                columns: new[] { "UserId", "Username" },
                unique: true);
        }
    }
}
