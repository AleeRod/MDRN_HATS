namespace MDRN_HATS.Application.Interfaces;

public interface IProductImageStorage
{
    Task<string> UploadAsync(Stream imageStream, CancellationToken cancellationToken);
}
