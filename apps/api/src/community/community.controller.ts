import { Controller, Get, Query } from '@nestjs/common';
import { CommunityResponse, CommunityService } from './community.service';

@Controller('community')
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  @Get()
  getCommunity(@Query('q') query?: string): CommunityResponse {
    return this.communityService.getCommunity(query);
  }
}
