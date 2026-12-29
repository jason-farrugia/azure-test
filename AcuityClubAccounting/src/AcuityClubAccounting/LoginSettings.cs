namespace AcuityClubAccounting;

internal static class LoginSettings
{
    public static string Connection(IConfiguration settings)
    {
        var connection = settings.GetConnectionString("DefaultConnection");
        return !string.IsNullOrWhiteSpace(connection) ? connection
            : throw new InvalidOperationException("ConnectionStrings:DefaultConnection is required.");
    }

    public static byte[] SigningKey(IConfiguration settings)
    {
        var value = settings["Jwt:SigningKey"] ?? string.Empty;
        var bytes = new byte[value.Length];
        if (!Convert.TryFromBase64String(value, bytes, out var length) || length < 32)
        {
            throw new InvalidOperationException("Jwt:SigningKey requires at least 32 Base64-encoded bytes.");
        }
        return bytes[..length];
    }
}
