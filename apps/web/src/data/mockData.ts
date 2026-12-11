import type {
  AotyAlbum,
  CommunityContact,
  CommunityContribution,
  GeniusLyric,
  HitLikeUser,
  MarketProduct,
  Post,
  UserProfile,
} from '../types/trackback';

export const CURRENT_USER = {
  username: 'WawasSimp69',
  handle: '@WawasSimp69_TopSex',
  avatar: '/assets/avatar-wawas.png',
};

export const INITIAL_POSTS: Post[] = [
  {
    id: 'post-wawas-1',
    author: 'WawasSimp69',
    handle: '@WawasSimp69_TopSex',
    avatar: '/assets/avatar-wawas.png',
    subtitle: 'Porque las wawas son perfectas',
    image: '/assets/post-wawas.png',
    imageAlt: 'The Warning integrantes posando juntas',
    body: 'Porque son hermosas mis bebes preciosas hermosas, bellas, en especial Paulina Villarreal⚡⚡',
    footnote: '// en realidad dany es mejor pero weno :',
    isNewNotice: false,
    charges: 142,
    isCharged: false,
    isBookmarked: false,
    createdAt: 'Hace 2 h',
    comments: [
      {
        id: 'c-1',
        author: 'Dan1_villare4l',
        avatar: '/assets/contact-dan1.png',
        content: 'Keep Me Fed es el disco del año sin discusión ⚡',
        createdAt: 'Hace 1 h',
      },
      {
        id: 'c-2',
        author: 'Metalico Setsual',
        avatar: '/assets/contact-metalico.png',
        content: 'Team Pau en la batería pero Dany en vivo es otro nivel.',
        createdAt: 'Hace 38 min',
      },
    ],
  },
  {
    id: 'post-rolling-stone-1',
    author: 'Rolling Stone',
    handle: '@RollingStone',
    avatar: '/assets/avatar-rolling-stone.png',
    subtitle: 'The Best 100 Albums of 2024',
    image: '/assets/post-rolling-stone.png',
    imageAlt: 'Collage editorial The Best 100 Albums of 2024 de Rolling Stone',
    body: 'Desde el renacimiento del rock de guitarras hasta regresos históricos y debuts arrolladores, nuestra redacción reunió los 100 álbumes que definieron el sonido de 2024. Entre producciones de rock alternativo, hard rock latinoamericano y propuestas indie que rompieron listas globales, destacamos discos que combinan riesgo compositivo con energía cruda en el escenario. The Warning consolidó su proyección internacional con Keep Me Fed, mientras veteranos del rock y nuevas voces redefinieron cómo escuchamos álbumes completos de principio a fin en la era del streaming.',
    isNewNotice: true,
    noticeCategory: 'Albums',
    charges: 894,
    isCharged: false,
    isBookmarked: true,
    createdAt: 'Hace 5 h',
    comments: [
      {
        id: 'c-3',
        author: '3m1ly_4mstromg',
        avatar: '/assets/contact-emily.png',
        content: 'Excelente selección, el top 20 estuvo lleno de rock pesado este año.',
        createdAt: 'Hace 3 h',
      },
    ],
  },
  {
    id: 'post-news-live-1',
    author: 'Trackback Live',
    handle: '@TrackbackLive',
    avatar: '/assets/avatar-rolling-stone.png',
    subtitle: 'The Warning anuncia fechas agotadas en Latinoamérica y Europa',
    image: '/assets/album-the-wawas.png',
    imageAlt: 'Portada promocional gira Keep Me Fed de The Warning',
    body: 'Las hermanas Villarreal suman nuevas fechas tras agotar boletos en Ciudad de México, Monterrey, Madrid y Londres. La gira presenta el repertorio íntegro de Keep Me Fed junto a favoritos de Error y Queen of the Murder Scene con una producción audiovisual renovada.',
    isNewNotice: true,
    noticeCategory: 'Live',
    charges: 512,
    isCharged: false,
    isBookmarked: false,
    createdAt: 'Ayer',
    comments: [],
  },
  {
    id: 'post-news-albums-2',
    author: 'Sound Archive',
    handle: '@SoundArchive',
    avatar: '/assets/artist-the-strokes.png',
    subtitle: 'Edición remasterizada en vinilo de The Strokes: Is This It & The New Abnormal',
    image: '/assets/album-new-abnormal.png',
    imageAlt: 'Portada del álbum The New Abnormal de The Strokes',
    body: 'Una nueva edición de colección en vinilo de 180 gramos celebra el catálogo esencial de The Strokes, incluyendo arte desplegable y notas de estudio sobre la grabación de guitarras en Nueva York.',
    isNewNotice: true,
    noticeCategory: 'Albums',
    charges: 329,
    isCharged: false,
    isBookmarked: false,
    createdAt: 'Hace 2 días',
    comments: [],
  },
];

