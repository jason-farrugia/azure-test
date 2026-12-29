using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace AcuityClubAccounting.E2E.Tests;

public sealed class LoginFixture : IAsyncLifetime
{
    private readonly string database = $"AcuityTests_{Guid.NewGuid():N}";
    private readonly string root = Path.Combine(AppContext.BaseDirectory, Guid.NewGuid().ToString("N"));
    private readonly string connection;
    private WebApplicationFactory<Program>? host;

    public byte[] Key { get; } = RandomNumberGenerator.GetBytes(32);
    public string Password { get; } = Environment.GetEnvironmentVariable("ACUITY_TEST_ADMIN_PASSWORD")
        ?? Convert.ToBase64String(RandomNumberGenerator.GetBytes(24));
    public HttpClient Client { get; private set; } = null!;

    public LoginFixture()
    {
        var server = Environment.GetEnvironmentVariable("FACTORY_SQL_CONNECTION_STRING");
        if (string.IsNullOrWhiteSpace(server))
        {
            throw new InvalidOperationException("Set FACTORY_SQL_CONNECTION_STRING for a dedicated SQL Server.");
        }
        connection = new SqlConnectionStringBuilder(server) { InitialCatalog = database, Pooling = false }.ConnectionString;
    }

    public AccountingContext OpenDatabase() => new(new DbContextOptionsBuilder<AccountingContext>()
        .UseSqlServer(connection).Options);

    public async Task InitializeAsync()
    {
        try
        {
            if (OperatingSystem.IsWindows())
            {
                Directory.CreateDirectory(root);
            }
            else
            {
                Directory.CreateDirectory(root, UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute);
            }
            var settings = new { ConnectionStrings = new { DefaultConnection = connection } };
            await File.WriteAllTextAsync(Path.Combine(root, "appsettings.json"), JsonSerializer.Serialize(settings));
            await StartAsync(Password);
        }
        catch
        {
            await DisposeAsync();
            throw;
        }
    }

    public async Task StartAsync(string? seed)
    {
        await StopAsync();
        host = new TestHost(root, Key, seed);
        host.UseKestrel(0);
        Client = host.CreateClient();
    }

    private async Task StopAsync()
    {
        if (host is not null)
        {
            await host.DisposeAsync();
            host = null;
        }
    }

    public async Task DisposeAsync()
    {
        try
        {
            await StopAsync();
            await using var db = OpenDatabase();
            await db.Database.EnsureDeletedAsync();
            Assert.False(await db.Database.CanConnectAsync());
        }
        finally
        {
            if (Directory.Exists(root))
            {
                Directory.Delete(root, true);
            }
        }
    }

    private sealed class TestHost(string root, byte[] key, string? seed) : WebApplicationFactory<Program>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseContentRoot(root);
            builder.ConfigureLogging(logging => logging.ClearProviders());
            builder.ConfigureAppConfiguration((_, config) =>
            {
                config.AddJsonFile(Path.Combine(root, "appsettings.json"), optional: false);
                config.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Jwt:SigningKey"] = Convert.ToBase64String(key),
                    ["Seed:AdminPassword"] = seed
                });
            });
        }
    }
}
