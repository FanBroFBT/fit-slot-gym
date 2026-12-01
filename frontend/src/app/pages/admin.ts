import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AdminTimeOffRequest, ApiError, Booking, CreateTrainerBody, Member, MembershipStatus, Summary, Trainer } from '../core/models';
import { ToastService } from '../core/toast.service';
import { I18nService } from '../core/i18n.service';

type Tab = 'bookings' | 'members' | 'busiest' | 'trainers' | 'time-off';

@Component({
  selector: 'app-admin',
  imports: [FormsModule, DatePipe],
  template: `
  <h2>Admin dashboard</h2>
  @if (summary(); as s) {
    <div class="grid grid-4">
      <div class="card"><p>Bookings today</p><h1 class="accent">{{ s.bookings_today }}</h1></div>
      <div class="card"><p>Active members</p><h1>{{ s.active_members }}</h1></div>
      <div class="card"><p>Revenue this month</p><h1>{{ s.revenue_month_kzt }} <small class="muted">KZT</small></h1></div>
      <div class="card"><p>Cancellation rate</p><h1>{{ s.cancellation_rate }}%</h1></div>
    </div>
  }
  <div class="row mt">
    @for (t of tabs; track t) { <button class="chip" [class.on]="tab() === t" (click)="tab.set(t)">{{ labels[t] }}</button> }
  </div>

  @if (tab() === 'bookings') {
    <div class="card mt">
      <div class="row">
        <select style="width:auto" [(ngModel)]="fTrainer" (ngModelChange)="loadBookings()">
          <option value="">All trainers</option>
          @for (t of trainers(); track t.trainer_id) { <option [value]="t.trainer_id">{{ t.full_name }}</option> }
        </select>
        <select style="width:auto" [(ngModel)]="fStatus" (ngModelChange)="loadBookings()">
          <option value="">All statuses</option><option>Confirmed</option><option>Completed</option><option>Cancelled</option>
        </select>
        <span class="muted">{{ bookings().length }} bookings</span>
      </div>
      <div class="table-wrap mt-s"><table>
        <tr><th>ID</th><th>Member</th><th>Trainer</th><th>Time</th><th>Status</th><th>Payment</th></tr>
        @for (b of bookings(); track b.booking_id) {
          <tr><td>{{ b.booking_id }}</td><td>{{ b.member_name }}</td><td>{{ b.trainer_name }}</td>
            <td>{{ b.session_start | date: 'd MMM, HH:mm' }}</td>
            <td><span class="badge b-{{ b.status }}">{{ b.status }}</span> <span class="badge b-Completed">{{ i18n.t(b.training_type === 'group' ? 'Group' : 'Individual') }}</span></td>
            <td><span class="badge b-{{ b.payment_status }}">{{ b.payment_status }}</span></td></tr>
        }
      </table></div>
    </div>
  }

  @if (tab() === 'members') {
    <div class="card mt"><div class="table-wrap"><table>
      <tr><th>ID</th><th>Name</th><th>Phone</th><th>Valid until</th><th>Status</th></tr>
      @for (m of members(); track m.member_id) {
        <tr><td>{{ m.member_id }}</td><td>{{ m.full_name }}</td><td>{{ m.phone }}</td><td>{{ m.membership_end_date }}</td>
          <td><select style="width:auto" [ngModel]="m.membership_status" (ngModelChange)="setStatus(m, $event)">
            <option>Active</option><option>Frozen</option><option>Expired</option></select></td></tr>
      }
    </table></div></div>
  }

  @if (tab() === 'busiest') {
    <div class="card mt"><h3>Busiest trainers this month</h3>
      @for (b of summary()?.busiest_trainers ?? []; track b.trainer_id) {
        <div class="row mt-s"><span style="width:160px">{{ b.trainer_name }}</span>
          <div class="bar"><div class="fill" [style.width.%]="b.total_bookings / max() * 100"></div></div><b>{{ b.total_bookings }}</b></div>
      } @empty { <p>No confirmed bookings this month.</p> }
    </div>
  }

  @if (tab() === 'trainers') {
    <div class="grid grid-3 mt">
      <form class="card" style="grid-column: span 1;" (ngSubmit)="createTrainer()">
        <h3>Add a trainer</h3>
        <label>Full name</label>
        <input [(ngModel)]="newTrainer.full_name" name="t_full_name" required />
        <label>Specialization</label>
        <input [(ngModel)]="newTrainer.specialization" name="t_spec" required placeholder="Strength, Yoga, Boxing..." />
        <label>Email (login)</label>
        <input [(ngModel)]="newTrainer.email" name="t_email" type="email" required />
        <label>Temporary password</label>
        <input [(ngModel)]="newTrainer.password" name="t_password" type="password" required />
        <label>Phone</label>
        <input [(ngModel)]="newTrainer.phone" name="t_phone" />
        <label>Working hours (HH:MM-HH:MM)</label>
        <input [(ngModel)]="newTrainer.working_hours" name="t_hours" placeholder="09:00-18:00" required />
        <label>Experience (years)</label>
        <input [(ngModel)]="newTrainer.experience_years" name="t_exp" type="number" min="0" />
        <label>Bio</label>
        <textarea [(ngModel)]="newTrainer.bio" name="t_bio" rows="3"></textarea>
        @if (trainerFormError()) { <div class="alert alert-error mt-s" role="alert">{{ trainerFormError() }}</div> }
        <button class="btn btn-primary mt" type="submit" [disabled]="trainerBusy()">Create trainer</button>
      </form>

      <div class="card" style="grid-column: span 2;">
        <h3>Trainers ({{ trainers().length }})</h3>
        <div class="table-wrap mt-s"><table>
          <tr><th>ID</th><th>Name</th><th>Specialization</th><th>Hours</th><th>Phone</th><th>Rating</th></tr>
          @for (t of trainers(); track t.trainer_id) {
            <tr><td>{{ t.trainer_id }}</td><td>{{ t.full_name }}</td><td>{{ t.specialization }}</td>
              <td>{{ t.working_hours }}</td><td>{{ t.phone }}</td><td>{{ t.avg_rating ?? '—' }} ({{ t.reviews_count }})</td></tr>
          } @empty { <tr><td colspan="6" class="muted">No trainers yet.</td></tr> }
        </table></div>
      </div>
    </div>
  }

  @if (tab() === 'time-off') {
    <div class="card mt">
      <h3>Trainer time-off requests</h3>
      <div class="table-wrap mt-s"><table>
        <tr><th>Trainer</th><th>Type</th><th>From</th><th>To</th><th>Note</th><th>Status</th><th></th></tr>
        @for (r of timeOff(); track r.id) {
          <tr>
            <td>{{ r.trainer_name }}</td>
            <td><span class="badge">{{ r.kind === 'sick' ? 'Sick leave' : 'Vacation' }}</span></td>
            <td>{{ r.date_from }}</td><td>{{ r.date_to }}</td>
            <td>{{ r.note || '—' }}</td>
            <td><span class="badge b-{{ r.status }}">{{ r.status }}</span></td>
            <td class="row">
              @if (r.status !== 'approved') { <button class="btn btn-sm" (click)="decideTimeOff(r, 'approved')">Approve</button> }
              @if (r.status !== 'declined') { <button class="btn btn-sm btn-danger" (click)="decideTimeOff(r, 'declined')">Decline</button> }
            </td>
          </tr>
        } @empty { <tr><td colspan="7" class="muted">No requests yet.</td></tr> }
      </table></div>
    </div>
  }`,
  styles: `.bar{flex:1;height:14px;background:var(--surface-2);border-radius:99px;overflow:hidden;min-width:120px}
  .fill{height:100%;background:linear-gradient(90deg,var(--indigo),var(--primary));border-radius:99px}`
})
export class AdminComponent implements OnInit {
  private api = inject(ApiService);
  i18n = inject(I18nService);
  private toast = inject(ToastService);
  tabs: Tab[] = ['bookings', 'members', 'busiest', 'trainers', 'time-off'];
  labels: Record<Tab, string> = {
    bookings: 'Bookings', members: 'Members', busiest: 'Busiest trainers',
    trainers: 'Trainers', 'time-off': 'Time off',
  };
  tab = signal<Tab>('bookings');
  summary = signal<Summary | null>(null);
  bookings = signal<Booking[]>([]);
  members = signal<Member[]>([]);
  trainers = signal<Trainer[]>([]);
  timeOff = signal<AdminTimeOffRequest[]>([]);
  fTrainer = ''; fStatus = '';
  max = computed(() => Math.max(1, ...(this.summary()?.busiest_trainers.map(b => b.total_bookings) ?? [1])));

