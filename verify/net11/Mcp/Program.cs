using System.Collections.Concurrent;
using System.ComponentModel;
using ModelContextProtocol.Client;
using ModelContextProtocol.Server;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<BasketStore>();
builder.Services
    .AddMcpServer()
    .WithHttpTransport()              // SDK 2.x: stateless unless you ask for sessions
    .WithTools<BasketTools>();

var app = builder.Build();
app.MapMcp("/mcp");
app.Urls.Add("http://127.0.0.1:5199");
await app.StartAsync();

await using var client = await McpClient.CreateAsync(
    new HttpClientTransport(new() { Endpoint = new Uri("http://127.0.0.1:5199/mcp") }));
Console.WriteLine($"protocol {client.NegotiatedProtocolVersion}, session id: {client.SessionId ?? "none"}");
var id = Text(await client.CallToolAsync("create_basket", new Dictionary<string, object?>()));
Console.WriteLine(Text(await client.CallToolAsync("add_item", new Dictionary<string, object?> { ["basketId"] = id, ["sku"] = "SKU-7" })));
Console.WriteLine(Text(await client.CallToolAsync("add_item", new Dictionary<string, object?> { ["basketId"] = "someone-elses", ["sku"] = "SKU-7" })));
await app.StopAsync();

static string Text(ModelContextProtocol.Protocol.CallToolResult r) =>
    ((ModelContextProtocol.Protocol.TextContentBlock)r.Content[0]).Text;

[McpServerToolType]
public class BasketTools(BasketStore baskets)
{
    [McpServerTool, Description("Create a basket. Pass the returned id to the other basket tools.")]
    public string CreateBasket() => baskets.Create();

    [McpServerTool, Description("Add one item to a basket.")]
    public string AddItem(
        [Description("The id returned by create_basket")] string basketId,
        [Description("Product SKU")] string sku) =>
        baskets.TryAdd(basketId, sku, out var count) ? $"{count} item(s) in the basket" : "No such basket.";
}

public class BasketStore   // in production: a database or Redis, keyed by user as well as id
{
    readonly ConcurrentDictionary<string, List<string>> _baskets = new();

    public string Create()
    {
        var id = Guid.NewGuid().ToString("N");
        _baskets[id] = [];
        return id;
    }

    public bool TryAdd(string id, string sku, out int count)
    {
        count = 0;
        if (!_baskets.TryGetValue(id, out var items)) return false;
        lock (items) { items.Add(sku); count = items.Count; }
        return true;
    }
}
