using System.Data.Common;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Options;
using PhcCatalog.Api.Options;

namespace PhcCatalog.Api.Data;

public interface ISqlConnectionFactory
{
    Task<DbConnection> OpenAsync(CancellationToken ct);
}

/// <summary>
/// Hands out open connections to the PHC database. The only place in the app that
/// knows a connection string exists.
/// </summary>
public sealed class SqlConnectionFactory(IOptions<CatalogOptions> options) : ISqlConnectionFactory
{
    private readonly string _connectionString = options.Value.ConnectionString;

    public async Task<DbConnection> OpenAsync(CancellationToken ct)
    {
        var connection = new SqlConnection(_connectionString);
        try
        {
            await connection.OpenAsync(ct).ConfigureAwait(false);
            return connection;
        }
        catch
        {
            await connection.DisposeAsync().ConfigureAwait(false);
            throw;
        }
    }
}
