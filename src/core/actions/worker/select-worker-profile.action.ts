import { supabase } from '@/utils/supabase';
import { fixOneToOne } from '@/core/schemas/utils';

export async function selectWorkerProfile(workerId: string, userAuthId?: string) {
  try {
    const { data: profile, error } = await supabase
      .from('workerprofiles')
      .select(
        `id,
        auth_id,
        phone,
        service_category,
        service_description,
        availability,
        experience,
        hourly_rate,
        average_rating,
        total_reviews,
        completed_jobs,
        users(name, email, city, state, profile_image_url)`
      )
      .eq('id', workerId)
      .single();

    if (error || !profile) {
      console.error('Error fetching worker profile:', error);
      return null;
    }

    let enableReview = true;

    if (userAuthId && profile.auth_id === userAuthId) {
      enableReview = false;
    }

    const data = {
      name: fixOneToOne(profile.users)?.name || '',
      email: fixOneToOne(profile.users)?.email || '',
      city: fixOneToOne(profile.users)?.city || '',
      state: fixOneToOne(profile.users)?.state || '',
      profile_image_url: fixOneToOne(profile.users)?.profile_image_url || '',
      phone: profile.phone,
      service_category: profile.service_category,
      service_description: profile.service_description,
      availability: profile.availability,
      experience: profile.experience,
      hourly_rate: profile.hourly_rate,
      rating: profile.average_rating || 0,
      total_reviews: profile.total_reviews || 0,
      completed_jobs: profile.completed_jobs || 0,
    };

    let favorited = false;

    if (userAuthId) {
      const { data: favorite } = await supabase
        .from('favorites')
        .select('id')
        .eq('auth_id', userAuthId)
        .eq('worker_id', workerId)
        .single();

      favorited = !!favorite;
    }

    return {
      info: data,
      enableReview,
      favorited,
    };
  } catch (error) {
    console.error('Error in selectWorkerProfile:', error);
    return null;
  }
}
