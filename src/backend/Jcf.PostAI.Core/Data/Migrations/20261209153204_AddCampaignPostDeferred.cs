using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Jcf.PostAI.Core.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddCampaignPostDeferred : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsDeferred",
                table: "CampaignPosts",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsDeferred",
                table: "CampaignPosts");
        }
    }
}
