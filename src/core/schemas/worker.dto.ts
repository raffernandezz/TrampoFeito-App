export type TWorkerProfiles = {
  phone: string;
  experience: number;
  hourly_rate: number;
  service_category: string;
  service_description: string;
  availability: string;
};

export type TWorkerSearchResult = {
  id: string;
  /** ID do usuário (tabela users/auth), usado para destaque/associação */
  user_auth_id?: string;
  user_name: string;
  user_city: string;
  user_state?: string;
  profile_image_url: string;
  phone?: string;
  // Opcional: se existir no banco, usado para filtro por raio
  user_latitude?: number | null;
  user_longitude?: number | null;
  distance_km?: number;
  service_category: string;
  service_description: string;
  hourly_rate: number;
  average_rating: number;
  total_reviews: number;
  experience: string;
  availability: string;
};

export type TWorkerMenu = {
  service_category: string;
  average_rating: number;
  total_reviews: number;
};
