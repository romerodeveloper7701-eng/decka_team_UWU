import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { CreatePostDto } from './dto/create-post.dto';
import { NoticeCategory } from './entities/post.entity';

export interface PostComment {
  id: string;
  author: string;
  avatar: string;
  content: string;
  createdAt: string;
}

export interface Post {
  id: string;
  author: string;
  handle: string;
  avatar: string;
  title?: string;
  subtitle: string;
  image?: string;
  imageAlt?: string;
  body: string;
  footnote?: string;
  isNewNotice?: boolean;
  noticeCategory?: NoticeCategory;
  charges: number;
  isCharged: boolean;
  isBookmarked: boolean;
  comments: PostComment[];
  createdAt: string;
}

const MAX_IN_MEMORY_POSTS = 200;

@Injectable()
export class PostsService {
  private readonly posts: Post[] = [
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
      comments: [
        {
          id: 'c-1',
          author: 'Dan1_villare4l',
          avatar: '/assets/contact-dan1.png',
          content: 'Keep Me Fed es el disco del año sin discusión ⚡',
          createdAt: '2026-01-15T22:15:00.000Z',
        },
        {
          id: 'c-2',
          author: 'Metalico Setsual',
          avatar: '/assets/contact-metalico.png',
          content: 'Team Pau en la batería pero Dany en vivo es otro nivel.',
          createdAt: '2026-01-15T22:45:00.000Z',
        },
      ],
      createdAt: '2026-01-15T21:30:00.000Z',
    },
    {
      id: 'post-rolling-stone-1',
      author: 'Rolling Stone',
      handle: '@RollingStone',
      avatar: '/assets/avatar-rolling-stone.png',
      subtitle: 'The Best 100 Albums of 2024',
      image: '/assets/post-rolling-stone.png',
      imageAlt: 'Collage editorial The Best 100 Albums of 2024 de Rolling Stone',
      body: 'Desde el renacimiento del rock de guitarras hasta regresos históricos y debuts arrolladores, nuestra redacción reunió los 100 álbumes que definieron el sonido de 2024. The Warning consolidó su proyección internacional con Keep Me Fed, mientras veteranos del rock y nuevas voces redefinieron cómo escuchamos álbumes completos de principio a fin en la era del streaming.',
      isNewNotice: true,
      noticeCategory: 'Albums',
      charges: 894,
      isCharged: false,
      isBookmarked: true,
      comments: [
        {
          id: 'c-3',
          author: '3m1ly_4mstromg',
          avatar: '/assets/contact-emily.png',
          content: 'Excelente selección, el top 20 estuvo lleno de rock pesado este año.',
          createdAt: '2026-01-16T10:05:00.000Z',
        },
      ],
      createdAt: '2026-01-16T09:00:00.000Z',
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
      comments: [],
      createdAt: '2026-01-17T14:00:00.000Z',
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
      comments: [],
      createdAt: '2026-01-18T11:30:00.000Z',
    },
  ];

  findAll(newsOnly = false): Post[] {
    const filtered = newsOnly
      ? this.posts.filter((post) => post.isNewNotice === true)
      : this.posts;

    return filtered.map((post) => ({
      ...post,
      comments: post.comments.map((comment) => ({ ...comment })),
    }));
  }

  create(dto: CreatePostDto): Post {
    const isNewNotice = Boolean(dto.isNewNotice);
    const subtitle = dto.subtitle.trim();
    const image = dto.image?.trim() || undefined;
    const title = dto.title?.trim() || undefined;
    const footnote = dto.footnote?.trim() || undefined;
    const imageAlt =
      dto.imageAlt?.trim() || (image ? `Imagen de ${subtitle}` : undefined);

    const created: Post = {
      id: randomUUID(),
      author: 'WawasSimp69',
      handle: '@WawasSimp69_TopSex',
      avatar: '/assets/avatar-wawas.png',
      ...(title ? { title } : {}),
      subtitle,
      image,
      imageAlt,
      body: dto.body.trim(),
      footnote,
      isNewNotice,
      noticeCategory: isNewNotice ? (dto.noticeCategory ?? 'General') : undefined,
      charges: 0,
      isCharged: false,
      isBookmarked: false,
      comments: [],
      createdAt: new Date().toISOString(),
    };

    this.posts.unshift(created);
    if (this.posts.length > MAX_IN_MEMORY_POSTS) {
      this.posts.length = MAX_IN_MEMORY_POSTS;
    }

    return { ...created, comments: [] };
  }
}
