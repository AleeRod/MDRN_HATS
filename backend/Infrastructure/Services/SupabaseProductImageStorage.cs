using System.Net.Http.Headers;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MDRN_HATS.Application.Exceptions;
using MDRN_HATS.Application.Interfaces;
using MDRN_HATS.Application.Validation;

namespace MDRN_HATS.Infrastructure.Services;

public sealed class SupabaseProductImageStorage(
    HttpClient httpClient,
    IConfiguration configuration,
    ILogger<SupabaseProductImageStorage> logger) : IProductImageStorage
{
    public async Task<string> UploadAsync(Stream imageStream, CancellationToken cancellationToken)
    {
        await using var memoryStream = new MemoryStream();
        await imageStream.CopyToAsync(memoryStream, cancellationToken);
        if (memoryStream.Length is 0 or > ProductImageUploadRules.MaximumImageSizeBytes)
        {
            throw new AppException("Image files must be between 1 byte and 2 MB.", 413);
        }

        var imageBytes = memoryStream.ToArray();
        if (!ProductImageUploadRules.TryDetectFormat(imageBytes, out var contentType, out var extension))
        {
            throw new AppException("Only JPEG, PNG, and WebP images are supported.", 415);
        }

        var projectUrl = configuration["Supabase:Url"]?.TrimEnd('/');
        var secretKey = configuration["Supabase:SecretKey"];
        var bucket = configuration["Supabase:ProductImagesBucket"] ?? "product-images";
        if (!Uri.TryCreate(projectUrl, UriKind.Absolute, out var projectUri) ||
            projectUri.Scheme is not ("https" or "http") ||
            string.IsNullOrWhiteSpace(secretKey) ||
            string.IsNullOrWhiteSpace(bucket))
        {
            throw new AppException("Product image storage is not configured.", 503);
        }

        var objectName = $"{Guid.NewGuid():N}{extension}";
        var encodedBucket = Uri.EscapeDataString(bucket);
        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            $"{projectUri.AbsoluteUri.TrimEnd('/')}/storage/v1/object/{encodedBucket}/{objectName}");
        request.Headers.TryAddWithoutValidation("apikey", secretKey);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", secretKey);
        request.Content = new ByteArrayContent(imageBytes);
        request.Content.Headers.ContentType = new MediaTypeHeaderValue(contentType);

        using var response = await httpClient.SendAsync(
            request,
            HttpCompletionOption.ResponseHeadersRead,
            cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning(
                "Supabase Storage rejected a product image upload with status {StatusCode}.",
                (int)response.StatusCode);
            throw new AppException("Could not upload the image. Verify the product image bucket settings.", 502);
        }

        return $"{projectUri.AbsoluteUri.TrimEnd('/')}/storage/v1/object/public/{encodedBucket}/{objectName}";
    }
}
