import { Injectable, NotFoundException } from '@nestjs/common';

export type ProductSize = 'CH' | 'L' | 'XL' | 'XXL';

export type MarketShelf =
  | 'Items u could like'
  | 'Cause U Like This Songs'
  | 'Popular Items'
  | 'The newest';

export interface MarketProduct {
  id: string;
  title: string;
  price: number;
  priceLabel: string;
  image: string;
  gallery: string[];
  sizes: ProductSize[];
  description: string;
  shelf: MarketShelf;
}

@Injectable()
export class MarketService {
  private readonly products: MarketProduct[] = [
    {
      id: 'atp-hoodie',
      title: 'ATP Hoodie',
      price: 78.0,
      priceLabel: '$78.00 USD',
      image: '/assets/market-atp-hoodie.png',
      gallery: ['/assets/market-atp-hoodie.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Sudadera heavyweight en tono naranja vibrante edición ATP. Algodón peinado de 420 gsm, capucha doble forrada y estampado frontal minimalista en alta densidad.',
      shelf: 'Items u could like',
    },
    {
      id: 'lightning-zip-hoodie',
      title: 'Logo Lightning Zip Up Hoodie',
      price: 64.99,
      priceLabel: '$64.99 USD',
      image: '/assets/market-lightning-hoodie.png',
      gallery: ['/assets/market-lightning-hoodie.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Hoodie con cierre completo color negro carbón e insignia de rayo bordada en el pecho. Corte relajado ideal para conciertos y clima fresco.',
      shelf: 'Items u could like',
    },
    {
      id: 'warning-logo-tee',
      title: 'The Warning, Logo Tee',
      price: 25.0,
      priceLabel: '$25.00 USD',
      image: '/assets/market-warning-tee.png',
      gallery: ['/assets/market-warning-tee.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Playera oficial de gira en algodón negro pre-encogido con logotipo tipográfico clásico de The Warning en tono carmesí.',
      shelf: 'Items u could like',
    },
    {
      id: 'warning-gredy-sweater',
      title: 'The Warning gredy little fucker',
      price: 25.0,
      priceLabel: '$25.00 USD',
      image: '/assets/market-warning-sweater-front.png',
      gallery: [
        '/assets/market-warning-sweater-front.png',
        '/assets/market-warning-sweater-back.png',
      ],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Suéter edición especial de temporada inspirado en The Warning. Tejido suave en blanco con patrón gráfico rojo jacquard al frente, detalle de rayo en la manga y espalda limpia.',
      shelf: 'Items u could like',
    },
    {
      id: 'keep-me-fed-vinyl',
      title: 'Keep Me Fed Vinil',
      price: 78.0,
      priceLabel: '$78.00 USD',
      image: '/assets/market-keep-me-fed.png',
      gallery: ['/assets/market-keep-me-fed.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Edición coleccionista en vinilo LP de 12 pulgadas de Keep Me Fed por The Warning. Incluye funda desplegable y póster exclusivo.',
      shelf: 'Cause U Like This Songs',
    },
    {
      id: 'error-2xl-vinyl',
      title: 'Error 2XL 12" LP Vinyl',
      price: 64.99,
      priceLabel: '$64.99 USD',
      image: '/assets/market-error-vinyl.png',
      gallery: ['/assets/market-error-vinyl.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Prensado en vinilo azul traslúcido del aclamado álbum ERROR de The Warning, masterizado especialmente para audio analógico.',
      shelf: 'Cause U Like This Songs',
    },
    {
      id: 'from-zero-zoetrope',
      title: 'From Zero Limited Edition Zoetrope Vinyl',
      price: 44.99,
      priceLabel: '$44.99 USD',
      image: '/assets/market-from-zero-vinyl.png',
      gallery: ['/assets/market-from-zero-vinyl.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Vinilo zoótropo animado edición limitada de From Zero de Linkin Park. Al girar en el tornamesas revela animaciones geométricas exclusivas.',
      shelf: 'Cause U Like This Songs',
    },
    {
      id: 'ttpd-vinyl',
      title: 'The Tortured Poets Department Vinyl',
      price: 34.99,
      priceLabel: '$34.99 USD',
      image: '/assets/market-ttpd-vinyl.png',
      gallery: ['/assets/market-ttpd-vinyl.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Doble LP en vinilo color fantasma blanco con bonus track incluido y libreto fotográfico de 24 páginas.',
      shelf: 'Popular Items',
    },
    {
      id: 'weeknd-hurry-up',
      title: 'The Weeknd Hurry Up Tomorrow Signed CD',
      price: 18.0,
      priceLabel: '$18.00 USD',
      image: '/assets/market-weeknd-cd.png',
      gallery: ['/assets/market-weeknd-cd.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Disco compacto edición de lanzamiento con tarjeta artística autografiada en estuche jewel case coleccionable.',
      shelf: 'Popular Items',
    },
    {
      id: 'bruno-mars-tee',
      title: 'Bruno Mars Live Forever & Beyond Tee',
      price: 40.0,
      priceLabel: '$40.00 USD',
      image: '/assets/market-bruno-mars.png',
      gallery: ['/assets/market-bruno-mars.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Camiseta vintage en tono crema con ilustración retro de gira Live Forever & Beyond en serigrafía suave.',
      shelf: 'Popular Items',
    },
    {
      id: 'billie-zip-hoodie',
      title: 'Billie 23 Zip Hoodie',
      price: 110.0,
      priceLabel: '$110.00 USD',
      image: '/assets/market-billie-hoodie.png',
      gallery: ['/assets/market-billie-hoodie.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Sudadera oversize con cierre metálico y número 23 bordado en relieve estilo universitario.',
      shelf: 'Popular Items',
    },
    {
      id: 'from-zero-sweater',
      title: 'From zero sweater',
      price: 80.0,
      priceLabel: '$80.00 USD',
      image: '/assets/market-from-zero-sweater.png',
      gallery: ['/assets/market-from-zero-sweater.png'],
      sizes: ['CH', 'L', 'XL', 'XXL'],
      description:
        'Sudadera negra pesada oficial de la era From Zero con gráfico trasero de alta definición y puños reforzados.',
      shelf: 'The newest',
    },
  ];

  findAll(query?: string): MarketProduct[] {
    const normalized = (query ?? '').trim().slice(0, 100).toLowerCase();
    const filtered = normalized
      ? this.products.filter(
          (product) =>
            product.title.toLowerCase().includes(normalized) ||
            product.description.toLowerCase().includes(normalized) ||
            product.shelf.toLowerCase().includes(normalized),
        )
      : this.products;

    return filtered.map((product) => ({
      ...product,
      gallery: [...product.gallery],
      sizes: [...product.sizes],
    }));
  }

  findById(id: string): MarketProduct {
    const product = this.products.find((item) => item.id === id);
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return {
      ...product,
      gallery: [...product.gallery],
      sizes: [...product.sizes],
    };
  }
}
