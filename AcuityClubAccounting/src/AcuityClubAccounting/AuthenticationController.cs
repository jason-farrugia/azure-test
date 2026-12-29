using System.ComponentModel.DataAnnotations;
using AcuityClubAccounting.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace AcuityClubAccounting;

public sealed record LoginRequest([Required] string Username, [Required] string Password);

[ApiController]
public sealed class AuthenticationController(
    AccountingContext database,
    IPasswordHasher<User> hasher,
    SigningCredentials signingCredentials) : ControllerBase
{
    [HttpPost("/login")]
    public async Task<IResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        var user = await database.Users.AsNoTracking()
            .SingleOrDefaultAsync(user => user.Username == request.Username, cancellationToken);
        if (user is null ||
            hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
        {
            return Results.StatusCode(StatusCodes.Status403Forbidden);
        }

        var now = DateTime.UtcNow;
        var accessToken = new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = "AcuityClubAccounting",
            Audience = "AcuityClubAccounting.Api",
            SigningCredentials = signingCredentials,
            IssuedAt = now,
            NotBefore = now,
            Expires = now.AddMinutes(15),
            Claims = new Dictionary<string, object>
            {
                ["username"] = user.Username,
                ["role"] = user.Role
            }
        });
        return Results.Ok(new { accessToken });
    }
}
