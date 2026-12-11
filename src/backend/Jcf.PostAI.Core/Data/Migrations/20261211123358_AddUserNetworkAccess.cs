using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Jcf.PostAI.Core.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddUserNetworkAccess : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "InstagramEnabled",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "PinterestEnabled",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "InstagramEnabled",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "PinterestEnabled",
                table: "Users");
        }
    }
}