export const COMPOSER_IMAGE_PRESETS = [
  { label: 'The Warning (Band)', path: '/assets/post-wawas.png' },
  { label: 'Rolling Stone 2024', path: '/assets/post-rolling-stone.png' },
  { label: 'The New Abnormal', path: '/assets/album-new-abnormal.png' },
  { label: 'Comedown Machine', path: '/assets/album-comedown-machine.png' },
  { label: 'Queen of the Murder Scene', path: '/assets/album-queen-murder.png' },
  { label: 'Is This It', path: '/assets/album-is-this-it.png' },
];

export const USER_PROFILE: UserProfile = {
  username: 'WawasSimp69',
  handle: '@WawasSimp69_TopSex',
  avatar: '/assets/avatar-wawas.png',
  bio: 'Coleccionista de vinilos, guitarras distorsionadas y conciertos a todo volumen. Fan empedernido de The Warning, The Strokes y Linkin Park. Siempre documentando reseñas, rankings de álbumes y descubrimientos de la comunidad en Trackback Sound.',
  topGenders: ['Rock', 'Rock Indie', 'Metal'],
  topArtists: [
    { id: 'artist-1', name: 'The warning', image: '/assets/artist-the-warning.png' },
    { id: 'artist-2', name: 'The Strokes', image: '/assets/artist-the-strokes.png' },
    { id: 'artist-3', name: 'Linkin Park', image: '/assets/artist-linkin-park.png' },
  ],
  topSongs: [
    { id: 'song-1', title: 'Consume', artist: 'The Warning', cover: '/assets/album-keep-me-fed.png' },
    { id: 'song-2', title: 'Slow Animals', artist: 'The Strokes', cover: '/assets/album-comedown-machine.png' },
    { id: 'song-3', title: 'Hurt', artist: 'The Warning', cover: '/assets/song-hurt.png' },
    { id: 'song-4', title: 'Paradice', artist: 'Whyne', cover: '/assets/song-paradise.png' },
    { id: 'song-5', title: 'El Rap de fernanfloo', artist: 'SamDeI84', cover: '/assets/song-fernanfloo.png' },
    { id: 'song-6', title: 'Knee Socks', artist: 'Arctic Monkeys', cover: '/assets/album-is-this-it.png' },
    { id: 'song-7', title: 'Hell you call a dream', artist: 'The Warning', cover: '/assets/album-the-wawas.png' },
    { id: 'song-8', title: 'Selfless', artist: 'The Strokes', cover: '/assets/album-new-abnormal.png' },
  ],
  topAlbums: [
    { id: 'alb-1', title: 'Keep Me Fed', artist: 'The Warning', cover: '/assets/album-keep-me-fed.png' },
    { id: 'alb-2', title: 'Is This It', artist: 'The Strokes', cover: '/assets/album-is-this-it.png' },
    { id: 'alb-3', title: 'Error', artist: 'The Warning', cover: '/assets/album-error.png' },
    { id: 'alb-4', title: 'El Rap de fernanfloo', artist: 'SamDeI84', cover: '/assets/song-fernanfloo.png' },
    { id: 'alb-5', title: 'Kyoto', artist: 'Ski Rex', cover: '/assets/album-new-abnormal.png' },
    { id: 'alb-6', title: 'ATP', artist: 'NSQK', cover: '/assets/market-atp-hoodie.png' },
    { id: 'alb-7', title: 'From zero', artist: 'Linkin Park', cover: '/assets/market-from-zero-vinyl.png' },
    { id: 'alb-8', title: 'Queen of the Murder Scene', artist: 'The Warning', cover: '/assets/album-queen-murder.png' },
  ],
};

