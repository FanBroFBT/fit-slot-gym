import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { I18nService } from '../core/i18n.service';
import { ApiError, AvailabilitySlot, Booking, Certificate, TimeOffKind, TimeOffRequest, Trainer } from '../core/models';
import { ToastService } from '../core/toast.service';

const WEEKDAYS = [
  { value: 0, label: 'Monday' }, { value: 1, label: 'Tuesday' }, { value: 2, label: 'Wednesday' },
  { value: 3, label: 'Thursday' }, { value: 4, label: 'Friday' }, { value: 5, label: 'Saturday' },
  { value: 6, label: 'Sunday' },
];
const MIN_WEEKLY_HOURS = 30;

@Component({
  selector: 'app-trainer-dashboard',
  imports: [FormsModule],
  template: `
  <h2>{{ i18n.t('My trainer profile') }}</h2>

  @if (profile(); as p) {
    <div class="grid grid-4 mt">
      <div class="card"><p>{{ i18n.t('Average rating') }}</p><h1>{{ p.avg_rating ?? '—' }}</h1></div>
      <div class="card"><p>{{ i18n.t('Reviews') }}</p><h1>{{ p.reviews_count }}</h1></div>
      <div class="card"><p>{{ i18n.t('Total bookings') }}</p><h1>{{ bookings().length }}</h1></div>
      <div class="card"><p>{{ i18n.t('Upcoming') }}</p><h1>{{ upcomingCount() }}</h1></div>
    </div>
  }

  <div class="grid grid-3 mt">
    <form class="card profile-form" (ngSubmit)="save()">
      <h3>{{ i18n.t('Working info') }}</h3>
      <label>{{ i18n.t('Working hours') }} (HH:MM-HH:MM)</label>
      <input [(ngModel)]="workingHours" name="workingHours" required placeholder="09:00-18:00" />
      <label>{{ i18n.t('Phone') }}</label>
      <input [(ngModel)]="phone" name="phone" />
      <label>{{ i18n.t('Experience (years)') }}</label>
      <input [(ngModel)]="experienceYears" name="experienceYears" type="number" min="0" />
      <label>{{ i18n.t('Photo URL') }}</label>
      <input [(ngModel)]="photo" name="photo" />
      <label>{{ i18n.t('Bio') }}</label>
      <textarea [(ngModel)]="bio" name="bio" rows="4"></textarea>
      <button class="btn btn-primary mt" type="submit" [disabled]="busy()">{{ i18n.t('Save changes') }}</button>
    </form>

    <div class="card">
      <h3>{{ i18n.t('Certificates') }}</h3>
      <div class="grid" style="gap: 8px; margin-top: 8px;">
        @for (c of certificates(); track c.id) {
          <div class="row between" style="border:1px solid var(--border); border-radius:8px; padding:8px;">
            <div>
              <strong>{{ c.title }}</strong>
              <p class="muted" style="margin:2px 0 0; font-size:.85rem;">{{ c.issuer }} · {{ c.year }}</p>
              @if (c.file) {
                <a [href]="c.file" target="_blank" style="font-size:.8rem;">{{ i18n.t('View file') }}</a>
              }
            </div>
            <button class="btn btn-danger btn-sm" (click)="removeCertificate(c.id)">✕</button>
          </div>
        } @empty { <p class="muted">{{ i18n.t('No certificates yet') }}</p> }
      </div>

      <form class="mt" (ngSubmit)="addCert()">
        <label>{{ i18n.t('Title') }}</label>
        <input [(ngModel)]="newTitle" name="newTitle" required />
        <label>{{ i18n.t('Issuer') }}</label>
        <input [(ngModel)]="newIssuer" name="newIssuer" required />
        <label>{{ i18n.t('Year') }}</label>
        <input [(ngModel)]="newYear" name="newYear" type="number" required />
        <label>{{ i18n.t('Credential ID') }}</label>
        <input [(ngModel)]="newCredentialId" name="newCredentialId" />
        <label>{{ i18n.t('Certificate file') }}</label>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png" (change)="onFileSelected($event)" />
        <button class="btn btn-primary mt" type="submit" [disabled]="certBusy()">{{ i18n.t('Add certificate') }}</button>
      </form>
    </div>

    <div class="card">
      <h3>{{ i18n.t('My bookings') }}</h3>
      <div class="grid" style="gap: 8px; margin-top: 8px;">
        @for (b of bookings(); track b.booking_id) {
          <div style="border:1px solid var(--border); border-radius:8px; padding:8px;">
            <strong>{{ b.member_name }}</strong> <span class="badge b-{{ b.status }}">{{ b.status }}</span>
            <p class="muted" style="margin:2px 0 0; font-size:.85rem;">{{ b.session_start }}</p>
          </div>
        } @empty { <p class="muted">{{ i18n.t('No bookings yet') }}</p> }
      </div>
    </div>
  </div>

  <div class="grid grid-2 mt">
    <div class="card">
      <h3>{{ i18n.t('Weekly availability') }}</h3>
      <p class="muted" style="font-size:.85rem;">{{ i18n.t('Mark the hours you are free to train. At least') }} {{ minWeeklyHours }}{{ i18n.t('h per week required') }}</p>
      <div class="grid" style="gap:8px; margin-top:8px;">
        @for (day of weekdays; track day.value) {
          <div class="row" style="align-items:center; gap:8px;">
            <span style="width:92px; font-size:.85rem;">{{ i18n.t(day.label) }}</span>
            @if (slotFor(day.value); as slot) {
              <input type="time" [(ngModel)]="slot.start_time" [name]="'start' + day.value" style="width:110px" />
              <span>–</span>
              <input type="time" [(ngModel)]="slot.end_time" [name]="'end' + day.value" style="width:110px" />
              <button class="btn btn-sm btn-danger" type="button" (click)="removeDay(day.value)">✕</button>
            } @else {
              <button class="btn btn-sm" type="button" (click)="addDay(day.value)">{{ i18n.t('I am free this day') }}</button>
            }
          </div>
        }
      </div>
      <p class="mt-s" [class.accent]="totalHours() >= minWeeklyHours" [style.color]="totalHours() < minWeeklyHours ? 'var(--danger, #e05252)' : null">
        <b>{{ totalHours() }}h</b> / {{ minWeeklyHours }}h {{ i18n.t('this week') }}
      </p>
      @if (availabilityError()) { <div class="alert alert-error mt-s" role="alert">{{ availabilityError() }}</div> }
      <button class="btn btn-primary mt" type="button" [disabled]="availabilityBusy()" (click)="saveAvailability()">{{ i18n.t('Save schedule') }}</button>
    </div>

    <div class="card">
      <h3>{{ i18n.t('Vacation & sick leave') }}</h3>
      <form (ngSubmit)="submitTimeOff()">
        <label>{{ i18n.t('Type') }}</label>
        <select [(ngModel)]="timeOffKind" name="timeOffKind">
          <option value="vacation">{{ i18n.t('Vacation') }}</option>
          <option value="sick">{{ i18n.t('Sick leave') }}</option>
        </select>
        <label>{{ i18n.t('From') }}</label>
        <input [(ngModel)]="timeOffFrom" name="timeOffFrom" type="date" required />
        <label>{{ i18n.t('To') }}</label>
        <input [(ngModel)]="timeOffTo" name="timeOffTo" type="date" required />
        <label>{{ i18n.t('Note to administrator') }}</label>
        <textarea [(ngModel)]="timeOffNote" name="timeOffNote" rows="2" placeholder="e.g. flu, doctor's note to follow"></textarea>
        <button class="btn btn-primary mt" type="submit" [disabled]="timeOffBusy()">{{ i18n.t('Send request') }}</button>
      </form>
      <div class="grid" style="gap:8px; margin-top:14px;">
        @for (r of timeOffRequests(); track r.id) {
          <div style="border:1px solid var(--border); border-radius:8px; padding:8px;">
            <div class="row between">
              <strong>{{ r.kind === 'sick' ? i18n.t('Sick leave') : i18n.t('Vacation') }}</strong>
              <span class="badge b-{{ r.status }}">{{ r.status }}</span>
            </div>
            <p class="muted" style="margin:2px 0 0; font-size:.85rem;">{{ r.date_from }} → {{ r.date_to }}</p>
            @if (r.note) { <p style="margin:2px 0 0; font-size:.85rem;">{{ r.note }}</p> }
          </div>
        } @empty { <p class="muted">{{ i18n.t('No requests yet') }}</p> }
      </div>
    </div>
  </div>

  <div class="card mt" style="max-width: 420px;">
    <h3>{{ i18n.t('Change password') }}</h3>
    <form (ngSubmit)="changePassword()">
      <label>{{ i18n.t('Old password') }}</label>
      <input [(ngModel)]="oldPassword" name="old" type="password" required />
      <label>{{ i18n.t('New password') }}</label>
      <input [(ngModel)]="newPassword" name="new" type="password" required minlength="8" maxlength="64" />
      <label>{{ i18n.t('Confirm password') }}</label>
      <input [(ngModel)]="confirm" name="confirm" type="password" required />
      <button class="btn btn-primary mt" type="submit" [disabled]="pwBusy()">{{ i18n.t('Update password') }}</button>
    </form>
  </div>
  `,
  styles: `.profile-form{display:block}.profile-form input,.profile-form textarea{max-width:100%;width:100%}`
})
export class TrainerDashboardComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  i18n = inject(I18nService);

  busy = signal(false);
  certBusy = signal(false);
  pwBusy = signal(false);
  profile = signal<Trainer | null>(null);
  certificates = signal<Certificate[]>([]);
  bookings = signal<Booking[]>([]);
  upcomingCount = computed(() => this.bookings().filter(b => b.status === 'Confirmed').length);

  workingHours = ''; phone = ''; bio = ''; experienceYears = 0; photo = '';
  newTitle = ''; newIssuer = ''; newYear = new Date().getFullYear(); newCredentialId = '';
  selectedFile: File | null = null;
  oldPassword = ''; newPassword = ''; confirm = '';

  weekdays = WEEKDAYS;
  minWeeklyHours = MIN_WEEKLY_HOURS;
  availabilitySlots = signal<AvailabilitySlot[]>([]);
  availabilityBusy = signal(false);
  availabilityError = signal('');
  totalHours = computed(() => Math.round(this.availabilitySlots().reduce((sum, s) => sum + this.hoursOf(s), 0) * 100) / 100);

  timeOffRequests = signal<TimeOffRequest[]>([]);
  timeOffBusy = signal(false);
  timeOffKind: TimeOffKind = 'vacation';
  timeOffFrom = ''; timeOffTo = ''; timeOffNote = '';

  ngOnInit() {
    this.api.myTrainerProfile().subscribe((t: Trainer) => {
      this.profile.set(t);
      this.workingHours = t.working_hours;
      this.phone = t.phone ?? '';
      this.bio = t.bio;
      this.experienceYears = t.experience_years;
      this.photo = t.photo ?? '';
      this.certificates.set(t.certificates);
    });
    this.api.trainerMyBookings().subscribe(b => this.bookings.set(b));
    this.api.myAvailability().subscribe(a => this.availabilitySlots.set(a.slots));
    this.api.myTimeOff().subscribe(r => this.timeOffRequests.set(r));
  }

  private hoursOf(slot: AvailabilitySlot): number {
    const [sh, sm] = slot.start_time.split(':').map(Number);
    const [eh, em] = slot.end_time.split(':').map(Number);
    return Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
  }

  slotFor(weekday: number): AvailabilitySlot | undefined {
    return this.availabilitySlots().find(s => s.weekday === weekday);
  }

  addDay(weekday: number) {
    this.availabilitySlots.update(list => [...list, { weekday, start_time: '09:00', end_time: '12:00' }]);
  }

  removeDay(weekday: number) {
    this.availabilitySlots.update(list => list.filter(s => s.weekday !== weekday));
  }

  saveAvailability() {
    this.availabilityError.set('');
    this.availabilityBusy.set(true);
    this.api.setAvailability(this.availabilitySlots()).subscribe({
      next: res => {
        this.availabilityBusy.set(false);
        this.availabilitySlots.set(res.slots);
        this.toast.show(this.i18n.t('Profile updated'), 'success');
      },
      error: (e: HttpErrorResponse) => {
        this.availabilityBusy.set(false);
        this.availabilityError.set((e.error as ApiError)?.message ?? this.i18n.t('Operation failed'));
      }
    });
  }

  submitTimeOff() {
    if (!this.timeOffFrom || !this.timeOffTo) return;
    this.timeOffBusy.set(true);
    this.api.requestTimeOff({
      kind: this.timeOffKind, date_from: this.timeOffFrom, date_to: this.timeOffTo, note: this.timeOffNote,
    }).subscribe({
      next: r => {
        this.timeOffBusy.set(false);
        this.timeOffRequests.update(list => [r, ...list]);
        this.timeOffFrom = ''; this.timeOffTo = ''; this.timeOffNote = '';
        this.toast.show(this.i18n.t('Request sent'), 'success');
      },
      error: (e: HttpErrorResponse) => {
        this.timeOffBusy.set(false);
        this.toast.show((e.error as ApiError)?.message ?? this.i18n.t('Operation failed'), 'error');
      }
    });
  }

  save() {
    this.busy.set(true);
    this.api.updateTrainerProfile({
      working_hours: this.workingHours, phone: this.phone, bio: this.bio,
      experience_years: this.experienceYears, photo: this.photo,
    }).subscribe({
      next: () => { this.busy.set(false); this.toast.show(this.i18n.t('Profile updated'), 'success'); },
      error: (e: HttpErrorResponse) => { this.busy.set(false); this.toast.show((e.error as ApiError)?.message ?? this.i18n.t('Operation failed'), 'error'); }
    });
  }

  onFileSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  addCert() {
    if (!this.newTitle || !this.newIssuer || !this.newYear) return;
    this.certBusy.set(true);
    this.api.addCertificate({
      title: this.newTitle, issuer: this.newIssuer, year: this.newYear, credential_id: this.newCredentialId,
    }, this.selectedFile ?? undefined).subscribe({
      next: (list) => {
        this.certBusy.set(false);
        this.certificates.set(list);
        this.newTitle = ''; this.newIssuer = ''; this.newCredentialId = ''; this.selectedFile = null;
        this.toast.show(this.i18n.t('Certificate added'), 'success');
      },
      error: (e: HttpErrorResponse) => { this.certBusy.set(false); this.toast.show((e.error as ApiError)?.message ?? this.i18n.t('Operation failed'), 'error'); }
    });
  }

  removeCertificate(id: number) {
    this.api.deleteCertificate(id).subscribe({
      next: () => this.certificates.update(list => list.filter(c => c.id !== id)),
      error: () => this.toast.show(this.i18n.t('Operation failed'), 'error')
    });
  }

  changePassword() {
    if (this.newPassword !== this.confirm) { this.toast.show(this.i18n.t('Passwords do not match'), 'error'); return; }
    this.pwBusy.set(true);
    this.api.changePassword({ old_password: this.oldPassword, new_password: this.newPassword, new_password_confirm: this.confirm }).subscribe({
      next: () => { this.pwBusy.set(false); this.oldPassword = ''; this.newPassword = ''; this.confirm = ''; this.toast.show(this.i18n.t('Password updated'), 'success'); },
      error: (e: HttpErrorResponse) => { this.pwBusy.set(false); this.toast.show((e.error as ApiError)?.message ?? this.i18n.t('Operation failed'), 'error'); }
    });
  }
}
