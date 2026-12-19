using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Part8to20Modules : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_SalaryIncrements_EmployeeId",
                table: "SalaryIncrements");

            migrationBuilder.DropIndex(
                name: "IX_MonthFunds_EmployeeId",
                table: "MonthFunds");

            migrationBuilder.DropIndex(
                name: "IX_MonthDeductions_EmployeeId",
                table: "MonthDeductions");

            migrationBuilder.DropIndex(
                name: "IX_MonthAllowances_EmployeeId",
                table: "MonthAllowances");

            migrationBuilder.DropIndex(
                name: "IX_GradeFunds_GradeId",
                table: "GradeFunds");

            migrationBuilder.DropIndex(
                name: "IX_GradeDeductions_GradeId",
                table: "GradeDeductions");

            migrationBuilder.DropIndex(
                name: "IX_Employees_DepartmentId",
                table: "Employees");

            migrationBuilder.DropIndex(
                name: "IX_EmployeeFunds_EmployeeId",
                table: "EmployeeFunds");

            migrationBuilder.DropIndex(
                name: "IX_EmployeeDeductions_EmployeeId",
                table: "EmployeeDeductions");

            migrationBuilder.DropIndex(
                name: "IX_EmployeeAllowances_EmployeeId",
                table: "EmployeeAllowances");

            migrationBuilder.DropIndex(
                name: "IX_Attendances_EmployeeId",
                table: "Attendances");

            migrationBuilder.CreateSequence<int>(
                name: "EmployeeCodeSeq");

            migrationBuilder.AddColumn<decimal>(
                name: "AdvanceRecovery",
                table: "Settlements",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<bool>(
                name: "IsFinal",
                table: "Settlements",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "LastWorkingDate",
                table: "Settlements",
                type: "datetime2",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<string>(
                name: "Notes",
                table: "Settlements",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "OtherDeductions",
                table: "Settlements",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "PendingSalary",
                table: "Settlements",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<string>(
                name: "SeparationType",
                table: "Settlements",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<decimal>(
                name: "YearsOfService",
                table: "Settlements",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<int>(
                name: "OriginalShiftId",
                table: "RamzanShifts",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "EmployeeCount",
                table: "PayRollRuns",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "FinalizedAt",
                table: "PayRollRuns",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FinalizedBy",
                table: "PayRollRuns",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "TotalGross",
                table: "PayRollRuns",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "TotalNet",
                table: "PayRollRuns",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<string>(
                name: "BreakdownJson",
                table: "PayRollDetails",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "LateDays",
                table: "PayRollDetails",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Locations",
                type: "bit",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsWaived",
                table: "LoanInstallments",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsPaid",
                table: "LeaveEncashes",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "PayrollRunId",
                table: "LeaveEncashes",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "EmployeeStatuses",
                type: "bit",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AlterColumn<string>(
                name: "EmployeeCode",
                table: "Employees",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AddColumn<string>(
                name: "EmergencyContactName",
                table: "Employees",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EmergencyContactPhone",
                table: "Employees",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MaritalStatus",
                table: "Employees",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ActionedAt",
                table: "EmployeeLeaves",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HalfDaySession",
                table: "EmployeeLeaves",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsHalfDay",
                table: "EmployeeLeaves",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "RejectionReason",
                table: "EmployeeLeaves",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "LateMinutes",
                table: "Attendances",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "Remarks",
                table: "Attendances",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Reason",
                table: "Advances",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RejectionReason",
                table: "Advances",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "AdvanceRules",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MinServiceMonths = table.Column<int>(type: "int", nullable: false),
                    MaxAdvancesPerYear = table.Column<int>(type: "int", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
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
                    table.PrimaryKey("PK_AdvanceRules", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "EmployeeDocuments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EmployeeId = table.Column<int>(type: "int", nullable: false),
                    DocumentType = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    FileName = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    StoredPath = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    ContentType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SizeBytes = table.Column<long>(type: "bigint", nullable: false),
                    ExpiryDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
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
                    table.PrimaryKey("PK_EmployeeDocuments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EmployeeDocuments_Employees_EmployeeId",
                        column: x => x.EmployeeId,
                        principalTable: "Employees",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "EmployeeReferences",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EmployeeId = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Relationship = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Organization = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    Designation = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Phone = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    Email = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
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
                    table.PrimaryKey("PK_EmployeeReferences", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EmployeeReferences_Employees_EmployeeId",
                        column: x => x.EmployeeId,
                        principalTable: "Employees",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "GradeAdvances",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    GradeId = table.Column<int>(type: "int", nullable: false),
                    MaxAmount = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    MaxPercentOfBasic = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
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
                    table.PrimaryKey("PK_GradeAdvances", x => x.Id);
                    table.ForeignKey(
                        name: "FK_GradeAdvances_Grades_GradeId",
                        column: x => x.GradeId,
                        principalTable: "Grades",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "HierarchyPrivileges",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EmployeeId = table.Column<int>(type: "int", nullable: false),
                    CanApproveLeave = table.Column<bool>(type: "bit", nullable: false),
                    CanApproveAdvance = table.Column<bool>(type: "bit", nullable: false),
                    CanApproveLoan = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    UpdatedBy = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HierarchyPrivileges", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HierarchyPrivileges_Employees_EmployeeId",
                        column: x => x.EmployeeId,
                        principalTable: "Employees",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Notifications",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Message = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    Type = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    Link = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    IsRead = table.Column<bool>(type: "bit", nullable: false),
                    ReadAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    UpdatedBy = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Notifications", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SalaryIncrements_EmployeeId_EffectiveDate",
                table: "SalaryIncrements",
                columns: new[] { "EmployeeId", "EffectiveDate" });

            migrationBuilder.CreateIndex(
                name: "IX_PublicHolidays_Date",
                table: "PublicHolidays",
                column: "Date");

            migrationBuilder.CreateIndex(
                name: "IX_PayRollRuns_Year_Month",
                table: "PayRollRuns",
                columns: new[] { "Year", "Month" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_MonthFunds_EmployeeId_Month",
                table: "MonthFunds",
                columns: new[] { "EmployeeId", "Month" });

            migrationBuilder.CreateIndex(
                name: "IX_MonthDeductions_EmployeeId_Month",
                table: "MonthDeductions",
                columns: new[] { "EmployeeId", "Month" });

            migrationBuilder.CreateIndex(
                name: "IX_MonthAllowances_EmployeeId_Month",
                table: "MonthAllowances",
                columns: new[] { "EmployeeId", "Month" });

            migrationBuilder.CreateIndex(
                name: "IX_GradeLeaves_GradeId_LeaveTypeId",
                table: "GradeLeaves",
                columns: new[] { "GradeId", "LeaveTypeId" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_GradeFunds_GradeId_FundId",
                table: "GradeFunds",
                columns: new[] { "GradeId", "FundId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GradeDeductions_GradeId_DeductionId",
                table: "GradeDeductions",
                columns: new[] { "GradeId", "DeductionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Employees_DepartmentId_EmployeeStatusId",
                table: "Employees",
                columns: new[] { "DepartmentId", "EmployeeStatusId" });

            migrationBuilder.CreateIndex(
                name: "IX_Employees_EmployeeCode",
                table: "Employees",
                column: "EmployeeCode",
                unique: true,
                filter: "[EmployeeCode] <> ''");

            migrationBuilder.CreateIndex(
                name: "IX_EmployeeFunds_EmployeeId_FundId",
                table: "EmployeeFunds",
                columns: new[] { "EmployeeId", "FundId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_EmployeeDeductions_EmployeeId_DeductionId",
                table: "EmployeeDeductions",
                columns: new[] { "EmployeeId", "DeductionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_EmployeeAllowances_EmployeeId_AllowanceId",
                table: "EmployeeAllowances",
                columns: new[] { "EmployeeId", "AllowanceId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AuditLog_ChangedBy",
                table: "AuditLog",
                column: "ChangedBy");

            migrationBuilder.CreateIndex(
                name: "IX_AuditLog_EntityName_ChangedAt",
                table: "AuditLog",
                columns: new[] { "EntityName", "ChangedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Attendances_AttendanceDate",
                table: "Attendances",
                column: "AttendanceDate");

            migrationBuilder.CreateIndex(
                name: "IX_Attendances_EmployeeId_AttendanceDate",
                table: "Attendances",
                columns: new[] { "EmployeeId", "AttendanceDate" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_EmployeeDocuments_EmployeeId",
                table: "EmployeeDocuments",
                column: "EmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_EmployeeReferences_EmployeeId",
                table: "EmployeeReferences",
                column: "EmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_GradeAdvances_GradeId",
                table: "GradeAdvances",
                column: "GradeId",
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_HierarchyPrivileges_EmployeeId",
                table: "HierarchyPrivileges",
                column: "EmployeeId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Notifications_UserId_IsRead",
                table: "Notifications",
                columns: new[] { "UserId", "IsRead" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AdvanceRules");

            migrationBuilder.DropTable(
                name: "EmployeeDocuments");

            migrationBuilder.DropTable(
                name: "EmployeeReferences");

            migrationBuilder.DropTable(
                name: "GradeAdvances");

            migrationBuilder.DropTable(
                name: "HierarchyPrivileges");

            migrationBuilder.DropTable(
                name: "Notifications");

            migrationBuilder.DropIndex(
                name: "IX_SalaryIncrements_EmployeeId_EffectiveDate",
                table: "SalaryIncrements");

            migrationBuilder.DropIndex(
                name: "IX_PublicHolidays_Date",
                table: "PublicHolidays");

            migrationBuilder.DropIndex(
                name: "IX_PayRollRuns_Year_Month",
                table: "PayRollRuns");

            migrationBuilder.DropIndex(
                name: "IX_MonthFunds_EmployeeId_Month",
                table: "MonthFunds");

            migrationBuilder.DropIndex(
                name: "IX_MonthDeductions_EmployeeId_Month",
                table: "MonthDeductions");

            migrationBuilder.DropIndex(
                name: "IX_MonthAllowances_EmployeeId_Month",
                table: "MonthAllowances");

            migrationBuilder.DropIndex(
                name: "IX_GradeLeaves_GradeId_LeaveTypeId",
                table: "GradeLeaves");

            migrationBuilder.DropIndex(
                name: "IX_GradeFunds_GradeId_FundId",
                table: "GradeFunds");

            migrationBuilder.DropIndex(
                name: "IX_GradeDeductions_GradeId_DeductionId",
                table: "GradeDeductions");

            migrationBuilder.DropIndex(
                name: "IX_Employees_DepartmentId_EmployeeStatusId",
                table: "Employees");

            migrationBuilder.DropIndex(
                name: "IX_Employees_EmployeeCode",
                table: "Employees");

            migrationBuilder.DropIndex(
                name: "IX_EmployeeFunds_EmployeeId_FundId",
                table: "EmployeeFunds");

            migrationBuilder.DropIndex(
                name: "IX_EmployeeDeductions_EmployeeId_DeductionId",
                table: "EmployeeDeductions");

            migrationBuilder.DropIndex(
                name: "IX_EmployeeAllowances_EmployeeId_AllowanceId",
                table: "EmployeeAllowances");

            migrationBuilder.DropIndex(
                name: "IX_AuditLog_ChangedBy",
                table: "AuditLog");

            migrationBuilder.DropIndex(
                name: "IX_AuditLog_EntityName_ChangedAt",
                table: "AuditLog");

            migrationBuilder.DropIndex(
                name: "IX_Attendances_AttendanceDate",
                table: "Attendances");

            migrationBuilder.DropIndex(
                name: "IX_Attendances_EmployeeId_AttendanceDate",
                table: "Attendances");

            migrationBuilder.DropColumn(
                name: "AdvanceRecovery",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "IsFinal",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "LastWorkingDate",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "Notes",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "OtherDeductions",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "PendingSalary",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "SeparationType",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "YearsOfService",
                table: "Settlements");

            migrationBuilder.DropColumn(
                name: "OriginalShiftId",
                table: "RamzanShifts");

            migrationBuilder.DropColumn(
                name: "EmployeeCount",
                table: "PayRollRuns");

            migrationBuilder.DropColumn(
                name: "FinalizedAt",
                table: "PayRollRuns");

            migrationBuilder.DropColumn(
                name: "FinalizedBy",
                table: "PayRollRuns");

            migrationBuilder.DropColumn(
                name: "TotalGross",
                table: "PayRollRuns");

            migrationBuilder.DropColumn(
                name: "TotalNet",
                table: "PayRollRuns");

            migrationBuilder.DropColumn(
                name: "BreakdownJson",
                table: "PayRollDetails");

            migrationBuilder.DropColumn(
                name: "LateDays",
                table: "PayRollDetails");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Locations");

            migrationBuilder.DropColumn(
                name: "IsWaived",
                table: "LoanInstallments");

            migrationBuilder.DropColumn(
                name: "IsPaid",
                table: "LeaveEncashes");

            migrationBuilder.DropColumn(
                name: "PayrollRunId",
                table: "LeaveEncashes");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "EmployeeStatuses");

            migrationBuilder.DropColumn(
                name: "EmergencyContactName",
                table: "Employees");

            migrationBuilder.DropColumn(
                name: "EmergencyContactPhone",
                table: "Employees");

            migrationBuilder.DropColumn(
                name: "MaritalStatus",
                table: "Employees");

            migrationBuilder.DropColumn(
                name: "ActionedAt",
                table: "EmployeeLeaves");

            migrationBuilder.DropColumn(
                name: "HalfDaySession",
                table: "EmployeeLeaves");

            migrationBuilder.DropColumn(
                name: "IsHalfDay",
                table: "EmployeeLeaves");

            migrationBuilder.DropColumn(
                name: "RejectionReason",
                table: "EmployeeLeaves");

            migrationBuilder.DropColumn(
                name: "LateMinutes",
                table: "Attendances");

            migrationBuilder.DropColumn(
                name: "Remarks",
                table: "Attendances");

            migrationBuilder.DropColumn(
                name: "Reason",
                table: "Advances");

            migrationBuilder.DropColumn(
                name: "RejectionReason",
                table: "Advances");

            migrationBuilder.DropSequence(
                name: "EmployeeCodeSeq");

            migrationBuilder.AlterColumn<string>(
                name: "EmployeeCode",
                table: "Employees",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(30)",
                oldMaxLength: 30);

            migrationBuilder.CreateIndex(
                name: "IX_SalaryIncrements_EmployeeId",
                table: "SalaryIncrements",
                column: "EmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_MonthFunds_EmployeeId",
                table: "MonthFunds",
                column: "EmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_MonthDeductions_EmployeeId",
                table: "MonthDeductions",
                column: "EmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_MonthAllowances_EmployeeId",
                table: "MonthAllowances",
                column: "EmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_GradeFunds_GradeId",
                table: "GradeFunds",
                column: "GradeId");

            migrationBuilder.CreateIndex(
                name: "IX_GradeDeductions_GradeId",
                table: "GradeDeductions",
                column: "GradeId");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_DepartmentId",
                table: "Employees",
                column: "DepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_EmployeeFunds_EmployeeId",
                table: "EmployeeFunds",
                column: "EmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_EmployeeDeductions_EmployeeId",
                table: "EmployeeDeductions",
                column: "EmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_EmployeeAllowances_EmployeeId",
                table: "EmployeeAllowances",
                column: "EmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_Attendances_EmployeeId",
                table: "Attendances",
                column: "EmployeeId");
        }
    }
}
