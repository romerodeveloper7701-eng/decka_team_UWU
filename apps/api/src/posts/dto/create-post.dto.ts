import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { NoticeCategory } from '../entities/post.entity';

const ALLOWED_NOTICE_CATEGORIES: readonly NoticeCategory[] = [
  'Albums',
  'Live',
  'General',
];

const SAFE_ASSET_PATH_REGEX = /^\/assets\/[a-zA-Z0-9._-]+$/;
const FORBIDDEN_URL_CHARS_REGEX = /[\s<>"'\\\x00-\x1f\x7f]/;

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

@ValidatorConstraint({ name: 'safeImageUrl', async: false })
export class SafeImageUrlConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (typeof value !== 'string' || value.length === 0 || value.length > 500) {
      return false;
    }

    if (FORBIDDEN_URL_CHARS_REGEX.test(value)) {
      return false;
    }

    if (value.startsWith('/assets/')) {
      return (
        SAFE_ASSET_PATH_REGEX.test(value) &&
        !value.includes('..') &&
        !value.includes('//')
      );
    }

    if (value.startsWith('https://')) {
      try {
        const parsed = new URL(value);
        return (
          parsed.protocol === 'https:' &&
          parsed.hostname.length > 0 &&
          parsed.username.length === 0 &&
          parsed.password.length === 0
        );
      } catch {
        return false;
      }
    }

    return false;
  }

  defaultMessage(): string {
    return 'image must be a valid https:// or /assets/ URL without traversal, credentials, or unsafe characters';
  }
}

export class CreatePostDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title?: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(240)
  subtitle!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  body!: string;

  @IsOptional()
  @IsBoolean()
  isNewNotice?: boolean;

  @IsOptional()
  @IsIn(ALLOWED_NOTICE_CATEGORIES)
  noticeCategory?: NoticeCategory;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(280)
  footnote?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(500)
  @Matches(/^(https:\/\/|\/assets\/)/, {
    message: 'image must use https:// or /assets/ protocol/path',
  })
  @Validate(SafeImageUrlConstraint)
  image?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(200)
  imageAlt?: string;
}
