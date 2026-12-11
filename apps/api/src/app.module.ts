import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommunityModule } from './community/community.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { HighlightsModule } from './highlights/highlights.module';
import { MarketModule } from './market/market.module';
import { PostsModule } from './posts/posts.module';
import { ProfileModule } from './profile/profile.module';

const configModule = ConfigModule.forRoot({
  isGlobal: true,
});

@Module({
  imports: [
    configModule,
    DatabaseModule.forRootAsync(),
    HealthModule,
    PostsModule,
    ProfileModule,
    CommunityModule,
    MarketModule,
    HighlightsModule,
  ],
})
export class AppModule {}
