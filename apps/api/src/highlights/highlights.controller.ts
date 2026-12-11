import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  AotyAlbum,
  GeniusLyric,
  HighlightsService,
} from './highlights.service';

@Controller('highlights')
export class HighlightsController {
  constructor(private readonly highlightsService: HighlightsService) {}

  @Get('albums')
  findAlbums(@Query('q') query?: string): AotyAlbum[] {
    return this.highlightsService.findAlbums(query);
  }

  @Get('lyrics')
  findLyrics(@Query('q') query?: string): GeniusLyric[] {
    return this.highlightsService.findLyrics(query);
  }

  @Get('lyrics/:id')
  findLyricById(@Param('id') id: string): GeniusLyric {
    return this.highlightsService.findLyricById(id);
  }
}
