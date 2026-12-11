import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  createProduct,
  deleteProduct,
  getAdminProducts,
  uploadProductImage,
  updateProduct,
  type Product,
  type ProductImage,
  type ProductInput,
  type ProductVariant,
} from '../../shared/api/products'
import { clearAuthSession } from '../../shared/api/client'

type ProductDraft = {
  name: string
  description: string
  basePrice: string
  active: boolean
  variants: ProductVariant[]
  images: ProductImage[]
}

type ProductFilter = 'all' | 'active' | 'inactive'

type SelectedImage = {
  id: string
  file: File
  previewUrl: string
}

const emptyDraft: ProductDraft = {
  name: '',
  description: '',
  basePrice: '19990',
  active: true,
  variants: [{ color: 'Negro', size: 'Única', stock: 0, sku: '' }],
  images: [],
}

const currency = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  maximumFractionDigits: 0,
})

export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [filter, setFilter] = useState<ProductFilter>('all')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft)
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([])
  const [draggingImages, setDraggingImages] = useState(false)
  const selectedImagesRef = useRef<SelectedImage[]>([])

  useEffect(() => () => {
    selectedImagesRef.current.forEach((image) => URL.revokeObjectURL(image.previewUrl))
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getAdminProducts(controller.signal)
      .then(setProducts)
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(requestError instanceof Error ? requestError.message : 'No se pudieron cargar los productos.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [])

  function openEditor(product?: Product) {
    clearSelectedImages()
    setError('')
    setEditingProduct(product ?? null)
    setDraft(product
      ? {
          name: product.name,
          description: product.description,
          basePrice: String(product.basePrice),
          active: product.active,
          variants: product.variants.length > 0
            ? product.variants.map((variant) => ({ ...variant }))
            : [{ color: '', size: '', stock: 0, sku: '' }],
          images: product.images.map((image) => ({ ...image })),
        }
      : { ...emptyDraft, variants: emptyDraft.variants.map((variant) => ({ ...variant })), images: [] })
    setEditorOpen(true)
  }

  function clearSelectedImages() {
    selectedImagesRef.current.forEach((image) => URL.revokeObjectURL(image.previewUrl))
    selectedImagesRef.current = []
    setSelectedImages([])
  }

  function addSelectedImages(files: FileList | File[]) {
    const incoming = Array.from(files)
    const accepted: File[] = []
    let rejectedType = false
    incoming.forEach((file) => {
      const supportedType = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
        || /\.(jpe?g|png|webp)$/i.test(file.name)
      if (supportedType) {
        accepted.push(file)
      } else {
        rejectedType = true
      }
    })
    const oversized = accepted.some((file) => file.size > 2 * 1024 * 1024)
    const validFiles = accepted.filter((file) => file.size > 0 && file.size <= 2 * 1024 * 1024)
    const newImages = validFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
    }))
    const nextImages = [...selectedImagesRef.current, ...newImages]
    selectedImagesRef.current = nextImages
    setSelectedImages(nextImages)

    if (rejectedType) {
      setError('Solo se permiten imágenes JPG, PNG o WebP.')
    } else if (oversized || validFiles.length !== accepted.length) {
      setError('Cada imagen debe pesar más de 0 y como máximo 2 MB.')
    } else {
      setError('')
    }
  }

  function removeSelectedImage(imageId: string) {
    const removed = selectedImagesRef.current.find((image) => image.id === imageId)
    if (removed) {
      URL.revokeObjectURL(removed.previewUrl)
    }
    const nextImages = selectedImagesRef.current.filter((image) => image.id !== imageId)
    selectedImagesRef.current = nextImages
    setSelectedImages(nextImages)
  }

  function handleImageDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDraggingImages(false)
    if (event.dataTransfer.files.length > 0) {
      addSelectedImages(event.dataTransfer.files)
    }
  }

  function closeEditor() {
    clearSelectedImages()
    setEditorOpen(false)
  }

  function updateVariant(index: number, field: 'color' | 'size' | 'stock' | 'sku', value: string) {
    setDraft((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) => {
        if (variantIndex !== index) {
          return variant
        }
        return field === 'stock'
          ? { ...variant, stock: Number(value) }
          : { ...variant, [field]: value }
      }),
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!Number.isFinite(Number(draft.basePrice)) || Number(draft.basePrice) <= 0) {
      setError('El precio tiene que ser mayor que 0.')
      return
    }
    setSaving(true)

    const storedImages = draft.images
      .filter((image) => image.url.trim())
      .map((image) => ({ ...image, url: image.url.trim(), altText: image.altText.trim() }))

    try {
      const uploadedImages = await Promise.all(selectedImages.map(async ({ file }) => {
        const uploaded = await uploadProductImage(file)
        return {
          url: uploaded.url,
          altText: draft.name.trim(),
          sortOrder: 0,
        }
      }))
      const productInput: ProductInput = {
        name: draft.name.trim(),
        description: draft.description.trim(),
        basePrice: Number(draft.basePrice),
        active: draft.active,
        variants: draft.variants.map((variant) => ({
          ...variant,
          color: variant.color.trim(),
          size: variant.size.trim(),
          sku: variant.sku.trim(),
        })),
        images: [...storedImages, ...uploadedImages]
          .map((image, index) => ({ ...image, sortOrder: index })),
      }
      if (editingProduct) {
        const updated = await updateProduct(editingProduct.id, productInput)
        setProducts((current) => current.map((product) => product.id === updated.id ? updated : product))
      } else {
        const { active: _active, ...createInput } = productInput
        const created = await createProduct(createInput)
        setProducts((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)))
      }
      closeEditor()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'No se pudo guardar el producto.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(product: Product) {
    const confirmed = window.confirm(
      `¿Desactivar "${product.name}"? Dejará de aparecer en la tienda; podrás reactivarlo después.`,
    )
    if (!confirmed) {
      return
    }

    setError('')
    setDeletingId(product.id)
    try {
      await deleteProduct(product.id)
      setProducts((current) => current.map((item) =>
        item.id === product.id ? { ...item, active: false } : item))
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'No se pudo desactivar el producto.')
    } finally {
      setDeletingId(null)
    }
  }

  async function handleReactivate(product: Product) {
    setError('')
    setDeletingId(product.id)
    try {
      const updated = await updateProduct(product.id, { ...product, active: true })
      setProducts((current) => current.map((item) => item.id === updated.id ? updated : item))
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'No se pudo reactivar el producto.')
    } finally {
      setDeletingId(null)
    }
  }

  const visibleProducts = products.filter((product) =>
    filter === 'all' || product.active === (filter === 'active'))

  return (
    <section className="min-h-[70vh] bg-[#f4f3ef] px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-5 border-b border-black/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link to="/admin" className="text-xs font-semibold uppercase tracking-[0.16em] text-black/45 hover:text-black">
              ← Panel admin
            </Link>
            <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.24em] text-black/40">Tienda MDRN / Administración</p>
            <h1 className="mt-2 text-4xl font-black uppercase tracking-[-0.06em] sm:text-5xl">Productos</h1>
            <p className="mt-2 text-sm text-black/55">{products.length} productos registrados</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => openEditor()}
              className="bg-[#111] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-black/75"
            >
              + Agregar producto
            </button>
            <button
              type="button"
              onClick={() => { clearAuthSession(); window.location.assign('/admin/login') }}
              className="border border-black/20 px-4 py-3 text-xs font-bold uppercase tracking-[0.12em] hover:bg-black/5"
            >
              Cerrar sesión
            </button>
          </div>
        </div>

        {error && <p className="mt-5 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
        {loadError && <p className="mt-5 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{loadError}</p>}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2" aria-label="Filtrar productos">
            {([
              ['all', 'Todos'],
              ['active', 'Activos'],
              ['inactive', 'Inactivos'],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={`px-4 py-2 text-xs font-semibold transition-colors ${
                  filter === value ? 'bg-[#111] text-white' : 'bg-white text-black/60 hover:bg-black/5'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-xs text-black/45">{visibleProducts.length} resultados</span>
        </div>

        <div className="mt-4 overflow-hidden border border-black/10 bg-white">
          {loading ? (
            <p className="px-5 py-12 text-center text-sm text-black/50">Cargando productos…</p>
          ) : visibleProducts.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <p className="font-semibold">No hay productos en esta vista.</p>
              <button type="button" onClick={() => openEditor()} className="mt-3 text-sm underline underline-offset-4">
                Agregar el primer producto
              </button>
            </div>
          ) : (
            <>
              <div className="hidden grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto] gap-4 border-b border-black/10 bg-[#faf9f6] px-5 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-black/45 md:grid">
                <span>Producto</span><span>Precio</span><span>Stock</span><span>Estado</span><span>Acciones</span>
              </div>
              <ul className="divide-y divide-black/10">
                {visibleProducts.map((product) => {
                  const stock = product.variants.reduce((total, variant) => total + variant.stock, 0)
                  const image = product.images[0]
                  return (
                    <li key={product.id} className="grid gap-4 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto] md:items-center">
                      <div className="flex min-w-0 items-center gap-4">
                        {image
                          ? <img src={image.url} alt={image.altText || product.name} className="size-16 shrink-0 bg-[#f4f3ef] object-cover" />
                          : <div className="grid size-16 shrink-0 place-items-center bg-[#f4f3ef] text-[9px] font-bold tracking-widest text-black/30">MDRN</div>}
                        <div className="min-w-0">
                          <p className="truncate font-bold uppercase tracking-wide">{product.name}</p>
                          <p className="mt-1 line-clamp-2 text-xs text-black/50">{product.description || 'Sin descripción'}</p>
                        </div>
                      </div>
                      <div className="text-sm font-semibold">{currency.format(product.basePrice)}</div>
                      <div className="text-sm">{stock}</div>
                      <div>
                        <span className={`inline-flex px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          product.active ? 'bg-green-100 text-green-800' : 'bg-black/5 text-black/45'
                        }`}>
                          {product.active ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold uppercase tracking-wider">
                        <button type="button" onClick={() => openEditor(product)} className="underline underline-offset-4">
                          Editar
                        </button>
                        {product.active ? (
                          <button
                            type="button"
                            onClick={() => void handleDelete(product)}
                            disabled={deletingId === product.id}
                            className="text-red-700 underline underline-offset-4 disabled:opacity-50"
                          >
                            {deletingId === product.id ? 'Guardando…' : 'Desactivar'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleReactivate(product)}
                            disabled={deletingId === product.id}
                            className="underline underline-offset-4 disabled:opacity-50"
                          >
                            {deletingId === product.id ? 'Guardando…' : 'Reactivar'}
                          </button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/55 px-3 py-6 sm:grid sm:place-items-center sm:p-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-editor-title"
            className="mx-auto w-full max-w-3xl bg-[#f8f7f3] shadow-2xl"
          >
            <form onSubmit={handleSubmit}>
              <div className="flex items-start justify-between border-b border-black/10 px-5 py-5 sm:px-8">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/40">
                    {editingProduct ? 'Productos / Editar' : 'Inventario / Nuevo'}
                  </p>
                  <h2 id="product-editor-title" className="mt-2 text-2xl font-black uppercase tracking-[-0.05em]">
                    {editingProduct ? 'Editar producto' : 'Agregar producto'}
                  </h2>
                </div>
                <button type="button" aria-label="Cerrar formulario" onClick={closeEditor} className="px-2 text-2xl leading-none">
                  ×
                </button>
              </div>

              <div className="max-h-[70vh] space-y-7 overflow-y-auto px-5 py-6 sm:px-8">
                {error && <p className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
                <fieldset className="space-y-4">
                  <legend className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-black/45">Información</legend>
                  <label className="block text-xs font-semibold uppercase tracking-wider">
                    Nombre
                    <input
                      required
                      maxLength={200}
                      value={draft.name}
                      onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                      className="mt-2 w-full border border-black/15 bg-white px-3 py-3 text-sm font-normal normal-case tracking-normal outline-none focus:border-black"
                    />
                  </label>
                  <label className="block text-xs font-semibold uppercase tracking-wider">
                    Descripción
                    <textarea
                      maxLength={4000}
                      rows={4}
                      value={draft.description}
                      onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                      className="mt-2 w-full resize-y border border-black/15 bg-white px-3 py-3 text-sm font-normal normal-case tracking-normal outline-none focus:border-black"
                    />
                  </label>
                  <label className="block max-w-xs text-xs font-semibold uppercase tracking-wider">
                    Precio (₡)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={draft.basePrice}
                      onChange={(event) => setDraft((current) => ({ ...current, basePrice: event.target.value }))}
                      className="mt-2 w-full border border-black/15 bg-white px-3 py-3 text-sm font-normal normal-case tracking-normal outline-none focus:border-black"
                    />
                    {draft.basePrice !== '' && Number(draft.basePrice) <= 0 && (
                      <span className="mt-1 block text-xs font-normal normal-case tracking-normal text-red-700">
                        El precio tiene que ser mayor que 0.
                      </span>
                    )}
                  </label>
                  {editingProduct && (
                    <label className="flex items-center gap-3 text-sm">
                      <input
                        type="checkbox"
                        checked={draft.active}
                        onChange={(event) => setDraft((current) => ({ ...current, active: event.target.checked }))}
                        className="size-4 accent-black"
                      />
                      Visible en la tienda
                    </label>
                  )}
                </fieldset>

                <fieldset className="space-y-4">
                  <div className="flex items-center justify-between">
                    <legend className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/45">Variantes y stock</legend>
                    <button
                      type="button"
                      onClick={() => setDraft((current) => ({
                        ...current,
                        variants: [...current.variants, { color: '', size: '', stock: 0, sku: '' }],
                      }))}
                      className="text-xs font-semibold underline underline-offset-4"
                    >
                      + Agregar variante
                    </button>
                  </div>
                  {draft.variants.map((variant, index) => (
                    <div key={index} className="grid gap-3 border border-black/10 bg-white p-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_100px_1fr_auto]">
                      <label className="text-[10px] font-semibold uppercase tracking-wider">
                        Color
                        <input required maxLength={80} value={variant.color} onChange={(event) => updateVariant(index, 'color', event.target.value)} className="mt-1 w-full border border-black/15 px-2 py-2 text-sm font-normal normal-case tracking-normal" />
                      </label>
                      <label className="text-[10px] font-semibold uppercase tracking-wider">
                        Talla
                        <input required maxLength={40} value={variant.size} onChange={(event) => updateVariant(index, 'size', event.target.value)} className="mt-1 w-full border border-black/15 px-2 py-2 text-sm font-normal normal-case tracking-normal" />
                      </label>
                      <label className="text-[10px] font-semibold uppercase tracking-wider">
                        Stock
                        <input required type="number" min="0" step="1" value={variant.stock} onChange={(event) => updateVariant(index, 'stock', event.target.value)} className="mt-1 w-full border border-black/15 px-2 py-2 text-sm font-normal normal-case tracking-normal" />
                      </label>
                      <label className="text-[10px] font-semibold uppercase tracking-wider">
                        SKU
                        <input required maxLength={100} value={variant.sku} onChange={(event) => updateVariant(index, 'sku', event.target.value)} className="mt-1 w-full border border-black/15 px-2 py-2 text-sm font-normal normal-case tracking-normal" />
                      </label>
                      <button
                        type="button"
                        aria-label={`Quitar variante ${index + 1}`}
                        disabled={draft.variants.length === 1}
                        onClick={() => setDraft((current) => ({ ...current, variants: current.variants.filter((_, variantIndex) => variantIndex !== index) }))}
                        className="self-end px-2 py-2 text-lg text-black/45 disabled:opacity-20"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </fieldset>

                <fieldset className="space-y-4">
                  <div className="flex items-center justify-between">
                    <legend className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/45">Imágenes</legend>
                  </div>
                  <div
                    onDragEnter={(event) => { event.preventDefault(); setDraggingImages(true) }}
                    onDragOver={(event) => { event.preventDefault(); setDraggingImages(true) }}
                    onDragLeave={(event) => { event.preventDefault(); setDraggingImages(false) }}
                    onDrop={handleImageDrop}
                    className={`border-2 border-dashed px-5 py-9 text-center transition-colors ${
                      draggingImages ? 'border-black bg-black/5' : 'border-black/20 bg-white'
                    }`}
                  >
                    <label className="flex cursor-pointer flex-col items-center gap-2">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="sr-only"
                        onChange={(event) => {
                          if (event.currentTarget.files) {
                            addSelectedImages(event.currentTarget.files)
                          }
                          event.currentTarget.value = ''
                        }}
                      />
                      <span className="grid size-10 place-items-center rounded-full border border-black/15 text-xl" aria-hidden="true">↑</span>
                      <span className="text-sm font-semibold">Arrastra tus imágenes aquí</span>
                      <span className="text-xs text-black/50">o selecciónalas desde tu dispositivo</span>
                      <span className="mt-1 border border-black/20 px-4 py-2 text-[10px] font-bold uppercase tracking-wider">Seleccionar imágenes</span>
                      <span className="mt-2 text-[10px] text-black/40">JPG, PNG o WebP · máximo 2 MB por imagen</span>
                    </label>
                  </div>

                  {(draft.images.length > 0 || selectedImages.length > 0) && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {draft.images.map((image, index) => (
                        <div key={`${image.url}-${index}`} className="relative">
                          <img src={image.url} alt={image.altText || draft.name} className="aspect-square w-full bg-white object-cover" />
                          <button
                            type="button"
                            aria-label={`Quitar imagen guardada ${index + 1}`}
                            onClick={() => setDraft((current) => ({ ...current, images: current.images.filter((_, imageIndex) => imageIndex !== index) }))}
                            className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-white text-lg shadow"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      {selectedImages.map((image) => (
                        <div key={image.id} className="relative">
                          <img src={image.previewUrl} alt={draft.name || image.file.name} className="aspect-square w-full bg-white object-cover" />
                          <button
                            type="button"
                            aria-label={`Quitar ${image.file.name}`}
                            onClick={() => removeSelectedImage(image.id)}
                            className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-white text-lg shadow"
                          >
                            ×
                          </button>
                          <p className="truncate py-1 text-[10px] text-black/55">{image.file.name}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </fieldset>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-black/10 px-5 py-5 sm:flex-row sm:justify-end sm:px-8">
                <button type="button" onClick={closeEditor} className="border border-black/20 px-5 py-3 text-xs font-bold uppercase tracking-wider">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="bg-[#111] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-50">
                  {saving ? 'Guardando…' : editingProduct ? 'Guardar cambios' : 'Crear producto'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}
