namespace MDRN_HATS.Application.Contracts;

/// <summary>Variant data used when creating or updating a product.</summary>
public sealed record ProductVariantInput(string Color, string Size, int Stock, string Sku);

/// <summary>Image data used when creating or updating a product.</summary>
public sealed record ProductImageInput(string Url, string AltText, int SortOrder);

/// <summary>Payload for creating a product.</summary>
public sealed record CreateProductRequest(
    string Name,
    string Description,
    decimal BasePrice,
    IReadOnlyList<ProductVariantInput> Variants,
    IReadOnlyList<ProductImageInput> Images);

/// <summary>Payload for updating a product.</summary>
public sealed record UpdateProductRequest(
    string Name,
    string Description,
    decimal BasePrice,
    IReadOnlyList<ProductVariantInput> Variants,
    IReadOnlyList<ProductImageInput> Images,
    bool Active = true);

/// <summary>Product details returned to the storefront and admin panel.</summary>
public sealed record ProductResponse(
    Guid Id,
    string Name,
    string Description,
    decimal BasePrice,
    IReadOnlyList<ProductVariantInput> Variants,
    IReadOnlyList<ProductImageInput> Images,
    bool Active);

/// <summary>Public URL of an uploaded product image.</summary>
public sealed record ProductImageUploadResponse(string Url);
