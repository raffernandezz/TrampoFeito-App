import { supabase } from '@/utils/supabase';

export async function selectFavoriteStatusAction(workerId: string) {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { favorited: false };
    }

    const { data: favorite, error } = await supabase
      .from('favorites')
      .select('id')
      .eq('auth_id', user.id)
      .eq('worker_id', workerId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error checking favorite status:', error);
      return { favorited: false };
    }

    return { favorited: !!favorite };
  } catch (error) {
    console.error('Unexpected error checking favorite status:', error);
    return { favorited: false };
  }
}
