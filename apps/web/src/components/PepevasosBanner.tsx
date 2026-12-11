export function PepevasosBanner({ className = '' }: { className?: string }) {
  return (
    <div className={`overflow-hidden rounded-xl border border-white/10 bg-[#161616] ${className}`}>
      <img
        src="/assets/banner-pepevasos.png"
        alt="Promoción Paquete Pepevasos Pollo Pepe"
        className="w-full h-auto object-cover block"
        loading="lazy"
      />
    </div>
  );
}
