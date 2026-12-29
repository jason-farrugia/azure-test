using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;

namespace AcuityClubAccounting.E2E.Tests;

public class StartupTests
{
    [Theory]
    [InlineData(" ", null, "ConnectionStrings:DefaultConnection")]
    [InlineData("unused", "", "Jwt:SigningKey")]
    [InlineData("unused", "not-base64", "Jwt:SigningKey")]
    [InlineData("unused", "YQ==", "Jwt:SigningKey")]
    public async Task InvalidSettingsStopStartup(string connection, string? key, string setting)
    {
        await using var factory = new WebApplicationFactory<Program>();
        await using var host = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = connection,
                ["Jwt:SigningKey"] = key
            })));
        host.UseKestrel(0);
        var error = Assert.Throws<InvalidOperationException>(() => host.CreateClient());
        Assert.StartsWith(setting, error.Message);
    }
}
