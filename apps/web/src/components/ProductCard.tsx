import { Link } from 'react-router-dom';
import type { MarketProduct } from '../types/trackback';

interface ProductCardProps {
  product: MarketProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className="group flex flex-col justify-between rounded-2xl bg-[#141414] border border-white/8 hover:border-[#DB19DF]/45 p-3 transition-colors">
      <Link
        to={`/community/product/${product.id}`}
        className="flex flex-col items-center text-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB19DF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0E0E]"
      >
        <div className="w-full aspect-square flex items-center justify-center overflow-hidden rounded-xl bg-[#0F0F0F]/80 p-2 mb-2.5">
          <img
            src={product.image}
            alt={product.title}
            className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
            loading="lazy"
          />
        </div>
        <h3 className="text-xs sm:text-[13px] font-bold text-white leading-snug line-clamp-2 min-h-[2.25rem] flex items-center justify-center">
          {product.title}
        </h3>
        <p className="mt-1 text-[11px] font-medium text-[#ABABAB]">{product.priceLabel}</p>
      </Link>

      <Link
        to={`/community/product/${product.id}`}
        className="mt-2.5 inline-flex w-full items-center justify-center rounded-full bg-[#1E1621] border border-[#DB19DF]/25 hover:border-[#DB19DF]/70 hover:bg-[#DB19DF]/20 py-1.5 text-[11px] font-bold text-[#DB19DF] transition-colors"
      >
        Buy it now
      </Link>
    </article>
  );
}
