import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post as HttpPost,
  Query,
} from '@nestjs/common';
import { CreatePostDto } from './dto/create-post.dto';
import { Post, PostsService } from './posts.service';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  findAll(@Query('newsOnly') newsOnly?: string): Post[] {
    return this.postsService.findAll(newsOnly === 'true');
  }

  @HttpPost()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createPostDto: CreatePostDto): Post {
    return this.postsService.create(createPostDto);
  }
}
