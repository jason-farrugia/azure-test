using AcuityClubAccounting.Domain.Base;

namespace AcuityClubAccounting.Domain.Entities;

public sealed class User : BaseEntity
{
    public required string Username { get; init; }
    public required string Role { get; init; }
    public string PasswordHash { get; set; } = null!;
}
