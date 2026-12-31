using System.Text.Json;

PlaceOrderResult placed = new Order(42, 99.90m);          // implicit conversion from a case type
PlaceOrderResult rejected = new OutOfStock("SKU-7");
Console.WriteLine(Describe(placed));
Console.WriteLine(Describe(rejected));
Console.WriteLine(JsonSerializer.Serialize(rejected));

PlaceOrderResult nothing = default;                       // a union is a struct: default has no case
Console.WriteLine($"default is null: {nothing is null}");
try { Describe(nothing); }
catch (Exception ex) { Console.WriteLine($"default in the switch: {ex.GetType().Name}"); }

try { JsonSerializer.Deserialize<PlaceOrderResult>("""{"Sku":"SKU-7"}"""); }
catch (JsonException) { Console.WriteLine("reading it back: JsonException"); }

Reading reading = 5;
Console.WriteLine($"int case stored as: {((System.Runtime.CompilerServices.IUnion)reading).Value!.GetType().Name}");

Console.WriteLine(Label(new Shipped("TRK-1")));

static string Describe(PlaceOrderResult result) => result switch
{
    Order o           => $"order {o.Id} placed",
    OutOfStock s      => $"{s.Sku} is out of stock",
#if !FORGET_UNION
    PaymentDeclined d => $"payment declined: {d.Reason}",
#endif
};                                                        // no `_` arm: the compiler checks the list

static string Label(DeliveryState state) => state switch
{
    Packing     => "being packed",
    Shipped s   => $"on its way, {s.TrackingNumber}",
#if !FORGET_CLOSED
    Delivered d => $"delivered {d.At:yyyy-MM-dd}",
#endif
};

public record Order(int Id, decimal Total);
public record OutOfStock(string Sku);
public record PaymentDeclined(string Reason);

public union PlaceOrderResult(Order, OutOfStock, PaymentDeclined);

public union Reading(int, string);

public closed record DeliveryState;                       // subtypes only in this assembly
public sealed record Packing : DeliveryState;
public sealed record Shipped(string TrackingNumber) : DeliveryState;
public sealed record Delivered(DateOnly At) : DeliveryState;
