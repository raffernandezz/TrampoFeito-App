import { supabase } from '@/utils/supabase';
import { TRegister } from '@/core/schemas/auth.dto';
import { sanitizeStr } from '@/lib/sanitize-str';

export async function registerWorkder(formData: TRegister) {
  const {
    data: { user },
    error: errorAuth,
  } = await supabase.auth.getUser();

  const { data, error: errorUsers } = await supabase
    .from('users')
    .select(`id`)
    .eq('auth_id', user?.id)
    .single();

  const { data: existingWorker } = await supabase
    .from('workerprofiles')
    .select('auth_id')
    .eq('auth_id', user?.id)
    .single();

  if (existingWorker) {
    console.log('Worker already registred');
    return { ok: false, error: 'Perfil já cadastrado!' };
  }

  const valid_category = sanitizeStr(formData.serviceCategory);
  if (!valid_category.ok) {
    return { ok: false, error: valid_category.errors[0] };
  }
  const valid_description = sanitizeStr(
    formData.serviceDescription,
    true,
    1600
  );

  if (!valid_description.ok) {
    return { ok: false, error: valid_description.errors[0] };
  }

  const { error: errorProfile } = await supabase.from('workerprofiles').insert({
    auth_id: user?.id,
    worker_user: data?.id,
    phone: formData.phone,
    service_category: formData.serviceCategory,
    service_description: formData.serviceDescription,
    availability: formData.availability,
    experience: formData.experience,
    hourly_rate: formData.hourlyRate,
  });

  if (errorProfile || errorUsers || errorAuth) {
    console.error({
      userid: user?.id,
      users: errorUsers?.message,
      auth: errorAuth?.message,
      profile: errorProfile?.message,
    });
  }

  return { ok: true, error: '' };
}
