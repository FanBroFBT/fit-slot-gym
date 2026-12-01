import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AvailabilitySlot, LeaveRequest, TimeOffKind } from '../core/models';
import { TrainerWorkspaceComponent } from './trainer-workspace';
import { I18nService } from '../core/i18n.service';

@Component({
  selector: 'app-trainer-dashboard',
  imports: [FormsModule, TrainerWorkspaceComponent],
  template: `
  <section class="card fs-portal-title">
    <span class="fs-kicker">FITSLOT · TRAINER</span>
    <h1>{{i18n.t('My trainer profile')}}</h1>
    <p>Manage your recurring working hours, request vacation or sick leave, and check your bookings.</p>
  </section>
  <div class="grid grid-2 mt">
    <section class="card">
      <h2>{{i18n.t('Weekly availability')}}</h2>
      <p class="muted">Each row is an available time window. Use whole hours. Minimum 30 hours per week.</p>
      @if(availabilityError()){<p class="alert alert-error" role="alert">{{availabilityError()}}</p>}
      @if(availabilityMessage()){<p class="alert" role="status">{{availabilityMessage()}}</p>}
      <div class="fs-week-list">
        @for(slot of weeklySlots();track $index;let i=$index){
          <div class="fs-week-row">
            <select aria-label="Day of week" [ngModel]="slot.weekday" (ngModelChange)="updateSlot(i,'weekday',$event)">
              @for(day of days;track day.id){<option [ngValue]="day.id">{{i18n.t(day.name)}}</option>}
            </select>
            <input aria-label="Starting hour" type="time" step="3600" [ngModel]="slot.start_time" (ngModelChange)="updateSlot(i,'start_time',$event)"/>
            <input aria-label="Ending hour" type="time" step="3600" [ngModel]="slot.end_time" (ngModelChange)="updateSlot(i,'end_time',$event)"/>
            <button class="btn btn-danger btn-sm" (click)="removeSlot(i)" aria-label="Remove time range">✕</button>
          </div>
        } @empty {<p class="muted">No weekly time ranges. Add an available time range.</p>}
      </div>
      <div class="row mt">
        <button class="btn" (click)="addSlot()" type="button">+ Add hours</button>
        <button class="btn btn-primary" [disabled]="savingSchedule()" (click)="saveSchedule()" type="button">{{savingSchedule()?'Saving…':i18n.t('Save schedule')}}</button>
      </div>
      <p class="muted fs-small">Saved hours: {{availabilityHours()}}h / minimum {{minimumHours()}}h</p>
    </section>
    <section class="card">
      <h2>{{i18n.t('Vacation & sick leave')}}</h2>
      <p class="muted">Send a request to the administrator. Only approved requests block bookings.</p>
      @if(leaveError()){<p class="alert alert-error" role="alert">{{leaveError()}}</p>}
      @if(leaveMessage()){<p class="alert" role="status">{{leaveMessage()}}</p>}
      <div class="fs-leave-form">
        <label>Leave type<select [(ngModel)]="leaveKind"><option value="vacation">{{i18n.t('Vacation')}}</option><option value="sick">{{i18n.t('Sick leave')}}</option></select></label>
        <label>{{i18n.t('From')}}<input type="date" [(ngModel)]="leaveFrom"/></label>
        <label>{{i18n.t('To')}}<input type="date" [(ngModel)]="leaveTo"/></label>
        <label>Note<textarea rows="2" [(ngModel)]="leaveNote" maxlength="300" placeholder="Reason (optional)"></textarea></label>
      </div>
      <button class="btn btn-primary" [disabled]="savingLeave()||!leaveFrom||!leaveTo" (click)="requestLeave()">{{savingLeave()?'Sending…':i18n.t('Send request')}}</button>
      <div class="fs-leave-list mt">
        @for(entry of leaves();track entry.id){
          <div class="row between fs-leave-item">
            <div><strong>{{entry.kind==='vacation'?i18n.t('Vacation'):i18n.t('Sick leave')}}</strong>
              <p class="muted fs-small">{{entry.date_from}} – {{entry.date_to}} · {{entry.note}}</p></div>
            <span class="badge" [class.b-Completed]="entry.status==='approved'">{{entry.status}}</span>
          </div>
        } @empty {<p class="muted">No leave requests yet.</p>}
      </div>
    </section>
  </div>
  <div class="mt"><app-trainer-workspace /></div>
  `,
  styles: `
    .fs-portal-title{padding:25px}.fs-portal-title h1{margin:8px 0}.fs-week-row{display:grid;grid-template-columns:1.3fr 1fr 1fr auto;gap:8px;margin-bottom:8px}
    .fs-week-row>*{min-width:0;width:100%;box-sizing:border-box}.fs-week-row button{width:auto}.fs-week-list{margin:14px 0;max-height:440px;overflow:auto}
    .fs-leave-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:16px 0}
    .fs-leave-form label{display:grid;gap:6px}.fs-leave-form label:last-child{grid-column:1/-1}
    .fs-leave-form input,.fs-leave-form select,.fs-leave-form textarea{width:100%;box-sizing:border-box}
    .fs-leave-item{border-bottom:1px solid var(--border);padding:10px 0}.fs-small{font-size:.8rem;margin:8px 0}
    @media(max-width:700px){.fs-week-row{grid-template-columns:1fr 1fr}.fs-leave-form{grid-template-columns:1fr}}
  `
})
export class TrainerDashboardComponent implements OnInit {
  private api=inject(ApiService);
  readonly i18n=inject(I18nService);
  days=[{id:0,name:'Monday'},{id:1,name:'Tuesday'},{id:2,name:'Wednesday'},
        {id:3,name:'Thursday'},{id:4,name:'Friday'},{id:5,name:'Saturday'},{id:6,name:'Sunday'}];
  weeklySlots=signal<AvailabilitySlot[]>([]);
  availabilityHours=signal(0);
  minimumHours=signal(30);
  availabilityError=signal('');availabilityMessage=signal('');savingSchedule=signal(false);
  leaves=signal<LeaveRequest[]>([]);leaveError=signal('');leaveMessage=signal('');savingLeave=signal(false);
  leaveKind:TimeOffKind='vacation';leaveFrom='';leaveTo='';leaveNote='';
  ngOnInit(){this.loadAvailability();this.loadLeaves();}
  loadAvailability(){this.api.trainerAvailability().subscribe({
    next: response=>{
      this.weeklySlots.set(response.slots.length?response.slots.map(({weekday,start_time,end_time})=>({weekday,start_time,end_time})):
       Array.from({length:5},(_,weekday)=>({weekday,start_time:'09:00',end_time:'15:00'})));
      this.availabilityHours.set(response.total_hours);this.minimumHours.set(response.min_required_hours);
    },error:()=>this.availabilityError.set('Cannot load the trainer schedule.')});}
  updateSlot(index:number,key:'weekday'|'start_time'|'end_time',value:string|number){
    this.weeklySlots.update(rows=>rows.map((row,i)=>i!==index?row:{...row,[key]:value}));
  }
  addSlot(){this.weeklySlots.update(rows=>[...rows,{weekday:0,start_time:'09:00',end_time:'15:00'}]);}
  removeSlot(index:number){this.weeklySlots.update(rows=>rows.filter((_,i)=>i!==index));}
  saveSchedule(){this.availabilityError.set('');this.availabilityMessage.set('');this.savingSchedule.set(true);
    this.api.saveTrainerAvailability(this.weeklySlots()).subscribe({
      next: data=>{this.savingSchedule.set(false);this.availabilityHours.set(data.total_hours);this.availabilityMessage.set('Weekly schedule saved.');this.weeklySlots.set(data.slots);},
      error: e=>{this.savingSchedule.set(false);this.availabilityError.set(e.error?.message||'Could not save schedule.');}
    });
  }
  loadLeaves(){this.api.trainerLeaves().subscribe({next:data=>this.leaves.set(data),error:()=>this.leaveError.set('Cannot load leave requests.')});}
  requestLeave(){this.leaveError.set('');this.leaveMessage.set('');this.savingLeave.set(true);
    this.api.requestTrainerLeave(this.leaveKind,this.leaveFrom,this.leaveTo,this.leaveNote).subscribe({
      next:()=>{this.savingLeave.set(false);this.leaveMessage.set('Request sent');this.leaveNote='';this.loadLeaves();},
      error:e=>{this.savingLeave.set(false);this.leaveError.set(e.error?.message||'Could not send leave request.');}
    });
  }
}
