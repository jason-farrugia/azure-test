using AcuityClubAccounting;
using AcuityClubAccounting.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
var settings = builder.Configuration;
builder.Services.AddControllers();
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddDbContext<AccountingContext>(options =>
{
    options.UseSqlServer(LoginSettings.Connection(settings));
    AdminSeed.Configure(options, settings);
});
builder.Services.AddSingleton(_ => new SigningCredentials(
    new SymmetricSecurityKey(LoginSettings.SigningKey(settings)), SecurityAlgorithms.HmacSha256));

var app = builder.Build();
LoginSettings.Connection(settings);
_ = app.Services.GetRequiredService<SigningCredentials>();
await using (var scope = app.Services.CreateAsyncScope())
{
    await scope.ServiceProvider.GetRequiredService<AccountingContext>().Database.MigrateAsync();
}

app.MapControllers();
await app.RunAsync();

public partial class Program;
