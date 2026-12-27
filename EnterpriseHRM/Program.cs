using Application.Interfaces;
using Application.Interfaces.Grade;
using Application.Mappings;
using Application.Middleware;
using Application.Payroll;
using Application.Validators;
using Domain.Interfaces;
using FluentValidation;
using HRPayroll.API.Filters;
using HRPayroll.API.Middleware;
using Infrastructure.Persistence;
using Infrastructure.Persistence.Seed;
using Infrastructure.Services;
using Infrastructure.Services.Attendance;
using Infrastructure.Services.Employees;
using Infrastructure.Services.Hierarchy;
using Infrastructure.Services.Leave;
using Infrastructure.Services.Loans;
using Infrastructure.Services.MasterData;
using Infrastructure.Services.Notifications;
using Infrastructure.Services.Payroll;
using Infrastructure.Services.Reports;
using Infrastructure.Services.Roles;
using Infrastructure.Services.Security;
using Infrastructure.Services.Settings;
using Infrastructure.Services.Storage;
using Infrastructure.Services.SystemFeatures;
using Infrastructure.Services.Users;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using OfficeOpenXml;
using Serilog;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;

ExcelPackage.License.SetNonCommercialPersonal("Enterprise HRM");
QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;

var builder = WebApplication.CreateBuilder(args);


Log.Logger = new LoggerConfiguration()
    .ReadFrom.Configuration(builder.Configuration)
    .Enrich.FromLogContext()
    .Enrich.WithMachineName()
    .WriteTo.Console(outputTemplate:
        "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj} {Properties:j}{NewLine}{Exception}")
    .CreateLogger();
builder.Host.UseSerilog();
builder.Services.AddAutoMapper(typeof(ProfileMappings));
builder.Services.AddControllers(o => o.Filters.Add<ValidationFilter>())
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddMemoryCache();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddDbContext<HRPayrollDbContext>(options =>
    options.UseSqlServer(builder.Configuration
        .GetConnectionString("DefaultConnection")));
builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();
builder.Services.AddSingleton<IJwtService, JwtService>();
builder.Services.AddSingleton<IPasswordHasher, PasswordHasher>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddMemoryCache();
builder.Services.AddScoped<IFinanceIntegrationService, Infrastructure.Services.Integration.FinanceIntegrationService>();
builder.Services.AddScoped<IIntegrationConnectorService, Infrastructure.Services.Integration.IntegrationConnectorService>();
builder.Services.AddScoped<ICompanyService,CompanyService>();
builder.Services.AddValidatorsFromAssemblyContaining<CreateCompanyValidator>();
builder.Services.AddValidatorsFromAssemblyContaining<UpdateCompanyValidator>();
builder.Services.AddScoped<IGradeService, GradeService>();
builder.Services.AddValidatorsFromAssemblyContaining<CreateGradeValidator>();
builder.Services.AddValidatorsFromAssemblyContaining<UpdateDesignationValidator>();
builder.Services.AddValidatorsFromAssemblyContaining<CreateDesignationValidator>();
builder.Services.AddScoped<IDesignationService, DesignationService>();
builder.Services.AddValidatorsFromAssemblyContaining<RegisterRequestValidator>();
builder.Services.AddValidatorsFromAssemblyContaining<LoginRequestValidator>();
builder.Services.AddValidatorsFromAssemblyContaining<CreateSectionValidator>();
builder.Services.AddValidatorsFromAssemblyContaining<UpdateSectionValidator>();
builder.Services.AddScoped<ISectionService, SectionService>();
builder.Services.AddValidatorsFromAssemblyContaining<CreateShiftValidator>();
builder.Services.AddValidatorsFromAssemblyContaining<UpdateShiftValidator>();
builder.Services.AddScoped<IShiftService, ShiftService>();
builder.Services.AddValidatorsFromAssemblyContaining<CreateEmployeeStatusValidator>();
builder.Services.AddValidatorsFromAssemblyContaining<UpdateEmployeeStatusValidator>();
builder.Services.AddScoped<IEmployeeStatusService, EmployeeStatusService>();
builder.Services.AddValidatorsFromAssemblyContaining<CreateDepartmentValidator>();
builder.Services.AddValidatorsFromAssemblyContaining<UpdateDepartmentValidator>();
builder.Services.AddScoped<IDepartmentService, DepartmentService>();

// Security, settings, users, roles & Phase 1 master-data
builder.Services.AddScoped<IPermissionService, PermissionService>();
builder.Services.AddScoped<ISettingsService, SettingsService>();
builder.Services.AddScoped<IUserAdminService, UserAdminService>();
builder.Services.AddScoped<IRoleAdminService, RoleAdminService>();
builder.Services.AddScoped<IGeoLocationService, GeoLocationService>();
builder.Services.AddScoped<ILocationService, LocationService>();
builder.Services.AddScoped<IDepartmentLocationService, DepartmentLocationService>();
builder.Services.AddScoped<ILeaveTypeService, LeaveTypeService>();
builder.Services.AddScoped<IPublicHolidayService, PublicHolidayService>();
builder.Services.AddScoped<IFiscalCalendarService, FiscalCalendarService>();
builder.Services.AddScoped<ISystemDefaultService, SystemDefaultService>();

