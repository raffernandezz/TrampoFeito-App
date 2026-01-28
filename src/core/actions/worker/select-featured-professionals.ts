import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { supabase } from '@/utils/supabase';
import { fixOneToOne } from '@/core/schemas/utils';

export async function selectFeaturedProfissionals() {
  try {
    // Timeout de 10 segundos
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Timeout')), 10000)
    );

    const queryPromise = supabase
      .from('workerprofiles')
      .select(
        `id,
        service_category,
        service_description,
        experience,
        hourly_rate,
        average_rating,
        total_reviews,
        availability,
        users (name, city, profile_image_url)`
      )
      .eq('active', true)
      .order('average_rating', { ascending: false })
      .limit(20);

    const { data: featuredWorkers, error } = await Promise.race([
      queryPromise,
      timeoutPromise,
    ]) as any;

    if (error) {
      console.warn('Erro ao buscar profissionais em destaque:', error?.message || error);
      return [];
    }

    const dataWorker: TWorkerSearchResult[] = [];

    featuredWorkers?.forEach((item) => {
      dataWorker.push({
        id: item.id,
        user_name: fixOneToOne(item.users)?.name || '',
        user_city: fixOneToOne(item.users)?.city || '',
        profile_image_url: fixOneToOne(item.users)?.profile_image_url || '',
        service_category: item.service_category,
        service_description: item.service_description,
        hourly_rate: item.hourly_rate,
        average_rating: item.average_rating || 0,
        total_reviews: item.total_reviews || 0,
        experience: String(item.experience || 0),
        availability: item.availability,
      });
    });

    return dataWorker;
  } catch (error) {
    console.error('Erro ao buscar profissionais em destaque:', error);
    return [];
  }
}
