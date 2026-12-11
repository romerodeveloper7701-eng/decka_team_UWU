import { Injectable } from '@nestjs/common';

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

export interface CommunityResponse {
  contacts: CommunityContact[];
  hitLikeU: HitLikeUser[];
  contributions: CommunityContribution[];
}

@Injectable()
export class CommunityService {
  private readonly contacts: CommunityContact[] = [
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

  private readonly hitLikeU: HitLikeUser[] = [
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

  private readonly contributions: CommunityContribution[] = [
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

  getCommunity(query?: string): CommunityResponse {
    const normalized = (query ?? '').trim().slice(0, 100).toLowerCase();

    if (!normalized) {
      return {
        contacts: this.contacts.map((item) => ({ ...item })),
        hitLikeU: this.hitLikeU.map((item) => ({
          ...item,
          bandsLeft: [...item.bandsLeft],
          bandsRight: [...item.bandsRight],
        })),
        contributions: this.contributions.map((item) => ({ ...item })),
      };
    }

    return {
      contacts: this.contacts
        .filter(
          (item) =>
            item.name.toLowerCase().includes(normalized) ||
            item.handle.toLowerCase().includes(normalized),
        )
        .map((item) => ({ ...item })),
      hitLikeU: this.hitLikeU
        .filter(
          (item) =>
            item.name.toLowerCase().includes(normalized) ||
            item.bandsLeft.some((band) =>
              band.toLowerCase().includes(normalized),
            ) ||
            item.bandsRight.some((band) =>
              band.toLowerCase().includes(normalized),
            ),
        )
        .map((item) => ({
          ...item,
          bandsLeft: [...item.bandsLeft],
          bandsRight: [...item.bandsRight],
        })),
      contributions: this.contributions
        .filter(
          (item) =>
            item.title.toLowerCase().includes(normalized) ||
            item.author.toLowerCase().includes(normalized) ||
            item.tag.toLowerCase().includes(normalized),
        )
        .map((item) => ({ ...item })),
    };
  }
}
