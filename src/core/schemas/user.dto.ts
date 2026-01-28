import { TWorkerMenu, TWorkerProfiles } from './worker.dto';

export const AFFILIATE_COOKIE_NAME = 'affiliate_code';

export type TUserProfile = {
  name: string;
  email: string;
  profile_image_url?: string;
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  workerprofiles: TWorkerProfiles[];
};

export type TUserUpdate = {
  name: string;
  email: string;
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
};

type TUserMenu = {
  id: string;
  full_name: string;
  email: string;
  profile_image_url?: string | null;
  provider?: string;
  city?: string;
  state?: string;
};

export type TUserAvatarMenu = {
  user: TUserMenu;
  workerProfile?: TWorkerMenu | null;
  managerLink?: boolean;
};
