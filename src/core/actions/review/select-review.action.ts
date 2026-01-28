import { supabase } from '@/utils/supabase';
import { TReviews } from '@/core/schemas/reviews.dto';
import { fixOneToOne } from '@/core/schemas/utils';

export async function selectReviewsAction(
  workerId: string,
  userAuthId?: string
): Promise<[TReviews[], boolean]> {
  try {
    const { data: reviews, error } = await supabase
      .from('reviews')
      .select(
        `id,
        worker_id,
        users_id,
        rating,
        comment,
        created_at,
        users(name, city)`
      )
      .eq('worker_id', workerId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching reviews:', error);
      return [[], true];
    }

    const formattedReviews: TReviews[] = (reviews || []).map((review: any) => ({
      id: review.id,
      worker_id: review.worker_id,
      user_id: review.users_id, // Corrigido: coluna no banco é users_id
      rating: review.rating,
      comment: review.comment,
      created_at: review.created_at,
      username: fixOneToOne(review.users)?.name || 'Anônimo',
      user_city: fixOneToOne(review.users)?.city || null,
    }));

    let enableReview = true;

    if (userAuthId) {
      // Primeiro, busca o ID do usuário na tabela users usando auth_id
      const { data: userProfile } = await supabase
        .from('users')
        .select('id')
        .eq('auth_id', userAuthId)
        .single();

      if (userProfile) {
      const { data: existingReview } = await supabase
        .from('reviews')
        .select('id')
        .eq('worker_id', workerId)
          .eq('users_id', userProfile.id) // Corrigido: coluna no banco é users_id
        .single();

      if (existingReview) {
        enableReview = false;
        }
      }

      // Verifica se o usuário é o próprio trabalhador
      const { data: workerProfile } = await supabase
        .from('workerprofiles')
        .select('auth_id')
        .eq('id', workerId)
        .single();

      if (workerProfile && workerProfile.auth_id === userAuthId) {
        enableReview = false;
      }
    }

    return [formattedReviews, enableReview];
  } catch (error) {
    console.error('Error in selectReviewsAction:', error);
    return [[], true];
  }
}
