import { supabase } from '@/utils/supabase';
import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { fixOneToOne } from '@/core/schemas/utils';

export async function selectFavoriteAction(userAuthId: string) {
  if (!userAuthId) {
    return [];
  }

  try {
    const { data: favorites, error: favoritesErros } = await supabase
      .from('favorites')
      .select(`worker_id, created_at`)
      .eq('auth_id', userAuthId)
      .order('created_at', { ascending: false });

    if (favoritesErros) {
      console.error('Error fetching favorite workers:', favoritesErros);
      return [];
    }

    if (!favorites || favorites.length === 0) {
      return [];
    }

    const workersId = favorites.map((fav) => fav.worker_id);

    const { data: featuredWorkers, error } = await supabase
      .from('workerprofiles')
      .select(
        `id,
        phone,
        service_category,
        service_description,
        experience,
        hourly_rate,
        average_rating,
        total_reviews,
        availability,
        active,
        users (name, city, state, profile_image_url)`
      )
      .eq('active', true)
      .in('id', workersId);

    if (error) {
      console.error({
        error: error?.message,
      });
      return [];
    }

    const dataWorker: TWorkerSearchResult[] = [];

    featuredWorkers?.forEach((item) => {
      dataWorker.push({
        id: String(item.id),
        user_name: fixOneToOne(item.users)?.name || '',
        user_city: fixOneToOne(item.users)?.city || '',
        user_state: fixOneToOne(item.users)?.state || '',
        profile_image_url: fixOneToOne(item.users)?.profile_image_url || '',
        phone: item.phone || undefined,
        service_category: item.service_category,
        service_description: item.service_description,
        hourly_rate: item.hourly_rate,
        average_rating: item.average_rating || 0,
        total_reviews: item.total_reviews || 0,
        experience: String(item.experience),
        availability: item.availability,
      });
    });

    return dataWorker;
  } catch (error) {
    console.error('Error in selectFavoriteAction:', error);
    return [];
  }
}
