using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Jcf.PostAI.Core.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddInstagramConnection : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<byte[]>(
                name: "EncryptedToken",
                table: "InstagramProfiles",
                type: "bytea",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "InstagramUserId",
                table: "InstagramProfiles",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "TokenUpdatedAt",
                table: "InstagramProfiles",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "EncryptedToken",
                table: "InstagramProfiles");

            migrationBuilder.DropColumn(
                name: "InstagramUserId",
                table: "InstagramProfiles");

            migrationBuilder.DropColumn(
                name: "TokenUpdatedAt",
                table: "InstagramProfiles");
        }
    }
}
