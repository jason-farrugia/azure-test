using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using AcuityClubAccounting.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Microsoft.EntityFrameworkCore;

namespace AcuityClubAccounting.E2E.Tests;

public class LoginTests(LoginFixture fixture) : IClassFixture<LoginFixture>
{
    [Fact]
    public async Task RegistrationIsUnavailable()
    {
        using var response = await fixture.Client.PostAsJsonAsync("/register", new { username = "newuser", password = fixture.Password });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        await using var db = fixture.OpenDatabase();
        Assert.Equal("admin", (await db.Users.SingleAsync()).Username);
    }

    [Fact]
    public async Task LoginAllowsOnlyPost()
    {
        using var response = await fixture.Client.GetAsync("/login");
        Assert.Equal(HttpStatusCode.MethodNotAllowed, response.StatusCode);
        Assert.Equal("POST", Assert.Single(response.Content.Headers.Allow));
    }

    [Theory]
    [InlineData("")]
    [InlineData("null")]
    [InlineData("[]")]
    [InlineData("{}")]
    [InlineData("{")]
    [InlineData("""{"username":"admin"}""")]
    [InlineData("""{"username":"admin","password":null}""")]
    [InlineData("""{"username":"admin","password":""}""")]
    [InlineData("""{"username":"admin","password":"  "}""")]
    [InlineData("""{"username":"admin","password":42}""")]
    [InlineData("""{"password":"x"}""")]
    [InlineData("""{"username":null,"password":"x"}""")]
    [InlineData("""{"username":"","password":"x"}""")]
    [InlineData("""{"username":"  ","password":"x"}""")]
    [InlineData("""{"username":false,"password":"x"}""")]
    public async Task InvalidBodyReturnsBadRequest(string body)
    {
        using var content = new StringContent(body, Encoding.UTF8, "application/json");
        using var response = await fixture.Client.PostAsync("/login", content);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.DoesNotContain("accessToken", await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("admin")]
    [InlineData("unknown")]
    public async Task InvalidCredentialsReturnEmptyForbidden(string username)
    {
        var password = username == "admin" ? fixture.Password + "!" : fixture.Password;
        using var response = await fixture.Client.PostAsJsonAsync("/login", new { username, password });
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Empty(await response.Content.ReadAsByteArrayAsync());
    }

    [Fact]
    public async Task AdminReceivesSignedAccessToken()
    {
        using var response = await fixture.Client.PostAsJsonAsync("/login", new { username = "admin", password = fixture.Password });
        await AssertTokenAsync(response, fixture.Key, "admin", "admin");
    }

    private static async Task AssertTokenAsync(HttpResponseMessage response, byte[] key, string username, string role)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var token = body.GetProperty("accessToken").GetString();
        var validation = await new JsonWebTokenHandler().ValidateTokenAsync(token, new TokenValidationParameters
        {
            IssuerSigningKey = new SymmetricSecurityKey(key),
            ValidateIssuerSigningKey = true,
            ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
            ValidIssuer = "AcuityClubAccounting",
            ValidAudience = "AcuityClubAccounting.Api",
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        });
        Assert.True(validation.IsValid);
        var jwt = Assert.IsType<JsonWebToken>(validation.SecurityToken);
        Assert.Equal(TimeSpan.FromMinutes(15), jwt.ValidTo - jwt.IssuedAt);
        Assert.Equal(username, jwt.GetClaim("username").Value);
        Assert.Equal(role, jwt.GetClaim("role").Value);
    }

    [Fact]
    public async Task CredentialsOnlyWorkInConfiguredDatabase()
    {
        var other = new LoginFixture();
        await other.InitializeAsync();
        try
        {
            var user = new User { Username = "member", Role = "reader" };
            user.PasswordHash = new PasswordHasher<User>().HashPassword(user, other.Password);
            await using var db = other.OpenDatabase();
            db.Users.Add(user);
            await db.SaveChangesAsync();

            var credentials = new { username = user.Username, password = other.Password };
            using var accepted = await other.Client.PostAsJsonAsync("/login", credentials);
            await AssertTokenAsync(accepted, other.Key, user.Username, user.Role);
            using var rejected = await fixture.Client.PostAsJsonAsync("/login", credentials);
            Assert.Equal(HttpStatusCode.Forbidden, rejected.StatusCode);
            Assert.Empty(await rejected.Content.ReadAsByteArrayAsync());
        }
        finally
        {
            await other.DisposeAsync();
        }
    }
}
