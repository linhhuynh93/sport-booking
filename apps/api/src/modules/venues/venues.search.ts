/** Tìm kiếm cụm sân cho người chơi */
import type { Court, VenueCard } from '@sango/shared';
import { optional, z } from '../../lib/validation.js';
import { todayVN } from '../../lib/time.js';
import { hasConflict } from '../bookings/availability.js';
import { organizationsRepository } from '../organizations/organizations.repository.js';
import { courtsRepository, toVenue, venuesRepository, type VenueRow } from './venues.repository.js';

export const searchQuerySchema = z.object({
  sport: optional(z.string().max(20)),
  district: optional(z.string().max(40)),
  q: optional(z.string().trim().toLowerCase().max(80)),
  lat: optional(z.coerce.number()),
  lng: optional(z.coerce.number()),
  date: optional(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  hour: optional(z.coerce.number().int().min(0).max(23)),
  max_price: optional(z.coerce.number().int().min(0)),
  sort: optional(z.enum(['distance', 'price', 'rating'])),
  org: optional(z.string().trim().toLowerCase().max(40)),
});
export type SearchQuery = z.infer<typeof searchQuerySchema>;

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (x: number): number => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

function matchesText(row: VenueRow, filters: SearchQuery): boolean {
  if (filters.district && row.district !== filters.district) return false;
  if (!filters.q) return true;
  return `${row.name} ${row.address} ${row.district}`.toLowerCase().includes(filters.q);
}

/** Số sân còn trống tại (date, hour); null nếu không lọc theo giờ; 0 nếu đóng cửa */
async function countFreeCourts(row: VenueRow, courts: Court[], filters: SearchQuery): Promise<number | null> {
  const { date, hour } = filters;
  if (!date || hour === undefined) return null;
  if (hour < row.open_hour || hour >= row.close_hour) return 0;
  let free = 0;
  for (const c of courts) if (!(await hasConflict(c.id, { date, start: hour, end: hour + 1 }))) free++;
  return free;
}

function distanceTo(row: VenueRow, filters: SearchQuery): number | null {
  if (filters.lat === undefined || filters.lng === undefined || row.lat == null || row.lng == null)
    return null;
  return Math.round(distanceKm(filters.lat, filters.lng, row.lat, row.lng) * 10) / 10;
}

async function buildCard(
  row: VenueRow,
  courts: Court[],
  filters: SearchQuery,
  favorites: Set<number>,
): Promise<VenueCard | null> {
  if (!matchesText(row, filters)) return null;
  const minPrice = Math.min(...courts.map((c) => c.price));
  if (filters.max_price && minPrice > filters.max_price) return null;
  const freeCourts = await countFreeCourts(row, courts, filters);
  if (freeCourts === 0) return null;

  const venue = toVenue(row);
  const rating = await venuesRepository.rating(venue.id);
  return {
    id: venue.id,
    name: venue.name,
    address: venue.address,
    district: venue.district,
    city: venue.city,
    lat: venue.lat,
    lng: venue.lng,
    amenities: venue.amenities,
    open_hour: venue.open_hour,
    close_hour: venue.close_hour,
    sports: [...new Set(courts.map((c) => c.sport))],
    court_count: courts.length,
    min_price: minPrice,
    rating: rating.avg,
    review_count: rating.n,
    free_courts: freeCourts,
    is_favorite: favorites.has(venue.id),
    distance: distanceTo(row, filters),
    is_featured: isFeatured(row),
  };
}

/** Đang chạy gói đẩy top */
const isFeatured = (row: VenueRow): boolean => !!row.featured_until && row.featured_until >= todayVN();

/**
 * Người chơi tự chọn tiêu chí sắp xếp → giữ nguyên thứ tự khách quan.
 * Sắp xếp mặc định → sân đẩy top (gắn nhãn "Tài trợ") lên trước.
 */
function sortCards(cards: VenueCard[], sort: SearchQuery['sort']): VenueCard[] {
  const popularity = (c: VenueCard): number => (c.rating ?? 0) * Math.log(c.review_count + 1);
  const hasDistance = cards[0]?.distance != null;
  if (sort === 'price') return cards.sort((a, b) => a.min_price - b.min_price);
  if (sort === 'rating') return cards.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const featuredFirst = (a: VenueCard, b: VenueCard): number => Number(b.is_featured) - Number(a.is_featured);
  const byDistance = (a: VenueCard, b: VenueCard): number => (a.distance ?? 0) - (b.distance ?? 0);
  if (sort === 'distance') return cards.sort(byDistance);
  if (hasDistance) return cards.sort((a, b) => featuredFirst(a, b) || byDistance(a, b));
  return cards.sort((a, b) => featuredFirst(a, b) || popularity(b) - popularity(a));
}

async function groupCourtsByVenue(sport: string | undefined): Promise<Map<number, Court[]>> {
  const groups = new Map<number, Court[]>();
  for (const court of await courtsRepository.listActive()) {
    if (sport && court.sport !== sport) continue;
    const list = groups.get(court.venue_id) ?? [];
    list.push(court);
    groups.set(court.venue_id, list);
  }
  return groups;
}

/** Cụm sân đang hoạt động, giới hạn trong 1 tổ chức nếu có slug */
async function activeVenues(orgSlug: string | undefined): Promise<VenueRow[]> {
  if (!orgSlug) return await venuesRepository.listActive();
  const org = await organizationsRepository.findPublicBySlug(orgSlug);
  return org ? await venuesRepository.listActiveByOrg(org.id) : [];
}

export async function searchVenues(filters: SearchQuery, favorites: Set<number>): Promise<VenueCard[]> {
  const courtsByVenue = await groupCourtsByVenue(filters.sport);
  const cards = (
    await Promise.all(
      (await activeVenues(filters.org)).map(async (row) => {
        const courts = courtsByVenue.get(row.id);
        return courts?.length ? await buildCard(row, courts, filters, favorites) : null;
      }),
    )
  ).filter((card): card is VenueCard => card !== null);
  return sortCards(cards, filters.sort);
}
