import type { Exercise, FitnessPlan, FitnessGoal, WeeklyReport, WaitlistEntry, TrainerSession, TimeOff, BookingPass, CheckinResult } from './week14.models';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AdminTimeOffRequest, AIReply, AuthInfo, AvailabilityResponse, AvailabilitySlot, Booking, Certificate,
  CreateBookingBody, CreateTrainerBody, Member, MembershipStatus,
  MyStats, NotificationsResponse, SlotsResponse, Summary, TimeOffKind, TimeOffRequest, TimeOffStatus, Trainer,
  TrainerReviews, TrainingType, Wallet, BusiestTrainer
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = '/api';
  login(email: string, password: string): Observable<AuthInfo> { return this.http.post<AuthInfo>(`${this.base}/login/`, { email, password }); }
  register(body: { full_name: string; phone: string; email: string; password: string }): Observable<AuthInfo> { return this.http.post<AuthInfo>(`${this.base}/register/`, body); }
  trainers(): Observable<Trainer[]> { return this.http.get<Trainer[]>(`${this.base}/trainers/`); }
  trainer(id: string): Observable<Trainer> { return this.http.get<Trainer>(`${this.base}/trainers/${encodeURIComponent(id)}/`); }
  slots(id: string, date: string, training_type: TrainingType = 'individual'): Observable<SlotsResponse> {
    return this.http.get<SlotsResponse>(`${this.base}/trainers/${encodeURIComponent(id)}/slots/`, { params: { date, training_type } });
  }
  createBooking(body: CreateBookingBody): Observable<Booking> { return this.http.post<Booking>(`${this.base}/bookings/`, body); }
  myBookings(): Observable<Booking[]> { return this.http.get<Booking[]>(`${this.base}/bookings/my/`); }
  cancelBooking(id: string, body: { choice: 'cancel' | 'reschedule'; new_session_start?: string } = { choice: 'cancel' }): Observable<Booking> {
    return this.http.post<Booking>(`${this.base}/bookings/${id}/cancel/`, body);
  }
  notifications(): Observable<NotificationsResponse> { return this.http.get<NotificationsResponse>(`${this.base}/notifications/`); }
  readNotification(id?: number): Observable<{marked_read: number; unread_count: number}> {
    return this.http.post<{marked_read: number; unread_count: number}>(`${this.base}/notifications/read/`, id === undefined ? {} : { id });
  }
  aiChat(message: string, lang: 'kk' | 'ru' | 'en', history: {role: 'user'|'assistant'; content: string}[] = []): Observable<AIReply> {
    return this.http.post<AIReply>(`${this.base}/ai/chat/`, { message, lang, history });
  }
  trainerReviews(id: string): Observable<TrainerReviews> { return this.http.get<TrainerReviews>(`${this.base}/trainers/${id}/reviews/`); }
  reviewBooking(id: string, rating: number, comment: string): Observable<Booking> { return this.http.post<Booking>(`${this.base}/bookings/${id}/review/`, { rating, comment }); }
  myStats(): Observable<MyStats> { return this.http.get<MyStats>(`${this.base}/stats/my/`); }
  wallet(): Observable<Wallet> { return this.http.get<Wallet>(`${this.base}/wallet/`); }
  topUp(amount: number, payment_method: string): Observable<Wallet> { return this.http.post<Wallet>(`${this.base}/wallet/topup/`, { amount, payment_method }); }
  subscribe(plan: string): Observable<Wallet> { return this.http.post<Wallet>(`${this.base}/wallet/subscribe/`, { plan }); }
  myProfile(): Observable<Member> { return this.http.get<Member>(`${this.base}/profile/`); }
  updateProfile(body: {full_name:string;phone:string;email:string}): Observable<Member> { return this.http.patch<Member>(`${this.base}/profile/`, body); }
  changePassword(body: {old_password:string;new_password:string;new_password_confirm:string}): Observable<{message:string}> {
    return this.http.post<{message:string}>(`${this.base}/change-password/`, body);
  }
  adminBookings(filters: {trainer?: string; status?: string} = {}): Observable<Booking[]> {
    let params = new HttpParams();
    if (filters.trainer) params = params.set('trainer', filters.trainer);
    if (filters.status) params = params.set('status', filters.status);
    return this.http.get<Booking[]>(`${this.base}/admin/bookings/`, { params });
  }
  adminMembers(): Observable<Member[]> { return this.http.get<Member[]>(`${this.base}/admin/members/`); }
  setMemberStatus(id: string, membership_status: MembershipStatus): Observable<Member> {
    return this.http.patch<Member>(`${this.base}/admin/members/${id}/status/`, { membership_status });
  }
  adminSummary(): Observable<Summary> { return this.http.get<Summary>(`${this.base}/admin/summary/`); }
  busiest(year: number, month: number): Observable<BusiestTrainer[]> { return this.http.get<BusiestTrainer[]>(`${this.base}/admin/busiest-trainers/`, { params: { year, month } }); }

  // --- Admin: trainer management ---
  createTrainer(body: CreateTrainerBody): Observable<Trainer> { return this.http.post<Trainer>(`${this.base}/admin/trainers/`, body); }
  adminTimeOff(status?: TimeOffStatus): Observable<AdminTimeOffRequest[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<AdminTimeOffRequest[]>(`${this.base}/admin/time-off/`, { params });
  }
  decideTimeOff(id: number, status: TimeOffStatus): Observable<AdminTimeOffRequest> {
    return this.http.patch<AdminTimeOffRequest>(`${this.base}/admin/time-off/${id}/`, { status });
  }

  // --- Trainer self-service ---
  myTrainerProfile(): Observable<Trainer> { return this.http.get<Trainer>(`${this.base}/trainers/me/`); }
  updateTrainerProfile(body: Partial<{working_hours:string;phone:string;bio:string;experience_years:number;photo:string}>): Observable<Trainer> {
    return this.http.patch<Trainer>(`${this.base}/trainers/me/`, body);
  }
  trainerMyBookings(): Observable<Booking[]> { return this.http.get<Booking[]>(`${this.base}/trainers/me/bookings/`); }
  addCertificate(body: {title:string;issuer:string;year:number;credential_id:string}, file?: File): Observable<Certificate[]> {
    const form = new FormData();
    Object.entries(body).forEach(([k, v]) => form.append(k, String(v)));
    if (file) form.append('file', file);
    return this.http.post<Certificate[]>(`${this.base}/trainers/me/certificates/`, form);
  }
  deleteCertificate(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/trainers/me/certificates/${id}/`); }
  myAvailability(): Observable<AvailabilityResponse> { return this.http.get<AvailabilityResponse>(`${this.base}/trainers/me/availability/`); }
  setAvailability(slots: AvailabilitySlot[]): Observable<AvailabilityResponse> {
    return this.http.put<AvailabilityResponse>(`${this.base}/trainers/me/availability/`, { slots });
  }
  myTimeOff(): Observable<TimeOffRequest[]> { return this.http.get<TimeOffRequest[]>(`${this.base}/trainers/me/time-off/`); }
  requestTimeOff(body: {kind: TimeOffKind; date_from: string; date_to: string; note: string}): Observable<TimeOffRequest> {
    return this.http.post<TimeOffRequest>(`${this.base}/trainers/me/time-off/`, body);
  }

  // Week 14 endpoints. Existing API signatures remain unchanged.
  exercises(): Observable<Exercise[]> { return this.http.get<Exercise[]>(`${this.base}/exercises/`); }
  fitnessPlan(): Observable<FitnessPlan> { return this.http.get<FitnessPlan>(`${this.base}/ai/workout-plan/`); }
  createFitnessPlan(goal: FitnessGoal, days_per_week: number): Observable<FitnessPlan> {
    return this.http.post<FitnessPlan>(`${this.base}/ai/workout-plan/`, {goal, days_per_week});
  }
  weeklyReport(ai=false): Observable<WeeklyReport> {
    return this.http.get<WeeklyReport>(`${this.base}/ai/weekly-report/`,{params:{ai:ai?'1':'0'}});
  }
  waitlist(): Observable<WaitlistEntry[]> { return this.http.get<WaitlistEntry[]>(`${this.base}/waitlist/`); }
  joinWaitlist(trainer_id:string,session_start:string,training_type:string): Observable<WaitlistEntry> {
    return this.http.post<WaitlistEntry>(`${this.base}/waitlist/`,{trainer_id,session_start,training_type});
  }
  cancelWaitlist(id:number): Observable<WaitlistEntry> { return this.http.delete<WaitlistEntry>(`${this.base}/waitlist/${id}/`); }
  bookingPass(id:string): Observable<BookingPass> { return this.http.get<BookingPass>(`${this.base}/bookings/${encodeURIComponent(id)}/qr/`); }
  checkIn(token:string): Observable<CheckinResult> { return this.http.post<CheckinResult>(`${this.base}/attendance/check-in/`,{token}); }
  trainerMe(): Observable<Trainer> { return this.http.get<Trainer>(`${this.base}/trainer/me/`); }
  updateTrainerMe(data:{bio:string;phone:string;working_hours:string;experience_years:number;photo:string}): Observable<Trainer> {
    return this.http.patch<Trainer>(`${this.base}/trainer/me/`,data);
  }
  trainerSessions(): Observable<TrainerSession[]> { return this.http.get<TrainerSession[]>(`${this.base}/trainer/sessions/`); }
  trainerDaysOff(): Observable<TimeOff[]> { return this.http.get<TimeOff[]>(`${this.base}/trainer/days-off/`); }
  addTrainerDayOff(date:string, reason:string): Observable<TimeOff> { return this.http.post<TimeOff>(`${this.base}/trainer/days-off/`,{date,reason}); }
  removeTrainerDayOff(id:number): Observable<{deleted:boolean}> {return this.http.request<{deleted:boolean}>('DELETE',`${this.base}/trainer/days-off/`,{body:{id}});}

  trainerCertificates(): Observable<Certificate[]> { return this.http.get<Certificate[]>(`${this.base}/trainer/certificates/`); }
  addTrainerCertificate(data:{title:string;issuer:string;year:number;credential_id:string},file?:File|null): Observable<Certificate> {
    const form = new FormData();
    form.append('title',data.title);form.append('issuer',data.issuer);form.append('year',String(data.year));form.append('credential_id',data.credential_id);
    if(file)form.append('file',file,file.name);
    return this.http.post<Certificate>(`${this.base}/trainer/certificates/`,form);
  }
  removeTrainerCertificate(id:number): Observable<void> {return this.http.delete<void>(`${this.base}/trainer/certificates/${id}/`);}
}
