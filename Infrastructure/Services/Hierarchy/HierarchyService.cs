using Application.DTOs.Hierarchy;
using Application.Exceptions;
using Application.Interfaces;
using Application.Security;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Hierarchy
{
    public class HierarchyService : IHierarchyService
    {
        private readonly HRPayrollDbContext _db;
        private readonly IPermissionService _permissionService;

        public HierarchyService(HRPayrollDbContext db, IPermissionService permissionService)
        {
            _db = db;
            _permissionService = permissionService;
        }

        public async Task AssignManagerAsync(int employeeId, int? managerId, CancellationToken ct = default)
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.Id == employeeId, ct)
                ?? throw new NotFoundException("Employee", employeeId);

            if (managerId.HasValue)
            {
                if (managerId.Value == employeeId)
                    throw new DomainException("An employee cannot be their own manager.");

                if (!await _db.Employees.AnyAsync(e => e.Id == managerId.Value, ct))
                    throw new NotFoundException("Manager", managerId.Value);

                // Cycle check: employeeId must not be an ancestor of managerId
                if (await IsManagerOfAsync(employeeId, managerId.Value, ct))
                    throw new DomainException("Cannot assign a subordinate as manager (cycle detected).");
            }

            emp.ReportingManagerId = managerId;
            await _db.SaveChangesAsync(ct);
        }

        public async Task BulkAssignAsync(BulkAssignManagerDto dto, CancellationToken ct = default)
        {
            var ids = dto.EmployeeIds.Distinct().ToList();
            if (ids.Count == 0) return;

            if (dto.ManagerId.HasValue)
            {
                if (ids.Contains(dto.ManagerId.Value))
                    throw new DomainException("Manager cannot be included in their own direct reports list.");

                if (!await _db.Employees.AnyAsync(e => e.Id == dto.ManagerId.Value, ct))
                    throw new NotFoundException("Manager", dto.ManagerId.Value);

                foreach (var empId in ids)
                {
                    if (await IsManagerOfAsync(empId, dto.ManagerId.Value, ct))
                        throw new DomainException($"Assigning employee #{dto.ManagerId.Value} as manager of #{empId} would create a cycle.");
                }
            }

            var employees = await _db.Employees.Where(e => ids.Contains(e.Id)).ToListAsync(ct);
            foreach (var emp in employees)
            {
                emp.ReportingManagerId = dto.ManagerId;
            }
            await _db.SaveChangesAsync(ct);
        }

        public async Task<List<OrgTreeNodeDto>> GetOrgTreeAsync(int? rootId, CancellationToken ct = default)
        {
            if (rootId.HasValue)
            {
                if (!await _db.Employees.AnyAsync(e => e.Id == rootId.Value, ct))
                    throw new NotFoundException("Employee", rootId.Value);

                return await _db.Database.SqlQuery<OrgTreeNodeDto>($@"
                    WITH Tree AS (
                        SELECT e.Id, e.ReportingManagerId AS ManagerId, 0 AS Level
                        FROM Employees e
                        WHERE e.Id = {rootId.Value} AND e.IsDeleted = 0
                        UNION ALL
                        SELECT c.Id, c.ReportingManagerId, t.Level + 1
                        FROM Employees c
                        INNER JOIN Tree t ON c.ReportingManagerId = t.Id
                        WHERE c.IsDeleted = 0
                    )
                    SELECT
                        e.Id,
                        CAST(e.FirstName + N' ' + e.LastName AS NVARCHAR(210)) AS Name,
                        e.EmployeeCode,
                        ISNULL(des.Name, N'') AS Designation,
                        ISNULL(dept.Name, N'') AS Department,
                        t.ManagerId,
                        t.Level,
                        (SELECT COUNT(*) FROM Employees sub WHERE sub.ReportingManagerId = e.Id AND sub.IsDeleted = 0) AS DirectReportCount
                    FROM Tree t
                    INNER JOIN Employees e ON e.Id = t.Id AND e.IsDeleted = 0
                    LEFT JOIN Designations des ON e.DesignationId = des.Id
                    LEFT JOIN Departments dept ON e.DepartmentId = dept.Id
                    ORDER BY t.Level, e.FirstName, e.LastName
                    OPTION (MAXRECURSION 20)").ToListAsync(ct);
            }

            return await _db.Database.SqlQuery<OrgTreeNodeDto>($@"
                WITH Tree AS (
                    SELECT e.Id, e.ReportingManagerId AS ManagerId, 0 AS Level
                    FROM Employees e
                    WHERE e.ReportingManagerId IS NULL AND e.IsDeleted = 0
                    UNION ALL
                    SELECT c.Id, c.ReportingManagerId, t.Level + 1
                    FROM Employees c
                    INNER JOIN Tree t ON c.ReportingManagerId = t.Id
                    WHERE c.IsDeleted = 0
                )
                SELECT
                    e.Id,
                    CAST(e.FirstName + N' ' + e.LastName AS NVARCHAR(210)) AS Name,
                    e.EmployeeCode,
                    ISNULL(des.Name, N'') AS Designation,
                    ISNULL(dept.Name, N'') AS Department,
                    t.ManagerId,
                    t.Level,
                    (SELECT COUNT(*) FROM Employees sub WHERE sub.ReportingManagerId = e.Id AND sub.IsDeleted = 0) AS DirectReportCount
                FROM Tree t
                INNER JOIN Employees e ON e.Id = t.Id AND e.IsDeleted = 0
                LEFT JOIN Designations des ON e.DesignationId = des.Id
                LEFT JOIN Departments dept ON e.DepartmentId = dept.Id
                ORDER BY t.Level, e.FirstName, e.LastName
                OPTION (MAXRECURSION 20)").ToListAsync(ct);
        }

        public async Task<List<HierarchyReportItemDto>> GetDirectReportsAsync(int managerId, CancellationToken ct = default)
        {
            if (!await _db.Employees.AnyAsync(e => e.Id == managerId, ct))
                throw new NotFoundException("Employee", managerId);

            return await _db.Employees.AsNoTracking()
                .Where(e => e.ReportingManagerId == managerId)
                .OrderBy(e => e.FirstName).ThenBy(e => e.LastName)
                .Select(e => new HierarchyReportItemDto
                {
                    Id = e.Id,
                    EmployeeCode = e.EmployeeCode,
                    FullName = e.FirstName + " " + e.LastName,
                    DepartmentName = e.Department.Name,
                    DesignationName = e.Designation.Name,
                    ReportingManagerId = e.ReportingManagerId,
                    IsActive = e.IsActive
                })
                .ToListAsync(ct);
        }

        public async Task<List<HierarchyReportItemDto>> GetAllReportsAsync(int managerId, CancellationToken ct = default)
        {
            if (!await _db.Employees.AnyAsync(e => e.Id == managerId, ct))
                throw new NotFoundException("Employee", managerId);

            var allEmployees = await _db.Employees.AsNoTracking()
                .Select(e => new HierarchyReportItemDto
                {
                    Id = e.Id,
                    EmployeeCode = e.EmployeeCode,
                    FullName = e.FirstName + " " + e.LastName,
                    DepartmentName = e.Department.Name,
                    DesignationName = e.Designation.Name,
                    ReportingManagerId = e.ReportingManagerId,
                    IsActive = e.IsActive
                })
                .ToListAsync(ct);

            var byManager = allEmployees
                .Where(e => e.ReportingManagerId.HasValue)
                .GroupBy(e => e.ReportingManagerId!.Value)
                .ToDictionary(g => g.Key, g => g.ToList());

            var result = new List<HierarchyReportItemDto>();
            var visited = new HashSet<int> { managerId };
            var queue = new Queue<int>();
            queue.Enqueue(managerId);

            while (queue.Count > 0)
            {
                var current = queue.Dequeue();
                if (!byManager.TryGetValue(current, out var children)) continue;

                foreach (var child in children)
                {
                    if (visited.Add(child.Id))
                    {
                        result.Add(child);
                        queue.Enqueue(child.Id);
                    }
                }
            }

            return result;
        }

        public async Task<List<ManagerChainItemDto>> GetManagersAsync(int employeeId, CancellationToken ct = default)
        {
            if (!await _db.Employees.AnyAsync(e => e.Id == employeeId, ct))
                throw new NotFoundException("Employee", employeeId);

            return await _db.Database.SqlQuery<ManagerChainItemDto>($@"
                WITH Ancestors AS (
                    SELECT e.ReportingManagerId AS ManagerId, 1 AS Level
                    FROM Employees e
                    WHERE e.Id = {employeeId} AND e.IsDeleted = 0 AND e.ReportingManagerId IS NOT NULL
                    UNION ALL
                    SELECT m.ReportingManagerId, a.Level + 1
                    FROM Employees m
                    INNER JOIN Ancestors a ON m.Id = a.ManagerId
                    WHERE m.IsDeleted = 0 AND m.ReportingManagerId IS NOT NULL
                )
                SELECT
                    m.Id,
                    CAST(m.FirstName + N' ' + m.LastName AS NVARCHAR(210)) AS Name,
                    m.EmployeeCode,
                    ISNULL(des.Name, N'') AS Designation,
                    a.Level
                FROM Ancestors a
                INNER JOIN Employees m ON m.Id = a.ManagerId AND m.IsDeleted = 0
                LEFT JOIN Designations des ON m.DesignationId = des.Id
                ORDER BY a.Level
                OPTION (MAXRECURSION 20)").ToListAsync(ct);
        }

        public async Task<bool> IsManagerOfAsync(int managerId, int employeeId, CancellationToken ct = default)
        {
            if (managerId == employeeId) return false;

            var matches = await _db.Database.SqlQuery<int>($@"
                WITH Ancestors AS (
                    SELECT ReportingManagerId AS MgrId
                    FROM Employees
                    WHERE Id = {employeeId} AND IsDeleted = 0
                    UNION ALL
                    SELECT e.ReportingManagerId
                    FROM Employees e
                    INNER JOIN Ancestors a ON e.Id = a.MgrId
                    WHERE e.IsDeleted = 0 AND a.MgrId IS NOT NULL
                )
                SELECT MgrId AS Value
                FROM Ancestors
                WHERE MgrId = {managerId}
                OPTION (MAXRECURSION 20)").ToListAsync(ct);

            return matches.Count > 0;
        }

        public async Task<HierarchyPrivilegeDto> GetPrivilegeAsync(int employeeId, CancellationToken ct = default)
        {
            var emp = await _db.Employees.AsNoTracking()
                .Where(e => e.Id == employeeId)
                .Select(e => new { e.Id, Name = e.FirstName + " " + e.LastName })
                .FirstOrDefaultAsync(ct)
                ?? throw new NotFoundException("Employee", employeeId);

            var priv = await _db.HierarchyPrivileges.AsNoTracking()
                .FirstOrDefaultAsync(p => p.EmployeeId == employeeId, ct);

            return new HierarchyPrivilegeDto
            {
                EmployeeId = emp.Id,
                EmployeeName = emp.Name,
                CanApproveLeave = priv?.CanApproveLeave ?? true,
                CanApproveAdvance = priv?.CanApproveAdvance ?? false,
                CanApproveLoan = priv?.CanApproveLoan ?? false
            };
        }

        public async Task<HierarchyPrivilegeDto> SetPrivilegeAsync(int employeeId, UpdateHierarchyPrivilegeDto dto, CancellationToken ct = default)
        {
            var emp = await _db.Employees.AsNoTracking()
                .Where(e => e.Id == employeeId)
                .Select(e => new { e.Id, Name = e.FirstName + " " + e.LastName })
                .FirstOrDefaultAsync(ct)
                ?? throw new NotFoundException("Employee", employeeId);

            var priv = await _db.HierarchyPrivileges.FirstOrDefaultAsync(p => p.EmployeeId == employeeId, ct);
            if (priv == null)
            {
                priv = new HierarchyPrivilege
                {
                    EmployeeId = employeeId,
                    CanApproveLeave = dto.CanApproveLeave,
                    CanApproveAdvance = dto.CanApproveAdvance,
                    CanApproveLoan = dto.CanApproveLoan
                };
                await _db.HierarchyPrivileges.AddAsync(priv, ct);
            }
            else
            {
                priv.CanApproveLeave = dto.CanApproveLeave;
                priv.CanApproveAdvance = dto.CanApproveAdvance;
                priv.CanApproveLoan = dto.CanApproveLoan;
            }

            await _db.SaveChangesAsync(ct);
            return new HierarchyPrivilegeDto
            {
                EmployeeId = emp.Id,
                EmployeeName = emp.Name,
                CanApproveLeave = priv.CanApproveLeave,
                CanApproveAdvance = priv.CanApproveAdvance,
                CanApproveLoan = priv.CanApproveLoan
            };
        }

        public async Task<bool> CanApproveAsync(int approverUserId, int employeeId, ApprovalType type, CancellationToken ct = default)
        {
            var perms = await _permissionService.GetPermissionsAsync(approverUserId, ct);
            if (perms.Contains(Permissions.Wildcard))
                return true;

            var hrOverride = type switch
            {
                ApprovalType.Leave => Permissions.LeaveManage,
                ApprovalType.Advance => Permissions.AdvancesManage,
                ApprovalType.Loan => Permissions.LoansManage,
                _ => string.Empty
            };

            if (!string.IsNullOrEmpty(hrOverride) && perms.Contains(hrOverride))
                return true;

            var approverEmpId = await _db.Users.AsNoTracking()
                .Where(u => u.Id == approverUserId)
                .Select(u => u.EmployeeId)
                .FirstOrDefaultAsync(ct);

            if (!approverEmpId.HasValue || approverEmpId.Value == employeeId)
                return false;

            if (!await IsManagerOfAsync(approverEmpId.Value, employeeId, ct))
                return false;

            var priv = await _db.HierarchyPrivileges.AsNoTracking()
                .FirstOrDefaultAsync(p => p.EmployeeId == approverEmpId.Value, ct);

            return type switch
            {
                ApprovalType.Leave => priv?.CanApproveLeave ?? true,
                ApprovalType.Advance => priv?.CanApproveAdvance ?? false,
                ApprovalType.Loan => priv?.CanApproveLoan ?? false,
                _ => false
            };
        }
    }
}
