import { Controller, Get } from '@nestjs/common';
import { ProfileService, UserProfile } from './profile.service';

@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  getProfile(): UserProfile {
    return this.profileService.getProfile();
  }
}
