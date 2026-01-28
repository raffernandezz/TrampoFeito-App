import { formatBrazilPhone } from '@/components/input-zod-validations';
import { TRegister } from '@/core/schemas/auth.dto';
import { TUserUpdate } from '@/core/schemas/user.dto';
import { supabase } from '@/utils/supabase';

export async function updateUser(
  formUser?: TUserUpdate,
  formWorker?: TRegister
) {
  try {
    const {
      data: { user },
      error: errorAuth,
    } = await supabase.auth.getUser();

    if (errorAuth || !user) {
      return false;
    }

    if (formWorker) {
      const { error: errorProfile } = await supabase
        .from('workerprofiles')
        .update({
          phone: formatBrazilPhone(formWorker.phone),
          service_category: formWorker.serviceCategory,
          service_description: formWorker.serviceDescription,
          availability: formWorker.availability,
          experience: formWorker.experience,
          hourly_rate: formWorker.hourlyRate,
        })
        .eq('auth_id', user.id);

      if (errorProfile) {
        console.error({
          userid: user.id,
          profile: errorProfile.message,
        });
        return false;
      }

      return true;
    }

    if (formUser) {
      const { error: errorUsers } = await supabase
        .from('users')
        .update({
          name: formUser.name,
          email: formUser.email,
          cep: formUser.cep,
          street: formUser.street,
          number: formUser.number,
          complement: formUser.complement,
          neighborhood: formUser.neighborhood,
          city: formUser.city,
          state: formUser.state,
        })
        .eq('auth_id', user.id);

      if (errorUsers) {
        console.error({
          userid: user.id,
          profile: errorUsers.message,
        });
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('Error in updateUser:', error);
    return false;
  }
}
