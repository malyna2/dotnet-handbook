using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

var builder = Host.CreateApplicationBuilder(args);
builder.Services.AddHostedService<BrokenWorker>();
await builder.Build().RunAsync();
Console.WriteLine("RunAsync completed normally");

class BrokenWorker : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await Task.Delay(100, stoppingToken);
        throw new InvalidOperationException("the queue is gone");
    }
}
