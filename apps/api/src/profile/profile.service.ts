import { Injectable } from '@nestjs/common';

export interface TopArtist {
  id: string;
  name: string;
  image: string;
}

export interface ProfileTrackItem {
  id: string;
  title: string;
  artist: string;
  cover: string;
}

export interface UserProfile {
  username: string;
  handle: string;
  avatar: string;
  bio: string;
  topGenders: string[];
  topArtists: TopArtist[];
  topSongs: ProfileTrackItem[];
  topAlbums: ProfileTrackItem[];
}

@Injectable()
export class ProfileService {
  private readonly profile: UserProfile = {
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
      {
        id: 'song-1',
        title: 'Consume',
        artist: 'The Warning',
        cover: '/assets/album-keep-me-fed.png',
      },
      {
        id: 'song-2',
        title: 'Slow Animals',
        artist: 'The Strokes',
        cover: '/assets/album-comedown-machine.png',
      },
      {
        id: 'song-3',
        title: 'Hurt',
        artist: 'The Warning',
        cover: '/assets/song-hurt.png',
      },
      {
        id: 'song-4',
        title: 'Paradice',
        artist: 'Whyne',
        cover: '/assets/song-paradise.png',
      },
      {
        id: 'song-5',
        title: 'El Rap de fernanfloo',
        artist: 'SamDeI84',
        cover: '/assets/song-fernanfloo.png',
      },
      {
        id: 'song-6',
        title: 'Knee Socks',
        artist: 'Arctic Monkeys',
        cover: '/assets/album-is-this-it.png',
      },
      {
        id: 'song-7',
        title: 'Hell you call a dream',
        artist: 'The Warning',
        cover: '/assets/album-the-wawas.png',
      },
      {
        id: 'song-8',
        title: 'Selfless',
        artist: 'The Strokes',
        cover: '/assets/album-new-abnormal.png',
      },
    ],
    topAlbums: [
      {
        id: 'alb-1',
        title: 'Keep Me Fed',
        artist: 'The Warning',
        cover: '/assets/album-keep-me-fed.png',
      },
      {
        id: 'alb-2',
        title: 'Is This It',
        artist: 'The Strokes',
        cover: '/assets/album-is-this-it.png',
      },
      {
        id: 'alb-3',
        title: 'Error',
        artist: 'The Warning',
        cover: '/assets/album-error.png',
      },
      {
        id: 'alb-4',
        title: 'El Rap de fernanfloo',
        artist: 'SamDeI84',
        cover: '/assets/song-fernanfloo.png',
      },
      {
        id: 'alb-5',
        title: 'Kyoto',
        artist: 'Ski Rex',
        cover: '/assets/album-new-abnormal.png',
      },
      {
        id: 'alb-6',
        title: 'ATP',
        artist: 'NSQK',
        cover: '/assets/market-atp-hoodie.png',
      },
      {
        id: 'alb-7',
        title: 'From zero',
        artist: 'Linkin Park',
        cover: '/assets/market-from-zero-vinyl.png',
      },
      {
        id: 'alb-8',
        title: 'Queen of the Murder Scene',
        artist: 'The Warning',
        cover: '/assets/album-queen-murder.png',
      },
    ],
  };

  getProfile(): UserProfile {
    return {
      ...this.profile,
      topGenders: [...this.profile.topGenders],
      topArtists: this.profile.topArtists.map((artist) => ({ ...artist })),
      topSongs: this.profile.topSongs.map((song) => ({ ...song })),
      topAlbums: this.profile.topAlbums.map((album) => ({ ...album })),
    };
  }
}
