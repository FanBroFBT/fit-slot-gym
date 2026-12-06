export interface SearchTrainer {
  trainer_id: string;
  full_name: string;
  specialization: string;
  experience_years: number;
}
export interface SearchExercise {
  slug: string;
  name: string;
  muscle_group: string;
  difficulty: string;
  equipment: string;
}
export interface GymNews {
  id: number;
  title: string;
  content: string;
  image_url: string | null;
  created_at: string;
}
export interface CatalogSearchResults {
  query: string;
  total: number;
  trainers: SearchTrainer[];
  exercises: SearchExercise[];
  news: GymNews[];
}
export type NewsPayload = Pick<GymNews, 'title' | 'content' | 'image_url'>;
