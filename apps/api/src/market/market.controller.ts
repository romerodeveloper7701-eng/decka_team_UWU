import { Controller, Get, Param, Query } from '@nestjs/common';
import { MarketProduct, MarketService } from './market.service';

@Controller('market')
export class MarketController {
  constructor(private readonly marketService: MarketService) {}

  @Get('products')
  findAll(@Query('q') query?: string): MarketProduct[] {
    return this.marketService.findAll(query);
  }

  @Get('products/:id')
  findById(@Param('id') id: string): MarketProduct {
    return this.marketService.findById(id);
  }
}
