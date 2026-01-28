import { supabase } from '@/utils/supabase';

export async function toggleFavorite(workerId: string) {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        message: 'Você deve estar logado para favoritar profissionais',
      };
    }

    const { data: existingFavorite, error: checkError } = await supabase
      .from('favorites')
      .select('id')
      .eq('auth_id', user.id)
      .eq('worker_id', workerId)
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      console.error('Error checking favorite:', checkError);
      return {
        success: false,
        message: 'Falha ao verificar o status favorito',
      };
    }

    if (existingFavorite) {
      const { error: deleteError } = await supabase
        .from('favorites')
        .delete()
        .eq('auth_id', user.id)
        .eq('worker_id', workerId);

      if (deleteError) {
        console.error('Error removing favorite:', deleteError);
        return { success: false, message: 'Falha ao remover dos favoritos' };
      }

      return { success: true, message: 'Removido dos favoritos' };
    } else {
      const { error: insertError } = await supabase.from('favorites').insert({
        auth_id: user.id,
        worker_id: workerId,
      });

      if (insertError) {
        console.error('Error adding favorite:', insertError);
        return { success: false, message: 'Falha ao adicionar aos favoritos' };
      }

      return { success: true, message: 'Adicionado aos favoritos' };
    }
  } catch (error) {
    console.error('Unexpected error toggling favorite:', error);
    return { success: false, message: 'Ocorreu um erro inesperado' };
  }
}
