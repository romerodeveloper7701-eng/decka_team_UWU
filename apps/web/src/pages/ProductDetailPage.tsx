import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftIcon, CheckCircleIcon } from '../components/Icons';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import { useTrackback } from '../context/TrackbackContext';
import { MARKET_PRODUCTS } from '../data/mockData';
import type { MarketOrder, ProductSize } from '../types/trackback';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { purchaseProduct } = useTrackback();

  const product = useMemo(
    () => MARKET_PRODUCTS.find((item) => item.id === id) ?? MARKET_PRODUCTS[3],
    [id],
  );

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<ProductSize>('L');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastOrder, setLastOrder] = useState<MarketOrder | null>(null);

  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedSize(product.sizes[1] ?? product.sizes[0]);
    setLastOrder(null);
  }, [product.id, product.sizes]);

  const relatedProducts = useMemo(() => {
    const preferredIds = [
      'atp-hoodie',
      'lightning-zip-hoodie',
      'warning-gredy-sweater',
      'warning-logo-tee',
    ];
    const others = MARKET_PRODUCTS.filter((p) => p.id !== product.id);
    const prioritized = preferredIds
      .map((pid) => others.find((p) => p.id === pid))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    for (const candidate of others) {
      if (prioritized.length >= 4) break;
      if (!prioritized.some((p) => p.id === candidate.id)) {
        prioritized.push(candidate);
      }
    }
    return prioritized.slice(0, 4);
  }, [product.id]);

  const activeImage = product.gallery[selectedImageIdx] ?? product.image;

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/community?tab=market&q=${encodeURIComponent(trimmed)}` : '/community?tab=market');
  };

  const handleBuy = () => {
    const order = purchaseProduct(product, selectedSize);
    setLastOrder(order);
  };

  return (
    <div className="max-w-[780px] mx-auto space-y-8">
      {/* Top search bar + back link */}
      <div className="max-w-[540px] mx-auto space-y-3">
        <form onSubmit={handleSearchSubmit}>
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            label="Search sound market"
            placeholder="Buscar en Sound Market..."
          />
        </form>

        <div>
          <Link
            to="/community?tab=market"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ABABAB] hover:text-white transition-colors"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Volver a Sound Market</span>
          </Link>
        </div>
      </div>

      {/* Product Main 2-Column Section (03d_APP_COMUNITY_Desktop4.png) */}
      <section
        aria-labelledby="product-title-heading"
        className="grid grid-cols-1 md:grid-cols-[310px_1fr] gap-7 sm:gap-9 items-start"
      >
        {/* Left: Showcase image + dark thumbnail strip */}
        <div className="space-y-3.5">
          <div className="aspect-square w-full rounded-2xl bg-[#111111]/80 border border-white/8 flex items-center justify-center p-4 overflow-hidden">
            <img
              src={activeImage}
              alt={`${product.title} — vista ${selectedImageIdx + 1}`}
              className="max-h-full max-w-full object-contain"
            />
          </div>

          <div
            className="rounded-xl bg-[#161616] border border-white/8 p-2.5 flex items-center gap-2.5"
            role="group"
            aria-label="Miniaturas del producto"
          >
            {product.gallery.map((imgSrc, idx) => {
              const isSelected = idx === selectedImageIdx;
              return (
                <button
                  key={`${product.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-pressed={isSelected}
                  aria-label={`Ver imagen ${idx + 1} de ${product.title}`}
                  className={`w-16 h-16 rounded-lg overflow-hidden bg-[#101010] border p-1 flex items-center justify-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#DB19DF] ring-1 ring-[#DB19DF]/60'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <img
                    src={imgSrc}
                    alt=""
                    aria-hidden="true"
                    className="max-h-full max-w-full object-contain"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Title, Price, Sizes, Buy CTA, Description */}
        <div className="space-y-5">
          <div>
            <h1
              id="product-title-heading"
              className="text-2xl sm:text-[28px] font-bold text-white leading-tight"
            >
              {product.title}
            </h1>
            <p className="mt-1.5 text-lg font-medium text-[#D4D4D4]">{product.priceLabel}</p>
          </div>

          {/* Interactive Size Selector */}
          <fieldset>
            <legend className="sr-only">Seleccionar talla</legend>
            <div className="grid grid-cols-4 gap-2 max-w-[290px]">
              {product.sizes.map((size) => {
                const isSelected = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedSize(size)}
                    className={`h-8 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#DB19DF] bg-[#241628] text-white'
                        : 'border-white/12 bg-[#1A1A1A] text-[#CCCCCC] hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Buy Button matching Figma */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleBuy}
              className="w-full max-w-[260px] h-10 rounded-xl border border-white/60 hover:border-[#DB19DF] bg-[#161616] hover:bg-[#1E1621] text-sm font-bold text-[#DB19DF] transition-colors cursor-pointer"
            >
              Buy
            </button>

            {lastOrder && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2.5 rounded-xl bg-[#1B131E] border border-[#DB19DF]/50 p-3 text-xs text-white max-w-[360px]"
              >
                <CheckCircleIcon className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Compra registrada en Sound Market</p>
                  <p className="text-[#CCCCCC] mt-0.5">
                    {lastOrder.productTitle} · Talla {lastOrder.size} · {lastOrder.priceLabel}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <p className="text-xs sm:text-sm leading-relaxed text-[#CFCFCF]">
            {product.description}
          </p>
        </div>
      </section>

      {/* U May Also Like (4-card grid matching Figma) */}
      <section aria-labelledby="may-also-like-heading" className="pt-4">
        <h2 id="may-also-like-heading" className="text-base sm:text-lg font-bold text-white mb-4">
          U May Also Like
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          {relatedProducts.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
