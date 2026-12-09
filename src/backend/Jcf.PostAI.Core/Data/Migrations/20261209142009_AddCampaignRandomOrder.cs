using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Jcf.PostAI.Core.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddCampaignRandomOrder : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsRandomOrder",
                table: "Campaigns",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsRandomOrder",
                table: "Campaigns");
        }
    }
}
