using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddMultiCompanyIsolationAndFinanceConnector : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_PayRollRuns_Year_Month",
                table: "PayRollRuns");

            migrationBuilder.DropIndex(
                name: "IX_Grades_Name",
                table: "Grades");

            migrationBuilder.DropIndex(
                name: "IX_Employees_CNIC",
                table: "Employees");

            migrationBuilder.DropIndex(
                name: "IX_Employees_EmployeeCode",
                table: "Employees");

            migrationBuilder.DropIndex(
                name: "IX_Designations_Name",
                table: "Designations");

            migrationBuilder.AddColumn<int>(
                name: "CompanyId",
                table: "Users",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpDisbursementRef",
                table: "Settlements",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpPaymentReference",
                table: "Settlements",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpSyncStatus",
                table: "Settlements",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpVoucherNumber",
                table: "Settlements",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CompanyId",
                table: "PayRollRuns",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpDisbursementRef",
                table: "PayRollRuns",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpPaymentReference",
                table: "PayRollRuns",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpSyncStatus",
                table: "PayRollRuns",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpVoucherNumber",
                table: "PayRollRuns",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpDisbursementRef",
                table: "Loans",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpPaymentReference",
                table: "Loans",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpSyncStatus",
                table: "Loans",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpVoucherNumber",
                table: "Loans",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CompanyId",
                table: "Grades",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CompanyId",
                table: "Employees",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ExternalEmployeeKey",
                table: "Employees",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CompanyId",
                table: "Designations",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Currency",
                table: "Companies",
                type: "nvarchar(8)",
                maxLength: 8,
                nullable: false,
                defaultValue: "PKR");

            migrationBuilder.AddColumn<string>(
                name: "ExternalProduct",
                table: "Companies",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ExternalTenantId",
                table: "Companies",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpDisbursementRef",
                table: "Advances",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpPaymentReference",
                table: "Advances",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpSyncStatus",
                table: "Advances",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErpVoucherNumber",
                table: "Advances",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "FinanceSyncEvents",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CompanyId = table.Column<int>(type: "int", nullable: false),
                    IntegrationConnectionId = table.Column<int>(type: "int", nullable: true),
                    IdempotencyKey = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    EventType = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    SourceEntityType = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    SourceEntityId = table.Column<int>(type: "int", nullable: false),
                    ReferenceCode = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    Currency = table.Column<string>(type: "nvarchar(8)", maxLength: 8, nullable: false),
                    GrossAmount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    NetDisbursementAmount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    StatutoryLiabilitiesAmount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    RecoveriesAmount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    PayloadJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    SyncStatus = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    ExternalVoucherNumber = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: true),
                    ExternalDisbursementRef = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: true),
                    ExternalPaymentStatus = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                    ExternalChequeOrBankRef = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    SyncedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DisbursedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    AttemptCount = table.Column<int>(type: "int", nullable: false),
                    LastError = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    UpdatedBy = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false),
                    DeletedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeletedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FinanceSyncEvents", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "IntegrationConnections",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CompanyId = table.Column<int>(type: "int", nullable: false),
                    TargetProduct = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    ExternalTenantId = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    ExternalCompanyName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    BaseApiUrl = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    WebhookEndpointPath = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    ReturnPortalUrl = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    SharedSecret = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    IsEnabled = table.Column<bool>(type: "bit", nullable: false),
                    AutoPushFinances = table.Column<bool>(type: "bit", nullable: false),
                    LastConnectedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastSyncAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastSyncStatus = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: true),
                    LastSyncError = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    UpdatedBy = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false),
                    DeletedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeletedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IntegrationConnections", x => x.Id);
                    table.ForeignKey(
                        name: "FK_IntegrationConnections_Companies_CompanyId",
                        column: x => x.CompanyId,
                        principalTable: "Companies",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            // Backfill company ownership for pre-existing (single-company) data. Idempotent; the new unique indexes
            // stay valid because the old indexes were global (stricter) before this migration.
            migrationBuilder.Sql(@"INSERT INTO Companies (Name, IsActive, Currency, CreatedAt, UpdatedAt, CreatedBy, UpdatedBy, IsDeleted)
SELECT 'Enterprise Default Company', 1, 'PKR', SYSUTCDATETIME(), SYSUTCDATETIME(), 'migration', 'migration', 0
WHERE NOT EXISTS (SELECT 1 FROM Companies WHERE IsDeleted = 0)");
            migrationBuilder.Sql(@"UPDATE e SET e.CompanyId = d.CompanyId FROM Employees e INNER JOIN Departments d ON d.Id = e.DepartmentId WHERE e.CompanyId IS NULL");
            migrationBuilder.Sql(@"UPDATE PayRollRuns SET CompanyId = (SELECT MIN(Id) FROM Companies WHERE IsDeleted = 0) WHERE CompanyId IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Users_CompanyId",
                table: "Users",
                column: "CompanyId");

            migrationBuilder.CreateIndex(
                name: "IX_PayRollRuns_CompanyId_Year_Month",
                table: "PayRollRuns",
                columns: new[] { "CompanyId", "Year", "Month" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_Grades_CompanyId_Name",
                table: "Grades",
                columns: new[] { "CompanyId", "Name" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_CompanyId_CNIC",
                table: "Employees",
                columns: new[] { "CompanyId", "CNIC" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_CompanyId_EmployeeCode",
                table: "Employees",
                columns: new[] { "CompanyId", "EmployeeCode" },
                unique: true,
                filter: "[EmployeeCode] <> '' AND [IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_CompanyId_ExternalEmployeeKey",
                table: "Employees",
                columns: new[] { "CompanyId", "ExternalEmployeeKey" },
                filter: "[ExternalEmployeeKey] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Designations_CompanyId_Name",
                table: "Designations",
                columns: new[] { "CompanyId", "Name" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_Companies_ExternalProduct_ExternalTenantId",
                table: "Companies",
                columns: new[] { "ExternalProduct", "ExternalTenantId" },
                unique: true,
                filter: "[ExternalProduct] IS NOT NULL AND [ExternalTenantId] IS NOT NULL AND [IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_FinanceSyncEvents_CompanyId_SyncStatus",
                table: "FinanceSyncEvents",
                columns: new[] { "CompanyId", "SyncStatus" });

            migrationBuilder.CreateIndex(
                name: "IX_FinanceSyncEvents_IdempotencyKey",
                table: "FinanceSyncEvents",
                column: "IdempotencyKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_IntegrationConnections_CompanyId",
                table: "IntegrationConnections",
                column: "CompanyId");

            migrationBuilder.CreateIndex(
                name: "IX_IntegrationConnections_TargetProduct_ExternalTenantId",
                table: "IntegrationConnections",
                columns: new[] { "TargetProduct", "ExternalTenantId" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.AddForeignKey(
                name: "FK_Employees_Companies_CompanyId",
                table: "Employees",
                column: "CompanyId",
                principalTable: "Companies",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_PayRollRuns_Companies_CompanyId",
                table: "PayRollRuns",
                column: "CompanyId",
                principalTable: "Companies",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Users_Companies_CompanyId",
                table: "Users",
                column: "CompanyId",
                principalTable: "Companies",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Employees_Companies_CompanyId",
                table: "Employees");

            migrationBuilder.DropForeignKey(
                name: "FK_PayRollRuns_Companies_CompanyId",
                table: "PayRollRuns");

            migrationBuilder.DropForeignKey(
                name: "FK_Users_Companies_CompanyId",
                table: "Users");

            migrationBuilder.DropTable(
                name: "FinanceSyncEvents");

            migrationBuilder.DropTable(
                name: "IntegrationConnections");

            migrationBuilder.DropIndex(
                name: "IX_Users_CompanyId",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_PayRollRuns_CompanyId_Year_Month",
                table: "PayRollRuns");

            migrationBuilder.DropIndex(
                name: "IX_Grades_CompanyId_Name",
                table: "Grades");

            migrationBuilder.DropIndex(
                name: "IX_Employees_CompanyId_CNIC",
                table: "Employees");

            migrationBuilder.DropIndex(
                name: "IX_Employees_CompanyId_EmployeeCode",
                table: "Employees");

            migrationBuilder.DropIndex(
                name: "IX_Employees_CompanyId_ExternalEmployeeKey",
                table: "Employees");

            migrationBuilder.DropIndex(
                name: "IX_Designations_CompanyId_Name",
                table: "Designations");

            migrationBuilder.DropIndex(
                name: "IX_Companies_ExternalProduct_ExternalTenantId",
                table: "Companies");

            migrationBuilder.DropColumn(
                name: "CompanyId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "ErpDisbursementRef",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "ErpPaymentReference",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "ErpSyncStatus",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "ErpVoucherNumber",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "CompanyId",
                table: "PayRollRuns");

            migrationBuilder.DropColumn(
                name: "ErpDisbursementRef",
                table: "PayRollRuns");

            migrationBuilder.DropColumn(
                name: "ErpPaymentReference",
                table: "PayRollRuns");

            migrationBuilder.DropColumn(
                name: "ErpSyncStatus",
                table: "PayRollRuns");

            migrationBuilder.DropColumn(
                name: "ErpVoucherNumber",
                table: "PayRollRuns");

            migrationBuilder.DropColumn(
                name: "ErpDisbursementRef",
                table: "Loans");

            migrationBuilder.DropColumn(
                name: "ErpPaymentReference",
                table: "Loans");

            migrationBuilder.DropColumn(
                name: "ErpSyncStatus",
                table: "Loans");

            migrationBuilder.DropColumn(
                name: "ErpVoucherNumber",
                table: "Loans");

            migrationBuilder.DropColumn(
                name: "CompanyId",
                table: "Grades");

            migrationBuilder.DropColumn(
                name: "CompanyId",
                table: "Employees");

            migrationBuilder.DropColumn(
                name: "ExternalEmployeeKey",
                table: "Employees");

            migrationBuilder.DropColumn(
                name: "CompanyId",
                table: "Designations");

            migrationBuilder.DropColumn(
                name: "Currency",
                table: "Companies");

            migrationBuilder.DropColumn(
                name: "ExternalProduct",
                table: "Companies");

            migrationBuilder.DropColumn(
                name: "ExternalTenantId",
                table: "Companies");

            migrationBuilder.DropColumn(
                name: "ErpDisbursementRef",
                table: "Advances");

            migrationBuilder.DropColumn(
                name: "ErpPaymentReference",
                table: "Advances");

            migrationBuilder.DropColumn(
                name: "ErpSyncStatus",
                table: "Advances");

            migrationBuilder.DropColumn(
                name: "ErpVoucherNumber",
                table: "Advances");

            migrationBuilder.CreateIndex(
                name: "IX_PayRollRuns_Year_Month",
                table: "PayRollRuns",
                columns: new[] { "Year", "Month" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_Grades_Name",
                table: "Grades",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Employees_CNIC",
                table: "Employees",
                column: "CNIC",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Employees_EmployeeCode",
                table: "Employees",
                column: "EmployeeCode",
                unique: true,
                filter: "[EmployeeCode] <> ''");

            migrationBuilder.CreateIndex(
                name: "IX_Designations_Name",
                table: "Designations",
                column: "Name",
                unique: true);
        }
    }
}