export const COMMUNITY_CONTACTS: CommunityContact[] = [
  {
    id: 'contact-1',
    name: 'Dan1_villare4l',
    handle: '@The_warning.Daniela',
    avatar: '/assets/contact-dan1.png',
    unreadCount: 2,
  },
  {
    id: 'contact-2',
    name: 'Metalico Setsual',
    handle: '@elMetaliko',
    avatar: '/assets/contact-metalico.png',
  },
  {
    id: 'contact-3',
    name: '3m1ly_4mstromg',
    handle: '@amstrong.link_in_the_park',
    avatar: '/assets/contact-emily.png',
  },
  {
    id: 'contact-4',
    name: 'Slim Sady',
    handle: '@TheSlimShady',
    avatar: '/assets/contact-slim.png',
  },
];

export const HIT_LIKE_U_USERS: HitLikeUser[] = [
  {
    id: 'hit-1',
    name: 'Paulina Villareal',
    image: '/assets/hit-paulina.png',
    bandsLeft: ['Metallica', 'The Warning'],
    bandsRight: ['The Warning', 'Muse'],
  },
  {
    id: 'hit-2',
    name: 'Alejandra Villareal',
    image: '/assets/hit-alejandra.png',
    bandsLeft: ['Metallica', 'The Warning'],
    bandsRight: ['Muse', 'Foo Fighters'],
  },
  {
    id: 'hit-3',
    name: 'Daniela villareal',
    image: '/assets/hit-daniela.png',
    bandsLeft: ['The Warning', 'Metallica'],
    bandsRight: ['Muse', 'The Warning'],
  },
  {
    id: 'hit-4',
    name: 'el_SAT666',
    image: '/assets/hit-sat.png',
    bandsLeft: ['Grupo Marrano', 'The Strokes'],
    bandsRight: ['Bad Bunny', 'CUCA'],
  },
  {
    id: 'hit-5',
    name: 'Julian Casablancas',
    image: '/assets/hit-julian.png',
    bandsLeft: ['The Voidz', 'Daft Punk'],
    bandsRight: ['The Strokes', 'Muse'],
  },
  {
    id: 'hit-6',
    name: 'Memo Aponte',
    image: '/assets/hit-memo.png',
    bandsLeft: ['ENJADE', 'Metallica'],
    bandsRight: ['Muse', 'The Warning'],
  },
  {
    id: 'hit-7',
    name: 'Garfield',
    image: '/assets/hit-garfield.png',
    bandsLeft: ['Garfield', 'Garfield'],
    bandsRight: ['Garfield', 'Garfield'],
  },
  {
    id: 'hit-8',
    name: 'Pollo PEPE',
    image: '/assets/hit-pollo-pepe.png',
    bandsLeft: ['Grupo Marrano', 'The Strokes'],
    bandsRight: ['Bad Bunny', 'CUCA'],
  },
];

export const COMMUNITY_CONTRIBUTIONS: CommunityContribution[] = [
  {
    id: 'contrib-1',
    title: 'Piano notes of the song glimpse of us',
    author: 'Dan1_villare4l',
    image: '/assets/contrib-piano.png',
    tag: 'Sheet Music',
  },
  {
    id: 'contrib-2',
    title: 'Classic Notes',
    author: 'Metalico Setsual',
    image: '/assets/contrib-classic.png',
    tag: 'Tabs & Notes',
  },
  {
    id: 'contrib-3',
    title: 'The prettiest girl',
    author: 'WawasSimp69',
    image: '/assets/contrib-girl.png',
    tag: 'Fan Tribute',
  },
];