// File storage & Phase 2 services (Employees, Docs/Increments/Refs, Hierarchy)
var storageProvider = builder.Configuration["FileStorage:Provider"];
if (string.Equals(storageProvider, "AzureBlob", StringComparison.OrdinalIgnoreCase))
{
    builder.Services.AddSingleton<IFileStorageService, AzureBlobStorageService>();
}
else
{
    var localRoot = builder.Configuration["FileStorage:LocalRoot"] ?? "uploads";
    var resolvedRoot = Path.IsPathRooted(localRoot)
        ? localRoot
        : Path.Combine(builder.Environment.ContentRootPath, localRoot);
    builder.Services.AddSingleton<IFileStorageService>(new LocalFileStorageService(resolvedRoot));
}
builder.Services.AddScoped<IEmployeeCodeGenerator, EmployeeCodeGeneratorSelector>();
builder.Services.AddScoped<IEmployeeService, EmployeeService>();
builder.Services.AddScoped<IEmployeeDocumentService, EmployeeDocumentService>();
builder.Services.AddScoped<ISalaryIncrementService, SalaryIncrementService>();
builder.Services.AddScoped<IEmployeeReferenceService, EmployeeReferenceService>();
builder.Services.AddScoped<IHierarchyService, HierarchyService>();

// Phase 3 services (Notifications, Attendance, Ramzan/Roster, Leave, Loans, Advances)
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IWorkCalendarService, WorkCalendarService>();
builder.Services.AddScoped<IBiometricParser, GenericCsvParser>();
builder.Services.AddScoped<IBiometricParser, ZKTecoExcelParser>();
builder.Services.AddScoped<BiometricParserFactory>();
builder.Services.AddScoped<IAttendanceService, AttendanceService>();
builder.Services.AddScoped<IRamzanService, RamzanService>();
builder.Services.AddScoped<IRosterService, RosterService>();
builder.Services.AddScoped<IGradeLeaveService, GradeLeaveService>();
builder.Services.AddScoped<ILeaveService, LeaveService>();
builder.Services.AddScoped<ILeaveForwardService, LeaveForwardService>();
builder.Services.AddScoped<ILeaveEncashService, LeaveEncashService>();
builder.Services.AddScoped<ILoanService, LoanService>();
builder.Services.AddScoped<IAdvanceService, AdvanceService>();
builder.Services.AddScoped<IAdvanceRuleService, AdvanceRuleService>();
builder.Services.AddScoped<IGradeAdvanceService, GradeAdvanceService>();

// Phase 4 services (Payroll setup, engine, runs, payslips, QuestPDF, settlements)
builder.Services.AddSingleton<IPayrollCalculationService, PayrollCalculator>();
builder.Services.AddSingleton<IPdfService, QuestPdfService>();
builder.Services.AddScoped<PayrollInputLoader>();
builder.Services.AddScoped<IPayrollComponentService, PayrollComponentService>();
builder.Services.AddScoped<IOvertimeRuleService, OvertimeRuleService>();
builder.Services.AddScoped<IGradePayrollSetupService, GradePayrollSetupService>();
builder.Services.AddScoped<ISalaryStructureService, SalaryStructureService>();
builder.Services.AddScoped<IPayrollRunService, PayrollRunService>();
builder.Services.AddScoped<IPayslipService, PayslipService>();
builder.Services.AddScoped<ISettlementService, SettlementService>();

// Phase 5 services (Reports, Exporters, Audit, Notifications, Dashboard, Search, Excel Import/Export, Sample Seed)
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddSingleton<IReportExporter, ReportExporter>();
builder.Services.AddScoped<IAuditLogService, AuditLogService>();
builder.Services.AddScoped<INotificationCenterService, NotificationCenterService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<ISearchService, SearchService>();
builder.Services.AddScoped<IEmployeeImportExportService, EmployeeImportExportService>();
builder.Services.AddScoped<ISampleDataSeeder, SampleDataSeeder>();

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("login", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }));
    options.AddPolicy("auth-reset", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }));
});


builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "HRPayroll API",
        Version = "v1",
        Description = "HR & Payroll Management System"
    });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header. Enter: Bearer {your-token}",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer"
    });

   
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                builder.Configuration.GetSection("AllowedOrigins").Get<string[]>()
                ?? new[] { "http://localhost:3000" })
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});



builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(JwtBearerDefaults.AuthenticationScheme, options =>
    {
        options.RequireHttpsMetadata = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["JwtSettings:Secret"]!)),
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["JwtSettings:Issuer"],
            ValidateAudience = true,
            ValidAudience = builder.Configuration["JwtSettings:Audience"],
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
    });
builder.Services.AddAuthorization();
var app = builder.Build();

if (!EF.IsDesignTime)
{
    using var seedScope = app.Services.CreateScope();
    var seedLogger = seedScope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    try
    {
        var db = seedScope.ServiceProvider.GetRequiredService<HRPayrollDbContext>();
        await db.Database.MigrateAsync();
        await DbSeeder.SeedAsync(db, seedLogger);
    }
    catch (Exception ex)
    {
        seedLogger.LogError(ex, "Database seeding failed during startup.");
    }
}

app.UseMiddleware<CorrelationIdMiddleware>();
app.UseSerilogRequestLogging();
app.UseMiddleware<ExceptionMiddleware>();

if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("EnableSwagger"))
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseCors("AllowFrontend");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
var spaIndex = Path.Combine(app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot"), "index.html");
if (File.Exists(spaIndex))
{
    app.MapFallbackToFile("index.html");
}

app.Run();