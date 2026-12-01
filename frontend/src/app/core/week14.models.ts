export type FitnessGoal = 'muscle' | 'weight' | 'fitness';
export interface Exercise {
  slug:string; name:string; muscle_group:string; difficulty:string;
  equipment:string; instructions:string; duration_min:number;
}
export interface PlannedExercise extends Exercise { sets:number; reps:string; }
export interface PlanDay { day:number; focus:string; exercises:PlannedExercise[]; note:string; }
export interface FitnessPlan {
  id:number; goal:FitnessGoal; goal_label:string; days_per_week:number;
  created_at:string; plan:PlanDay[];
}
export interface WeeklyReport {
  period_start:string; period_end:string; sessions_scheduled_in_past:number;
  checked_in:number; completed_status:number;
  by_trainer:{trainer__full_name:string;sessions:number}[];
  summary:string; provider:string; provider_error:string|null;
}
export interface WaitlistEntry { id:number; trainer_id:string; trainer_name:string; session_start:string; training_type:string; status:string; }
export interface TrainerSession { booking_id:string; member_name:string; session_start:string; status:string; training_type:string; checked_in:boolean; }
export interface TimeOff { id:number; date:string; reason:string; }
export interface BookingPass {booking_id?:string; image:string|null; token?:string; checked_in:boolean; expires_seconds?:number;}
export interface CheckinResult {checked_in:boolean; booking_id:string; trainer:string; member_name:string; at:string;}