export const MARKET_PRODUCTS: MarketProduct[] = [
  // Shelf 1: Items u could like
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

  // Shelf 2: Cause U Like This Songs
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
    id: 'keep-me-fed-deluxe',
    title: 'Keep Me Fed Deluxe Vinil',
    price: 38.0,
    priceLabel: '$38.00 USD',
    image: '/assets/market-keep-me-fed.png',
    gallery: ['/assets/market-keep-me-fed.png'],
    sizes: ['CH', 'L', 'XL', 'XXL'],
    description:
      'Edición estándar en vinilo negro audiófilo con letras completas y créditos de producción de Keep Me Fed.',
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

  // Shelf 3: Popular Items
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

  // Shelf 4: The newest
  {
    id: 'ttpd-collector-new',
    title: 'TTPD Collector Vinyl + Bonus Track',
    price: 39.99,
    priceLabel: '$39.99 USD',
    image: '/assets/market-ttpd-vinyl.png',
    gallery: ['/assets/market-ttpd-vinyl.png'],
    sizes: ['CH', 'L', 'XL', 'XXL'],
    description:
      'Edición coleccionista numerada con prensado mármol blanco y pista adicional exclusiva de la sesión acústica.',
    shelf: 'The newest',
  },
  {
    id: 'warning-sweater-holiday',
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
      'Suéter edición especial de temporada inspirado en The Warning. Tejido suave en blanco con patrón gráfico rojo jacquard al frente y espalda limpia.',
    shelf: 'The newest',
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
  {
    id: 'atp-hoodie-drop',
    title: 'ATP Hoodie Drop II',
    price: 78.0,
    priceLabel: '$78.00 USD',
    image: '/assets/market-atp-hoodie.png',
    gallery: ['/assets/market-atp-hoodie.png'],
    sizes: ['CH', 'L', 'XL', 'XXL'],
    description:
      'Segundo lote limitado de la ATP Hoodie en algodón grueso cepillado con etiqueta tejida interior.',
    shelf: 'The newest',
  },
];

export const MARKET_SHELVES: MarketProduct['shelf'][] = [
  'Items u could like',
  'Cause U Like This Songs',
  'Popular Items',
  'The newest',
];

export const FEATURED_AOTY: AotyAlbum = {
  id: 'aoty-hero',
  artist: 'The Wawas',
  title: 'Hell you call a dream',
  cover: '/assets/album-the-wawas.png',
  criticScore: 100,
  userScore: 100,
  featured: true,
  lyricId: 'hell-you-call-a-dream',
};

export const AOTY_ALBUMS: AotyAlbum[] = [
  {
    id: 'aoty-1',
    artist: 'The Wawas',
    title: 'Hell you call a dream',
    cover: '/assets/album-the-wawas.png',
    criticScore: 100,
    userScore: 100,
    lyricId: 'hell-you-call-a-dream',
  },
  {
    id: 'aoty-2',
    artist: 'The Strokes',
    title: 'Comedown Machine',
    cover: '/assets/album-comedown-machine.png',
    criticScore: 100,
    userScore: 100,
    lyricId: 'slow-animals',
  },
  {
    id: 'aoty-3',
    artist: 'The Wawas',
    title: 'Keep Me Fed',
    cover: '/assets/album-the-wawas.png',
    criticScore: 100,
    userScore: 100,
    lyricId: 'hell-you-call-a-dream',
  },
  {
    id: 'aoty-4',
    artist: 'The Strokes',
    title: 'The New Abnormal',
    cover: '/assets/album-new-abnormal.png',
    criticScore: 100,
    userScore: 100,
    lyricId: 'selfless',
  },
  {
    id: 'aoty-5',
    artist: 'The Wawas',
    title: 'Queen of the Murder Scene',
    cover: '/assets/album-queen-murder.png',
    criticScore: 100,
    userScore: 100,
    lyricId: 'queen-of-the-murder-scene',
  },
  {
    id: 'aoty-6',
    artist: 'The Strokes',
    title: 'Is This It',
    cover: '/assets/album-is-this-it.png',
    criticScore: 85,
    userScore: 88,
    lyricId: 'new-york-city-cops',
  },
  {
    id: 'aoty-7',
    artist: 'The Wawas',
    title: 'Hell you call a dream (Live)',
    cover: '/assets/album-queen-murder.png',
    criticScore: 100,
    userScore: 100,
    lyricId: 'queen-of-the-murder-scene',
  },
  {
    id: 'aoty-8',
    artist: 'The Strokes',
    title: 'Is This It (Deluxe)',
    cover: '/assets/album-is-this-it.png',
    criticScore: 85,
    userScore: 88,
    lyricId: 'new-york-city-cops',
  },
];

export const GENIUS_LYRICS: GeniusLyric[] = [
  {
    id: 'new-york-city-cops',
    artist: 'The Strokes',
    album: 'Is This It',
    title: 'New York City Cops',
    cover: '/assets/album-is-this-it.png',
    verses: [
      {
        section: '[Verse 1]',
        lines: [
          'Late night avenues glowing under neon static,',
          'Amplifiers humming in a basement room downtown,',
          'Chasing every rhythm through the midnight traffic,',
          'Turning up the overdrive to wake the whole crowd.',
        ],
      },
      {
        section: '[Chorus]',
        lines: [
          'Hold the tempo steady while the city spins around,',
          'Two guitars colliding in a sharp electric sound,',
          'Everybody shouting at the edge of the stage,',
          'Writing down the anthem of a restless modern age.',
        ],
      },
      {
        section: '[Outro]',
        lines: [
          'Feedback fading slowly into early morning light,',
          'Echoes of the chorus carrying us through the night.',
        ],
      },
    ],
  },
  {
    id: 'selfless',
    artist: 'The Strokes',
    album: 'The New Abnormal',
    title: 'Selfless',
    cover: '/assets/album-new-abnormal.png',
    verses: [
      {
        section: '[Verse 1]',
        lines: [
          'Soft arpeggios drifting across an empty room,',
          'Counting every second while the shadows start to bloom,',
          'All the quiet promises we left out in the rain,',
          'Waiting for a melody to pull us back again.',
        ],
      },
      {
        section: '[Chorus]',
        lines: [
          'I will stay right here until the static clears away,',
          'Holding onto every word we never got to say,',
          'Even when the sky turns silver over quiet streets,',
          'I keep every single memory repeating on the beat.',
        ],
      },
      {
        section: '[Bridge]',
        lines: [
          'Guitar solo rising like a signal in the dark,',
          'Every note a tether and a solitary spark.',
        ],
      },
    ],
  },
  {
    id: 'slow-animals',
    artist: 'The Strokes',
    album: 'Comedown Machine',
    title: 'Slow Animals',
    cover: '/assets/album-comedown-machine.png',
    verses: [
      {
        section: '[Verse 1]',
        lines: [
          'Moving through the corridor of crimson studio lights,',
          'Bassline steady pulsing through the quiet winter nights,',
          'Looking at the skyline from a half-open door,',
          'Wondering if anybody listens anymore.',
        ],
      },
      {
        section: '[Chorus]',
        lines: [
          'Is it gone? I hope that it is not too late,',
          'Running down the hallway trying to outpace fate,',
          'Drums kick in and lift the room above the floor,',
          'Spinning back the tape to hear it all once more.',
        ],
      },
    ],
  },
  {
    id: 'hell-you-call-a-dream',
    artist: 'The Warning',
    album: 'Keep Me Fed',
    title: 'Hell you call a dream',
    bannerTitle: 'Hell u call a dream',
    cover: '/assets/album-the-wawas.png',
    verses: [
      {
        section: '[Verse 1]',
        lines: [
          'Spotlight burning hotter than the fire in my veins,',
          'Every chord is thunder breaking through the heavy chains,',
          'Running on adrenaline beneath a crimson sky,',
          'Giving everything I have and never asking why.',
        ],
      },
      {
        section: '[Chorus]',
        lines: [
          'Give me something to believe in this hell you call a dream,',
          'Loud enough to shatter every silence in between,',
          'Heartbeat racing faster as the crowd begins to scream,',
          'Standing wide awake inside this hell you call a dream.',
        ],
      },
      {
        section: '[Bridge]',
        lines: [
          'Snare hits like a warning shot, the bass shakes every wall,',
          'Even if the ceiling breaks we will not let it fall.',
        ],
      },
      {
        section: '[Final Chorus]',
        lines: [
          'Turn the volume higher till the whole arena gleams,',
          'Living every second in this hell you call a dream.',
        ],
      },
    ],
  },
  {
    id: 'queen-of-the-murder-scene',
    artist: 'The Warning',
    album: 'Queen of the Murder Scene',
    title: 'Queen of the Murder Scene',
    cover: '/assets/album-queen-murder.png',
    verses: [
      {
        section: '[Verse 1]',
        lines: [
          'Velvet curtains rising on a midnight theater stage,',
          'Shadows paint the story on a crimson-bordered page,',
          'Whispered strings awaken as the heavy riffs collide,',
          'No one leaves the spotlight when there is nowhere left to hide.',
        ],
      },
      {
        section: '[Chorus]',
        lines: [
          'Crown of static ringing in the middle of the storm,',
          'Every note relentless in its dark dramatic form,',
          'Echoes in the gallery, a symphony of fire,',
          'Climbing up the octave as the guitars roar higher.',
        ],
      },
    ],
  },
];
