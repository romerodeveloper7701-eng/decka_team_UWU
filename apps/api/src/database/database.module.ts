import { DynamicModule, Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PostEntity } from '../posts/entities/post.entity';

export const DATABASE_REGISTERED = 'DATABASE_REGISTERED';

@Global()
@Module({})
export class DatabaseModule {
  static async forRootAsync(): Promise<DynamicModule> {
    await ConfigModule.envVariablesLoaded;

    const dbEnabled = process.env.DB_ENABLED === 'true';

    if (!dbEnabled) {
      return {
        module: DatabaseModule,
        imports: [],
        providers: [
          {
            provide: DATABASE_REGISTERED,
            useValue: false,
          },
        ],
        exports: [DATABASE_REGISTERED],
      };
    }

    const typeOrmModule = TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL')?.trim();
        const isProduction =
          configService.get<string>('NODE_ENV') === 'production';
        const synchronize =
          configService.get<string>('DB_SYNCHRONIZE') === 'true' &&
          !isProduction;

        if (databaseUrl) {
          return {
            type: 'postgres' as const,
            url: databaseUrl,
            entities: [PostEntity],
            autoLoadEntities: true,
            synchronize,
          };
        }

        const password = configService.get<string>('DB_PASSWORD')?.trim();
        if (!password) {
          throw new Error(
            'Either DATABASE_URL or DB_PASSWORD environment variable must be set when DB_ENABLED=true',
          );
        }

        const rawPort = Number(configService.get<string>('DB_PORT', '5432'));
        const port =
          Number.isInteger(rawPort) && rawPort > 0 && rawPort <= 65535
            ? rawPort
            : 5432;

        return {
          type: 'postgres' as const,
          host: configService.get<string>('DB_HOST', '127.0.0.1'),
          port,
          username: configService.get<string>('DB_USER', 'trackback'),
          password,
          database: configService.get<string>('DB_NAME', 'trackback_sound'),
          entities: [PostEntity],
          autoLoadEntities: true,
          synchronize,
        };
      },
    });

    return {
      module: DatabaseModule,
      imports: [typeOrmModule],
      providers: [
        {
          provide: DATABASE_REGISTERED,
          useValue: true,
        },
      ],
      exports: [DATABASE_REGISTERED],
    };
  }
}
