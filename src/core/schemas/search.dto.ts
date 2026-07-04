export type TOptionsSelect = {
  cities: string[];
  categories: string[];
  rating: string[];
  availability: string[];
};

export type TSearchFilters = {
  category?: string;
  city?: string;
  rating?: string;
  availability?: string;
  page?: number;
};

export type TQueryFilter = {
  city: string | null;
  category: string | null;
  rating: string | null;
  availability: string | null;
  page: number;
};

export type TSearchFTSFilter = {
  city: string | null;
  search: string | null;
  name: string | null;
  rating: string | null;
  availability: string | null;
  // Geo (opcional): "perto de mim"
  nearMe?: boolean;
  radiusKm?: number | null;
  userLat?: number | null;
  userLng?: number | null;
  page: number;
};
