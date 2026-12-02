import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Accommodation } from '../../entities/accommodation.entity';
import { Destination } from '../../entities/destination.entity';
import { withAllowedPhotos, type PlaceType } from '../public-photo-credit';
import { featuredOf, type RankedPlace } from './featured-ranking';

export interface FeaturedPlace {
  place_type: PlaceType;
  place_id: string;
  ranked: boolean;
}

export interface Engagement {
  place_type: PlaceType;
  place_id: string;
  review_count: number;
  stars: number;
  travelers: number;
}

// Each reviewed place's reviews, stars and different travelers. A like or a
// reply counts only through a review travelers can see, and hidden, trashed
// and deleted replies do not count. Row Level Security already keeps hidden
// and trashed reviews from the backend's login, but not their likes and
// replies, so every part starts from `visible`.
export const ENGAGEMENT_SQL = `
  with visible as (
    select id, place_type, place_id, user_id, rating
      from public.reviews
     where hidden_at is null and trashed_at is null
  ),
  people as (
    select place_type, place_id, user_id from visible
    union
    select v.place_type, v.place_id, l.user_id
      from public.review_likes l
      join visible v on v.id = l.review_id
    union
    select v.place_type, v.place_id, p.user_id
      from public.review_replies p
      join visible v on v.id = p.review_id
     where p.user_id is not null
       and p.hidden_at is null and p.trashed_at is null and p.deleted_at is null
  ),
  engaged as (
    select place_type, place_id, count(*)::int as travelers from people group by 1, 2
  )
  select v.place_type, v.place_id, count(*)::int as review_count,
         sum(v.rating)::int as stars, e.travelers
    from visible v
    join engaged e on e.place_type = v.place_type and e.place_id = v.place_id
   group by v.place_type, v.place_id, e.travelers`;

@Injectable()
export class FeaturedService {
  private readonly logger = new Logger(FeaturedService.name);

  constructor(
    @InjectRepository(Destination) private readonly destinations: Repository<Destination>,
    @InjectRepository(Accommodation) private readonly accommodations: Repository<Accommodation>,
  ) {}

  // Up to 2 destinations, then up to 2 accommodations, best first. Places in
  // the Trash are not in these tables' rows for the backend's login (Row
  // Level Security).
  async findAll(): Promise<FeaturedPlace[]> {
    try {
      const [destinations, accommodations, engagement] = await Promise.all([
        this.destinations.find({ select: { id: true, name: true, photo_url: true } }),
        this.accommodations.find({ select: { id: true, name: true, photo_url: true } }),
        this.destinations.manager.query(ENGAGEMENT_SQL) as Promise<Engagement[]>,
      ]);
      const [bestDestinations, bestAccommodations] = await Promise.all([
        this.best('destination', destinations, engagement),
        this.best('accommodation', accommodations, engagement),
      ]);
      return [...bestDestinations, ...bestAccommodations];
    } catch (error) {
      this.logger.error(`Could not work out the featured places: ${String(error)}`);
      throw new ServiceUnavailableException('Could not load featured places right now.');
    }
  }

  private async best(
    type: PlaceType,
    places: { id: string; name: string; photo_url: string | null }[],
    engagement: Engagement[],
  ): Promise<FeaturedPlace[]> {
    const byPlace = new Map(
      engagement.filter((row) => row.place_type === type).map((row) => [row.place_id, row]),
    );
    const withPhotos = await withAllowedPhotos(this.destinations.manager, type, places);
    const best: RankedPlace[] = featuredOf(
      withPhotos.map(({ id, name, photo_url }) => {
        const row = byPlace.get(id);
        return {
          id,
          name,
          has_photo: !!photo_url,
          review_count: row?.review_count ?? 0,
          stars: row?.stars ?? 0,
          travelers: row?.travelers ?? 0,
        };
      }),
    );
    return best.map(({ id, ranked }) => ({ place_type: type, place_id: id, ranked }));
  }
}