  trainerBusy = signal(false);
  trainerFormError = signal('');
  newTrainer: CreateTrainerBody = {
    email: '', password: '', full_name: '', specialization: '', phone: '',
    working_hours: '09:00-18:00', bio: '', experience_years: 0,
  };

  ngOnInit() {
    this.api.adminSummary().subscribe(s => this.summary.set(s));
    this.loadTrainers();
    this.api.adminMembers().subscribe(m => this.members.set(m));
    this.api.adminTimeOff().subscribe(t => this.timeOff.set(t));
    this.loadBookings();
  }

  loadTrainers() {
    this.api.trainers().subscribe(t => this.trainers.set(t));
  }

  createTrainer() {
    this.trainerFormError.set('');
    this.trainerBusy.set(true);
    this.api.createTrainer({ ...this.newTrainer, experience_years: Number(this.newTrainer.experience_years) || 0 }).subscribe({
      next: () => {
        this.trainerBusy.set(false);
        this.toast.show(`Trainer ${this.newTrainer.full_name} created`, 'success');
        this.newTrainer = { email: '', password: '', full_name: '', specialization: '', phone: '', working_hours: '09:00-18:00', bio: '', experience_years: 0 };
        this.loadTrainers();
      },
      error: (e: HttpErrorResponse) => {
        this.trainerBusy.set(false);
        this.trainerFormError.set((e.error as ApiError)?.message ?? 'Could not create trainer');
      }
    });
  }

  decideTimeOff(r: AdminTimeOffRequest, status: 'approved' | 'declined') {
    this.api.decideTimeOff(r.id, status).subscribe({
      next: updated => this.timeOff.update(list => list.map(x => x.id === updated.id ? updated : x)),
      error: () => this.toast.show('Could not update request', 'error')
    });
  }

  loadBookings() {
    this.api.adminBookings({ trainer: this.fTrainer, status: this.fStatus }).subscribe(b => this.bookings.set(b));
  }

  setStatus(m: Member, status: MembershipStatus) {
    this.api.setMemberStatus(m.member_id, status).subscribe({
      next: updated => {
        this.members.update(list => list.map(x => (x.member_id === updated.member_id ? updated : x)));
        this.toast.show(`${updated.full_name} is now ${updated.membership_status}`, 'success');
        this.api.adminSummary().subscribe(s => this.summary.set(s));
      },
      error: (e: HttpErrorResponse) => this.toast.show((e.error as ApiError)?.message ?? 'Could not update', 'error')
    });
  }
}
