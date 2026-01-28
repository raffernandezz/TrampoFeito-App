export type TWorkerImage = {
  id: string;
  worker_id: string;
  image_url: string;
  image_path: string;
  image_order: number;
  caption: string | null;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
};
