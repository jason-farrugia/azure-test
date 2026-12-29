using AcuityClubAccounting.Domain.Interfaces;

namespace AcuityClubAccounting.Domain.Base;

public abstract class AuditableEntity : BaseEntity, IAuditableCreatedAtEntity, IAuditableUpdatedAtEntity
{
    public DateTime CreatedAt { get; protected set; }

    public DateTime UpdatedAt { get; protected set; }
}
