using System.Text.Json.Serialization;
using PhcCatalog.Api.Catalog;
using PhcCatalog.Api.Data;
using PhcCatalog.Api.Options;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddOptions<CatalogOptions>()
    .Bind(builder.Configuration.GetSection(CatalogOptions.SectionName))
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services.AddSingleton<ISqlConnectionFactory, SqlConnectionFactory>();
builder.Services.AddSingleton(new CampaignPricing(builder.Configuration.GetValue("SegundaCampanha:Ativa", true)));
builder.Services.AddSingleton<ICatalogRepository, CatalogRepository>();
builder.Services.AddSingleton<ICatalogService, CatalogService>();
builder.Services.AddMemoryCache();
builder.Services.AddProblemDetails();

builder.Services.ConfigureHttpJsonOptions(o =>
{
    // Bands travel as "Available", not as 2. A storefront should never map integers to stock levels.
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
    o.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
});

var allowedOrigins = builder.Configuration
    .GetSection($"{CatalogOptions.SectionName}:AllowedOrigins")
    .Get<string[]>() ?? [];

builder.Services.AddCors(o => o.AddDefaultPolicy(policy =>
{
    if (allowedOrigins.Length > 0)
    {
        policy.WithOrigins(allowedOrigins).AllowAnyHeader().WithMethods("GET");
    }
}));

// Read-only catalogue and availability over PHC CS Web.
// Reads ecom.* views only; never touches a PHC table directly.
builder.Services.AddOpenApi();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors();

if (app.Environment.IsDevelopment())
{
    // Served at /openapi/v1.json — point Scalar, Postman or Insomnia at it.
    app.MapOpenApi();
}

app.MapCatalogEndpoints();

app.Run();
