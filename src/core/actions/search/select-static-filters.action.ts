import { TOptionsSelect } from '@/core/schemas/search.dto';
import { availabilityArr, categoryArr, ratingArr } from '../filters-options';

export async function selectStaticFilters(): Promise<TOptionsSelect> {
  const optionsSelect = {
    cities: [],
    categories: categoryArr,
    rating: ratingArr,
    availability: availabilityArr,
  };

  return optionsSelect;
}
