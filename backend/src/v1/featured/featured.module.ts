import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Accommodation } from '../../entities/accommodation.entity';
import { Destination } from '../../entities/destination.entity';
import { FeaturedController } from './featured.controller';
import { FeaturedService } from './featured.service';

@Module({
  imports: [TypeOrmModule.forFeature([Destination, Accommodation])],
  controllers: [FeaturedController],
  providers: [FeaturedService],
})
export class FeaturedModule {}
