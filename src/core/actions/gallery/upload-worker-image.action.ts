import { supabase } from '@/utils/supabase';

export async function uploadWorkerImage(
  file: { uri: string; type: string; name: string },
  caption?: string
) {
  try {
    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { error: 'Você deve estar logado para enviar imagens' };
    }

    // Check if user has a worker profile
    const { data: workerProfile, error: profileError } = await supabase
      .from('workerprofiles')
      .select('id, auth_id')
      .eq('auth_id', user.id)
      .single();

    if (profileError || !workerProfile) {
      return {
        error: 'Perfil de trabalhador não encontrado. Crie um perfil de trabalhador primeiro.',
      };
    }

    // Create file path: worker_id/timestamp.extension
    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `${workerProfile.id}/${Date.now()}.${fileExt}`;

    // Read file and convert to blob
    const response = await fetch(file.uri);
    const blob = await response.blob();

    // Upload image to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('worker-gallery')
      .upload(fileName, blob, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || 'image/jpeg',
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return { error: 'Falha ao carregar a imagem. Tente novamente.' };
    }

    // Get public URL for the uploaded image
    const {
      data: { publicUrl },
    } = supabase.storage.from('worker-gallery').getPublicUrl(fileName);

    // Get next order number
    const { data: lastImage } = await supabase
      .from('worker_images')
      .select('image_order')
      .eq('worker_id', user.id)
      .order('image_order', { ascending: false })
      .limit(1)
      .single();

    const nextOrder = (lastImage?.image_order || 0) + 1;

    // Insert image record
    const { data: imageData, error: insertError } = await supabase
      .from('worker_images')
      .insert({
        worker_id: user.id,
        image_url: publicUrl,
        image_path: fileName,
        image_order: nextOrder,
        caption: caption || null,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting image record:', insertError);
      // Clean up uploaded file
      await supabase.storage.from('worker-gallery').remove([fileName]);
      return {
        error: 'Falha ao salvar o registro da imagem. Tente novamente.',
      };
    }

    return { success: true, image: imageData };
  } catch (error) {
    console.error('Unexpected error uploading image:', error);
    return { error: 'Ocorreu um erro inesperado. Tente novamente.' };
  }
}

export async function deleteWorkerImage(imageId: string) {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { error: 'Você deve estar logado para excluir imagens' };
    }

    // Get image record
    const { data: image, error: fetchError } = await supabase
      .from('worker_images')
      .select('id, image_path, worker_id')
      .eq('id', imageId)
      .single();

    if (fetchError || !image) {
      return { error: 'Imagem não encontrada' };
    }

    // Verify ownership
    if (image.worker_id !== user.id) {
      return { error: 'Você não tem permissão para excluir esta imagem' };
    }

    // Delete from storage
    if (image.image_path) {
      const { error: storageError } = await supabase.storage
        .from('worker-gallery')
        .remove([image.image_path]);

      if (storageError) {
        console.error('Storage delete error:', storageError);
      }
    }

    // Delete record
    const { error: deleteError } = await supabase
      .from('worker_images')
      .delete()
      .eq('id', imageId);

    if (deleteError) {
      return { error: 'Falha ao excluir a imagem. Tente novamente.' };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error deleting image:', error);
    return { error: 'Ocorreu um erro inesperado. Tente novamente.' };
  }
}

export async function updateImageCaption(imageId: string, caption: string) {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { error: 'Você deve estar logado para atualizar imagens' };
    }

    // Get image record
    const { data: image, error: fetchError } = await supabase
      .from('worker_images')
      .select('id, worker_id')
      .eq('id', imageId)
      .single();

    if (fetchError || !image) {
      return { error: 'Imagem não encontrada' };
    }

    // Verify ownership
    if (image.worker_id !== user.id) {
      return { error: 'Você não tem permissão para atualizar esta imagem' };
    }

    // Update caption
    const { error: updateError } = await supabase
      .from('worker_images')
      .update({ caption })
      .eq('id', imageId);

    if (updateError) {
      return { error: 'Falha ao atualizar a legenda. Tente novamente.' };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error updating caption:', error);
    return { error: 'Ocorreu um erro inesperado. Tente novamente.' };
  }
}
