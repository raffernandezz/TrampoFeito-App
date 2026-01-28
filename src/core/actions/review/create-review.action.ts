import { supabase } from '@/utils/supabase';

export async function createReviewAction(formData: {
  workerId: string;
  rating: number;
  comment?: string;
}) {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { error: 'Você deve estar logado para avaliar profissionais' };
    }

    const { data: userProfile } = await supabase
      .from('users')
      .select('id')
      .eq('auth_id', user.id)
      .single();

    if (!userProfile) {
      return { error: 'Perfil de usuário não encontrado' };
    }

    const { data: existingReview } = await supabase
      .from('reviews')
      .select('id')
      .eq('worker_id', formData.workerId)
      .eq('users_id', userProfile.id) // Corrigido: coluna no banco é users_id
      .single();

    if (existingReview) {
      return { error: 'Você já avaliou este profissional' };
    }

    const { data: workerProfile } = await supabase
      .from('workerprofiles')
      .select('auth_id, worker_user')
      .eq('id', formData.workerId)
      .single();

    if (workerProfile && workerProfile.auth_id === user.id) {
      return { error: 'Você não pode avaliar seu próprio perfil' };
    }

    const { error: insertError } = await supabase.from('reviews').insert({
      worker_id: formData.workerId,
      users_id: userProfile.id, // Corrigido: coluna no banco é users_id
      rating: formData.rating,
      comment: formData.comment || null,
    });

    if (insertError) {
      console.error('Error creating review:', insertError);
      return { error: 'Falha ao criar avaliação' };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error creating review:', error);
    return { error: 'Ocorreu um erro inesperado' };
  }
}
