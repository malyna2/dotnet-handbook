using System.Diagnostics;

await Endpoint.HandleAsync();

static class Endpoint
{
    public static async Task HandleAsync() => await Service.LoadAsync();
}

static class Service
{
    public static async Task LoadAsync()
    {
        Print("before the first suspension");
        await Task.Delay(10);
        Print("after resuming");
    }

    static void Print(string when)
    {
        var frames = new StackTrace(1).GetFrames();
        Console.WriteLine($"{when}: {frames.Length} frames");
        foreach (var f in frames)
            Console.WriteLine($"  {f.GetMethod()?.DeclaringType?.Name}.{f.GetMethod()?.Name}");
    }
}
