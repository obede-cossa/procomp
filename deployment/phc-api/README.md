# PhcCatalog API — IIS deployment

The publish directory contains a successful framework-dependent .NET 10 Release build, including the generated IIS web.config. Development settings have been removed and the packaged connection string is blank. The source configuration has not been modified.

## Server setup

1. Install the IIS Web Server role and IIS Management Console on a supported Windows Server version.
2. Install the latest .NET 10 Windows Hosting Bundle from https://dotnet.microsoft.com/en-us/download/dotnet/10.0 after installing IIS. If IIS was installed afterward, repair the Hosting Bundle. Coordinate the required IIS/server restart with other hosted applications.
3. Extract the package to a dedicated directory such as C:\inetpub\PhcCatalog.Api. The DLL and web.config must be directly inside that directory.
4. Create a dedicated IIS application pool named PhcCatalog.Api. Set .NET CLR Version to No Managed Code, Integrated pipeline, and Enable 32-Bit Applications to False for an x64 server/runtime.
5. Grant IIS AppPool\PhcCatalog.Api Read & Execute access to the application directory. Do not grant write permission to the full directory.
6. Before starting the site, securely configure Catalog__ConnectionString as an environment variable on this application pool, or set Catalog:ConnectionString in a server-only appsettings.Production.json. Use a PHC read-only SQL login with access to the required ecom views. Development user secrets are not loaded in Production. Restrict access to any file containing credentials to administrators and the application pool identity.
7. If using SQL integrated authentication, grant the actual application pool/domain service identity read access in SQL Server; the developer's Windows identity is not used on the server. Ensure the SQL server is reachable and its TLS certificate is trusted.
8. Create an IIS website using this directory and application pool. Configure the intended hostname and HTTPS binding with its certificate. If updating an existing deployment, back up its files and server-only settings and stop only its dedicated app pool while replacing files. Preserve the server-only configuration.
9. Configure DNS and the required firewall access. Use HTTPS for public traffic. Set AllowedHosts to the API hostname. Configure Catalog:AllowedOrigins with exact storefront origins only if browsers call the API directly.
10. Start/recycle the dedicated pool and test https://YOUR-API-HOST/health and /catalog/products?pageSize=1. A successful /health response verifies database readiness. The root URL can return 404; OpenAPI is available only in Development.
11. Set PHC_API_BASE_URL on the Next.js frontend server to the deployed API base URL, without /catalog, and restart/redeploy the frontend.

## Troubleshooting

- Startup failure: inspect Windows Event Viewer, Application logs. Check the .NET 10 Hosting Bundle and Catalog:ConnectionString first.
- HTTP 503 from /health: inspect application logs and SQL connectivity, permissions, and ecom views.
- For temporary startup diagnostics, enable stdout logging in web.config and grant write access only to the logs directory. Disable it again after diagnosis.

Deployment to the target server and live database validation are still pending server details and access.

## Segunda campanha de 21 anos

As 23 percentagens ficam em `src/Catalog/CampaignPricing.cs`. A campanha fica activa por omissão. O preço base vem de `ecom.vw_products.price` e deve ser o preço antes da campanha. A API calcula o preço final na consulta de leitura da loja, antes de filtrar, ordenar e paginar. Uma referência abreviada só recebe desconto quando corresponde a um único artigo do catálogo completo.

A lista e o detalhe devolvem `originalPrice`, `discountPercent` e `price` (valor final em MT). Para terminar a campanha, definir `SegundaCampanha__Ativa=false` e reiniciar a API.
