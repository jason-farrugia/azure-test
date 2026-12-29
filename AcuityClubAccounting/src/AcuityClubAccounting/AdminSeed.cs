using AcuityClubAccounting.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace AcuityClubAccounting;

internal static class AdminSeed
{
    public static void Configure(DbContextOptionsBuilder options, IConfiguration settings)
    {
        options.UseSeeding((context, _) =>
        {
            if (!context.Set<User>().Any(user => user.Username == "admin"))
            {
                context.Add(CreateAdmin(settings));
                context.SaveChanges();
            }
        }).UseAsyncSeeding(async (context, _, cancellationToken) =>
        {
            if (!await context.Set<User>().AnyAsync(user => user.Username == "admin", cancellationToken))
            {
                context.Add(CreateAdmin(settings));
                await context.SaveChangesAsync(cancellationToken);
            }
        });
    }

    private static User CreateAdmin(IConfiguration settings)
    {
        var password = settings["Seed:AdminPassword"];
        if (string.IsNullOrWhiteSpace(password))
        {
            throw new InvalidOperationException("Seed:AdminPassword is required to create admin.");
        }
        var admin = new User { Username = "admin", Role = "admin" };
        admin.PasswordHash = new PasswordHasher<User>().HashPassword(admin, password);
        return admin;
    }
}
