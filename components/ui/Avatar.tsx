export default function Avatar({ src, alt, fallback, size=40 }:{
  src?: string|null; alt?: string; fallback?: string; size?: number
}){
  const s = { width:size, height:size } as any;
  return (
    <div className="rounded-full overflow-hidden ring-2 ring-[#E7006F]/40" style={s}>
      {src ? <img src={src} alt={alt??""} className="w-full h-full object-cover"/>
            : <div className="w-full h-full grid place-items-center bg-white/10 text-white/80">
                {(fallback??"?").slice(0,1).toUpperCase()}
              </div>}
    </div>
  )
}
