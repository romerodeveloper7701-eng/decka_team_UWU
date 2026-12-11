import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type NoticeCategory = 'Albums' | 'Live' | 'General';

@Entity({ name: 'posts' })
export class PostEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 80 })
  author!: string;

  @Column({ type: 'varchar', length: 80 })
  handle!: string;

  @Column({ type: 'varchar', length: 500 })
  avatar!: string;

  @Column({ type: 'varchar', length: 160, nullable: true })
  title?: string | null;

  @Column({ type: 'varchar', length: 240 })
  subtitle!: string;

  @Column({ type: 'text' })
  body!: string;

  @Column({ type: 'varchar', length: 280, nullable: true })
  footnote?: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  image?: string | null;

  @Column({ name: 'image_alt', type: 'varchar', length: 200, nullable: true })
  imageAlt?: string | null;

  @Column({ name: 'is_new_notice', type: 'boolean', default: false })
  isNewNotice!: boolean;

  @Column({
    name: 'notice_category',
    type: 'varchar',
    length: 32,
    nullable: true,
  })
  noticeCategory?: NoticeCategory | null;

  @Column({ type: 'integer', default: 0 })
  charges!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
