using System.Net;
using System.Net.Http.Json;
using AcuityClubAccounting.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace AcuityClubAccounting.E2E.Tests;

public class InitializationTests(LoginFixture fixture) : IClassFixture<LoginFixture>
{
    [Fact]
    public async Task MissingAdminRequiresBootstrapPassword()
    {
        await using var db = fixture.OpenDatabase();
        await db.Users.ExecuteDeleteAsync();
        var error = await Assert.ThrowsAsync<InvalidOperationException>(() => fixture.StartAsync(null));
        Assert.StartsWith("Seed:AdminPassword", error.Message);
    }
}

public class SeedTests(LoginFixture fixture) : IClassFixture<LoginFixture>
{
    [Fact]
    public async Task FreshDatabaseContainsOnlyHashedAdmin()
    {
        await using var db = fixture.OpenDatabase();
        var admin = await db.Users.SingleAsync();
        Assert.Equal("admin", admin.Username);
        Assert.Equal("admin", admin.Role);
        Assert.False(admin.PasswordHash == fixture.Password);
        var result = new PasswordHasher<User>().VerifyHashedPassword(admin, admin.PasswordHash, fixture.Password);
        Assert.Equal(PasswordVerificationResult.Success, result);
        var columns = await db.Database.SqlQuery<string>(
            $"SELECT COLUMN_NAME AS Value FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Users'").ToListAsync();
        Assert.DoesNotContain("Password", columns, StringComparer.OrdinalIgnoreCase);
    }
}

public class RestartTests(LoginFixture fixture) : IClassFixture<LoginFixture>
{
    [Fact]
    public async Task RestartPreservesChangedPassword()
    {
        await using var db = fixture.OpenDatabase();
        var admin = await db.Users.SingleAsync();
        var password = Guid.NewGuid().ToString();
        var replacement = new PasswordHasher<User>().HashPassword(admin, password);
        admin.PasswordHash = replacement;
        await db.SaveChangesAsync();

        await fixture.StartAsync(null);
        var existing = await db.Users.AsNoTracking().SingleAsync();
        Assert.Equal("admin", existing.Username);
        Assert.True(existing.PasswordHash == replacement);

        using var previous = await fixture.Client.PostAsJsonAsync("/login", new { username = "admin", password = fixture.Password });
        Assert.Equal(HttpStatusCode.Forbidden, previous.StatusCode);
        using var current = await fixture.Client.PostAsJsonAsync("/login", new { username = "admin", password });
        Assert.Equal(HttpStatusCode.OK, current.StatusCode);
    }
}
