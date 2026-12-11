type ProductArtworkProps = {
  imageUrl?: string
  alt: string
  className?: string
}

export function ProductArtwork({ imageUrl, alt, className = '' }: ProductArtworkProps) {
  return (
    <div className={`relative grid place-items-center overflow-hidden bg-[#dedbd3] ${className}`}>
      {imageUrl ? (
        <img src={imageUrl} alt={alt} loading="lazy" className="absolute inset-0 size-full object-cover" />
      ) : (
        <div aria-hidden="true" className="relative h-[64%] w-[76%] -rotate-3">
          <div className="absolute bottom-[14%] left-1/2 h-[68%] w-[68%] -translate-x-1/2 rounded-t-[48%] rounded-b-[18%] bg-[#101010] shadow-[0_30px_50px_rgba(0,0,0,.22)]" />
          <div className="absolute bottom-[14%] left-[12%] h-[28%] w-[76%] rounded-[50%] bg-[#101010]" />
          <div className="absolute bottom-[19%] left-[42%] h-[39%] w-[16%] rounded-t-full border-l border-r border-white/10" />
        </div>
      )}
    </div>
  )
}
