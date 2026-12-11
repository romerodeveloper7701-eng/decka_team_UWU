import { Injectable, NotFoundException } from '@nestjs/common';

export interface AotyAlbum {
  id: string;
  artist: string;
  title: string;
  cover: string;
  criticScore: number;
  userScore: number;
  featured?: boolean;
  lyricId?: string;
}

export interface LyricVerse {
  section: string;
  lines: string[];
}

export interface GeniusLyric {
  id: string;
  artist: string;
  album: string;
  title: string;
  bannerTitle?: string;
  cover: string;
  verses: LyricVerse[];
}

@Injectable()
export class HighlightsService {
  private readonly albums: AotyAlbum[] = [
    {
      id: 'aoty-hero',
      artist: 'The Wawas',
      title: 'Hell you call a dream',
      cover: '/assets/album-the-wawas.png',
      criticScore: 100,
      userScore: 100,
      featured: true,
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
  ];

  private readonly lyrics: GeniusLyric[] = [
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
      ],
    },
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
          ],
        },
        {
          section: '[Chorus]',
          lines: [
            'I will stay right here until the static clears away,',
            'Holding onto every word we never got to say.',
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
            'Bassline steady pulsing through the quiet winter nights.',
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
            'Shadows paint the story on a crimson-bordered page.',
          ],
        },
      ],
    },
  ];

  findAlbums(query?: string): AotyAlbum[] {
    const normalized = (query ?? '').trim().slice(0, 100).toLowerCase();
    const filtered = normalized
      ? this.albums.filter(
          (album) =>
            album.artist.toLowerCase().includes(normalized) ||
            album.title.toLowerCase().includes(normalized),
        )
      : this.albums;

    return filtered.map((album) => ({ ...album }));
  }

  findLyrics(query?: string): GeniusLyric[] {
    const normalized = (query ?? '').trim().slice(0, 100).toLowerCase();
    const filtered = normalized
      ? this.lyrics.filter(
          (lyric) =>
            lyric.title.toLowerCase().includes(normalized) ||
            lyric.artist.toLowerCase().includes(normalized) ||
            lyric.album.toLowerCase().includes(normalized),
        )
      : this.lyrics;

    return filtered.map((lyric) => ({
      ...lyric,
      verses: lyric.verses.map((verse) => ({
        section: verse.section,
        lines: [...verse.lines],
      })),
    }));
  }

  findLyricById(id: string): GeniusLyric {
    const lyric = this.lyrics.find((item) => item.id === id);
    if (!lyric) {
      throw new NotFoundException('Lyric not found');
    }

    return {
      ...lyric,
      verses: lyric.verses.map((verse) => ({
        section: verse.section,
        lines: [...verse.lines],
      })),
    };
  }
}
