using Application.Exceptions;


namespace Application.Exceptions
{
    public class DomainException : Exception
    {
        public DomainException(string message) : base(message) { }

    }
    public class ValidationException : DomainException
    {
        public List<string> Errors { get; set; } = new();
        public ValidationException(string message, List<string> errors) : base(message)
        {
            Errors = errors;
        }

        public ValidationException(string error) : base("One or more validation errors occurred.")
        {
            Errors = new List<string> { error };
        }
    }
    public class UnauthorizedException : DomainException
    {
        public UnauthorizedException(string message) : base(message) { }
    }
    public class NotFoundException : DomainException
    {
        public NotFoundException(string message) : base(message) { }

        public NotFoundException(string name, object key)
            : base($"{name} with id '{key}' was not found.") { }
    }

    public class ConflictException : DomainException
    {
        public ConflictException(string message) : base(message) { }
    }

    public class InsufficientLeaveBalanceException : DomainException
    {
        public InsufficientLeaveBalanceException(string leaveType, decimal requested, decimal available)
            : base($"Insufficient {leaveType} balance: requested {requested:0.##} day(s), available {available:0.##} day(s).") { }
    }

    public class UnauthorizedApprovalException : UnauthorizedException
    {
        public UnauthorizedApprovalException(string message) : base(message) { }
    }
}

