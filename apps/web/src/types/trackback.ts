export type NoticeCategory = 'Albums' | 'Live' | 'General';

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

export interface NewPostInput {
  subtitle: string;
  body: string;
  footnote?: string;
  image?: string;
  isNewNotice: boolean;
  noticeCategory?: NoticeCategory;
}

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

export interface CommunityContact {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  unreadCount?: number;
}

export interface HitLikeUser {
  id: string;
  name: string;
  image: string;
  bandsLeft: string[];
  bandsRight: string[];
}

export interface CommunityContribution {
  id: string;
  title: string;
  author: string;
  image: string;
  tag: string;
}

export type ProductSize = 'CH' | 'L' | 'XL' | 'XXL';

export interface MarketProduct {
  id: string;
  title: string;
  price: number;
  priceLabel: string;
  image: string;
  gallery: string[];
  sizes: ProductSize[];
  description: string;
  shelf: 'Items u could like' | 'Cause U Like This Songs' | 'Popular Items' | 'The newest';
}

export interface MarketOrder {
  id: string;
  productId: string;
  productTitle: string;
  size: ProductSize;
  priceLabel: string;
  createdAt: string;
}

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

export interface GeniusLyric {
  id: string;
  artist: string;
  album: string;
  title: string;
  bannerTitle?: string;
  cover: string;
  verses: {
    section: string;
    lines: string[];
  }[];
}
