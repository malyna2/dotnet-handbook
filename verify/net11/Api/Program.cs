using System.ComponentModel.DataAnnotations;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<IUserDirectory, UserDirectory>();
builder.Services.AddValidation();
if (args.Contains("--openapi31"))
    builder.Services.AddOpenApi(options => options.OpenApiVersion = OpenApiSpecVersion.OpenApi3_1);
else
    builder.Services.AddOpenApi();

var app = builder.Build();
app.MapOpenApi();
app.MapPost("/users", (RegisterUser request) => Results.Ok(request.Email));
app.MapGet("/value/{id:int}", (int id) => id == 1 ? new Found(1, "Ada") : (Lookup)new Gone("deleted"));
app.Run();

public record Found(int Id, string Name);
public record Gone(string Reason);
public union Lookup(Found, Gone);

public class RegisterUser
{
    [Required, EmailAddress, UniqueEmail]
    public string Email { get; set; } = "";
}

public sealed class UniqueEmailAttribute : AsyncValidationAttribute
{
    protected override async Task<ValidationResult?> IsValidAsync(
        object? value, ValidationContext context, CancellationToken cancellationToken)
    {
        var users = context.GetRequiredService<IUserDirectory>();
        return value is string email && await users.ExistsAsync(email, cancellationToken)
            ? new ValidationResult("That email is already registered.")
            : ValidationResult.Success;
    }

    protected override ValidationResult? IsValid(object? value, ValidationContext context) =>
        throw new InvalidOperationException("This rule does I/O; validate it asynchronously.");
}

public interface IUserDirectory
{
    Task<bool> ExistsAsync(string email, CancellationToken ct);
}

class UserDirectory : IUserDirectory
{
    public async Task<bool> ExistsAsync(string email, CancellationToken ct)
    {
        await Task.Delay(5, ct);
        return email == "taken@example.com";
    }
}
