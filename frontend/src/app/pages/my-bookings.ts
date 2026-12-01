import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ApiError, Booking } from '../core/models';
import { ToastService } from '../core/toast.service';
import { AuthService } from '../core/auth.service';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../core/i18n.service';
import { MyStats } from '../core/models';

type Tab = 'upcoming' | 'past' | 'cancelled';

@Component({
  selector: 'app-my-bookings',
  imports: [DatePipe, RouterLink, FormsModule],
  template: `
  <div class="row between">
    <h2>{{i18n.t('My bookings')}}</h2>
    <a class="btn btn-primary" routerLink="/book">+ New booking</a>
  </div>

  @if(stats(); as info){
    <div class="card mt-s">🎁 {{i18n.t('Loyalty progress')}}: <b>{{info.loyalty_progress}}/5</b> · {{i18n.t('10% cashback on your 5th paid session')}}</div>
  }
  <div class="row mt-s" style="margin-top: 24px;">
    @for (t of tabs; track t) {
      <button class="chip" [class.on]="tab() === t" (click)="tab.set(t)">{{ t }} ({{ count(t) }})</button>
    }
  </div>

  <div class="grid mt">
    @for (b of shown(); track b.booking_id) {
      <div class="card" style="display: flex; flex-direction: column; gap: 12px;">
        <div class="row between" style="align-items: flex-start;">
          <div>
            <h3>{{ b.trainer_name }} <span class="badge b-{{ b.status }}">{{ b.status }}</span></h3>
            <p>{{ b.session_start | date: 'EEEE d MMMM, HH:mm' }} · {{ b.specialization }}</p>
            <p><span class="badge b-Completed">{{ i18n.t(b.training_type === 'group' ? 'Group' : 'Individual') }}</span></p>
            <p style="font-size:.85rem; color: var(--muted);">Booking ID: {{ b.booking_id }} · {{ b.amount_kzt }} KZT <span class="badge b-{{ b.payment_status }}">{{ b.payment_status }}</span></p>
          </div>
          @if (b.status === 'Confirmed') {
            <button class="btn" [disabled]="!b.can_cancel" (click)="editing.set(editing() === b.booking_id ? null : b.booking_id)">{{i18n.t('Reschedule')}}</button>
            <button class="btn btn-danger" [disabled]="!b.can_cancel" (click)="cancel(b)"
              [title]="b.can_cancel ? '' : 'Cancel at least 2 hours before the session'">Cancel</button>
          }
        </div>

        @if(editing() === b.booking_id) {
          <div class="row">
            <input type="date" [(ngModel)]="newDate" [min]="today" style="width:170px" />
            <input type="time" [(ngModel)]="newTime" step="3600" style="width:150px" />
            <button class="btn btn-primary" [disabled]="!newDate || !newTime" (click)="reschedule(b)">{{i18n.t('Reschedule')}}</button>
          </div>
        }
        @if (b.status === 'Confirmed') {
          <section class="w14-qr card" style="background:var(--surface-2);padding:14px">
            <div class="row between"><strong>▣ Gym check-in pass</strong>
              <button type="button" class="btn btn-sm" (click)="showSignedPass(b.booking_id)">{{passFor()===b.booking_id?'Refresh QR':'Show secure QR'}}</button></div>
            @if(passFor()===b.booking_id && qrImage()){<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:10px">
              <img [src]="qrImage()" alt="Signed booking QR code" width="148" height="148" style="background:white;padding:6px;border-radius:10px" />
              <div><p>Show this QR at the gym. Only your trainer can verify it.</p>
                <button class="btn btn-sm" type="button" (click)="copyQrToken()">Copy token for demo</button></div></div>}
            @if(passFor()===b.booking_id && qrError()){<p style="color:#fb9292">{{qrError()}}</p>}
          </section>
        }
      </div>
    } @empty { <div class="card muted">{{ loaded() ? 'Nothing here yet.' : 'Loading…' }}</div> }
  </div>`
})
export class MyBookingsComponent implements OnInit {
  private api = inject(ApiService);
  i18n = inject(I18nService);
  stats = signal<MyStats | null>(null);
  passFor=signal<string|null>(null);qrImage=signal<string|null>(null);qrToken=signal<string|null>(null);qrError=signal('');
  editing = signal<string | null>(null);
  today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })();
  newDate = this.today;
  newTime = '18:00';
  private toast = inject(ToastService);
  protected auth = inject(AuthService);

  tabs: Tab[] = ['upcoming', 'past', 'cancelled'];
  tab = signal<Tab>('upcoming');
  all = signal<Booking[]>([]);
  loaded = signal(false);
  shown = computed(() => this.filter(this.tab()));

  showSignedPass(id:string){this.passFor.set(id);this.qrError.set('');this.qrImage.set(null);this.qrToken.set(null);
    this.api.bookingPass(id).subscribe({next:r=>{this.qrImage.set(r.image);this.qrToken.set(r.token??null);if(r.checked_in)this.qrError.set('Already checked in.');},
      error:e=>this.qrError.set(e.error?.message||'Pass unavailable.')});}
  copyQrToken(){const token=this.qrToken();if(token)void navigator.clipboard.writeText(token).then(()=>this.toast.show('QR token copied','success')).catch(()=>this.toast.show('Copy failed','error'));}
  ngOnInit() { this.load(); }

  load() {
    this.api.myBookings().subscribe(b => { this.all.set(b); this.loaded.set(true); });
    this.api.myStats().subscribe({next:stats=>this.stats.set(stats)});
  }
  reschedule(b: Booking) {
    this.api.cancelBooking(b.booking_id,{choice:'reschedule',new_session_start:`${this.newDate} ${this.newTime}`}).subscribe({
      next:()=>{this.editing.set(null);this.toast.show('Booking rescheduled','success');this.load();},
      error:(e:HttpErrorResponse)=>this.toast.show((e.error as ApiError)?.message ?? 'Cannot reschedule','error')
    });
  }

  private filter(t: Tab) {
    const now = Date.now();
    return this.all().filter(b => {
      const future = new Date(b.session_start).getTime() > now;
      if (t === 'cancelled') return b.status === 'Cancelled';
      if (t === 'upcoming') return b.status === 'Confirmed' && future;
      return b.status === 'Completed' || (b.status === 'Confirmed' && !future);
    });
  }
  count(t: Tab) { return this.filter(t).length; }

  cancel(b: Booking) {
    this.api.cancelBooking(b.booking_id).subscribe({
      next: () => { this.toast.show('Booking cancelled', 'success'); this.load(); },
      error: (e: HttpErrorResponse) => this.toast.show((e.error as ApiError)?.message ?? 'Could not cancel', 'error')
    });
  }
}