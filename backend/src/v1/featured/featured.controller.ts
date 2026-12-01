import { Controller, Get, HttpCode } from '@nestjs/common';
import { FeaturedPlace, FeaturedService } from './featured.service';

// GET /v1/featured — anyone, no login. The places the home page features,
// chosen by travelers' ratings and engagement (ticket 185). Only which
// places: no traveler, no score.
@Controller('v1/featured')
export class FeaturedController {
  constructor(private readonly featuredService: FeaturedService) {}

  @Get()
  @HttpCode(200)
  findAll(): Promise<FeaturedPlace[]> {
    return this.featuredService.findAll();
  }
}
