export type StateMaloi = 0 | 1 | 2;

export interface ListingPhoto {
  id: number;
  caption?: string;
  urls: { thumb: string; small: string; medium: string; large: string };
}

export interface ListingDetailDTO extends ListingDTO {
  photos: ListingPhoto[];
  address?: string | null;
  city?: string;
  macrozone?: string | null;
  microzone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  availability?: string;
  caption?: string;
  propertyDescription?: string;
  rooms?: string;
  bathrooms?: string;
  furniture?: string;
  buildingYear?: number;
  garage?: string;
  condominiumExpenses?: string;
  heatingExpenses?: string;
  deposit?: string | null;
  availableToStudents?: boolean;
  heatingType?: string;
  airConditioning?: string;
  epi?: string | number;
  epiUm?: string;
  pricePerSquareMeter?: string;
  hasBalcony?: boolean;
  hasTerrace?: boolean;
  hasCellar?: boolean;
  hasGarden?: boolean;
  hasPool?: boolean;
  hasAlarm?: boolean;
  hasVideoIntercom?: boolean;
  hasSecureDoor?: boolean;
  hasFiber?: boolean;
  createdAt?: number;
  updatedAt?: number;
  /** Agency / agent / private seller contacts (read from `affito`, the view drops them). */
  advertiser?: AdvertiserDTO;
}

export interface AdvertiserPhone {
  type: string;
  value: string;
}

export interface AdvertiserContact {
  name?: string;
  label?: string;
  phones: AdvertiserPhone[];
}

export interface AdvertiserDTO {
  /** 'agency' when an agency block exists (incl. constructors); 'private' for a "privato" seller. */
  kind: 'agency' | 'private' | 'unknown';
  agency?: AdvertiserContact & { url?: string };
  agent?: AdvertiserContact;
}

/** A buono++ (followed) listing with its advertiser contacts, for the Buono++ page. */
export interface FollowedListingDTO extends ListingDTO {
  advertiser: AdvertiserDTO;
  /** Immobiliare publish / last-update dates (unix seconds). */
  createdAt?: number;
  updatedAt?: number;
}

export interface ListingDTO {
  id: number;
  title: string;
  price: number;
  priceFormatted: string;
  energyClass?: string;
  surfaceValue?: string;
  contractValue: string;
  province: string;
  type: string;
  stateMaloi?: StateMaloi;
  followed?: boolean;
  description?: string;
  mLastUpdate?: number;
  floor?: { abbreviation?: string | null; value?: string };
  elevator?: boolean;
  featureElevator?: string;
  accessibility?: number | null;
  photo?: ListingPhoto;
  elevation?:number;
}

export interface MapListingPhoto {
  small: string;
  large: string;
}

export interface MapListingDTO {
  id: number;
  title: string;
  price: number;
  priceFormatted: string;
  contractValue: string;
  province: string;
  type: string;
  stateMaloi?: StateMaloi;
  followed?: boolean;
  description?: string;
  mLastUpdate?: number;
  createdAt: number;
  updatedAt: number;
  location: {
    latitude: number | null;
    longitude: number | null;
    address?: string | null;
    province: string;
  };
  floor?: {
    abbreviation?: string | null;
    value?: string;
  };
  surfaceValue?: string;
  elevator?: boolean;
  featureElevator?: string;
  accessibility?: number | null;
  elevation?: number | null;
  photos: MapListingPhoto[];
}

export interface ListingsQuery {
  page?: number;
  limit?: number;
  province?: string;
  type?: string;
  stateMaloi?: string;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
  accessibility?: string;
  elevator?: string;
  terra?: string;
}

export interface ListingsResponse {
  data: ListingDTO[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface SummaryGroup {
  province: string;
  type: string;
  total: number;
  accept: number;
  deny: number;
  wait: number;
  emptyChoise: number;
  elevator: number;
}

export interface SummaryResponse {
  groups: SummaryGroup[];
  totals: {
    total: number;
    accept: number;
    deny: number;
    wait: number;
    emptyChoise: number;
  };
}

export interface StatisticGroup {
  province: string;
  type: string;
  total: number;
  disable_si: number;
  disable_no: number;
  disable_senza: number;
  state_si: number;
  state_no: number;
  state_cosi: number;
  state_senza: number;
  elevator_si: number;
  elevator_no: number;
  elevator_senza: number;
}

export interface StatisticResponse {
  groups: StatisticGroup[];
}

export interface FeaturedListingDTO {
  id: number;
  title: string;
  priceFormatted: string;
  province: string;
  type: string;
  contractValue: string;
  surfaceValue?: string;
  floor?: { abbreviation?: string | null; value?: string };
  photo?: ListingPhoto;
}
