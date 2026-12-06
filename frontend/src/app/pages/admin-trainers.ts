import { I18nService } from '../core/i18n.service';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { LeaveRequest, NewTrainer } from '../core/models';

@Component({selector:'app-admin-trainers',imports:[FormsModule],template:`
  <header class="card"><h1>{{i18n.t('Trainer management')}}</h1><p class="muted">Create trainer accounts and review vacation / sick-leave requests.</p></header>
  <div class="grid grid-2 mt">
    <section class="card">
      <h2>{{i18n.t('Add trainer account')}}</h2>
      <p class="muted">Only admins can create trainer accounts. Use a strong unique password.</p>
      <div class="fs-fields">
        <label>Full name<input [(ngModel)]="draft.full_name" maxlength="100"/></label>
        <label>Specialization<input [(ngModel)]="draft.specialization" maxlength="50"/></label>
        <label>Email<input type="email" [(ngModel)]="draft.email"/></label>
        <label>Password<input type="password" [(ngModel)]="draft.password" autocomplete="new-password"/></label>
        <label>Phone<input [(ngModel)]="draft.phone"/></label>
        <label>Working hours<input [(ngModel)]="draft.working_hours" placeholder="09:00-18:00"/></label>
        <label>Years of experience<input type="number" [(ngModel)]="draft.experience_years" min="0" max="100"/></label>
        <label>Photo URL<input [(ngModel)]="draft.photo"/></label>
        <label class="wide">Bio<textarea [(ngModel)]="draft.bio" rows="3"></textarea></label>
      </div>
      @if(createError()){<p class="alert alert-error" role="alert">{{createError()}}</p>}
      @if(createMessage()){<p class="alert" role="status">{{createMessage()}}</p>}
      <button class="btn btn-primary mt" [disabled]="creating()" (click)="createTrainer()">{{creating()?'Creating…':'Create trainer'}}</button>
    </section>
    <section class="card">
      <h2>{{i18n.t('Leave requests')}}</h2>
      <div class="row"><button class="chip" [class.on]="leaveStatus()===''" (click)="setStatus('')">All</button>
        <button class="chip" [class.on]="leaveStatus()==='pending'" (click)="setStatus('pending')">Pending</button>
        <button class="chip" [class.on]="leaveStatus()==='approved'" (click)="setStatus('approved')">Approved</button>
        <button class="chip" [class.on]="leaveStatus()==='declined'" (click)="setStatus('declined')">Declined</button></div>
      @if(leaveError()){<p class="alert alert-error" role="alert">{{leaveError()}}</p>}
      <div class="fs-requests">
        @for(entry of leaves();track entry.id){<article class="fs-request">
          <div><strong>{{entry.trainer_name}}</strong> · {{entry.kind}}
            <p class="muted">{{entry.date_from}} – {{entry.date_to}}</p>
            @if(entry.note){<p>{{entry.note}}</p>}
          </div>
          <div><span class="badge">{{entry.status}}</span></div>
          @if(entry.status!=='approved'){<button class="btn btn-primary btn-sm" [disabled]="reviewing()===entry.id" (click)="decide(entry,'approved')">Approve</button>}
          @if(entry.status!=='declined'){<button class="btn btn-sm" [disabled]="reviewing()===entry.id" (click)="decide(entry,'declined')">Decline</button>}
        </article>}
        @empty{<p class="muted mt">No leave requests.</p>}
      </div>
    </section>
  </div>
`,styles:`.fs-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}
.fs-fields label{display:grid;gap:5px}.fs-fields input,.fs-fields textarea{width:100%;min-width:0;box-sizing:border-box}
.fs-fields .wide{grid-column:1/-1}.fs-request{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:16px 0;border-bottom:1px solid var(--border)}
.fs-request>*:first-child{flex:1;min-width:175px}.fs-requests{margin-top:15px}.fs-request p{margin:4px 0;font-size:.85rem}
@media(max-width:600px){.fs-fields{grid-template-columns:1fr}.fs-fields .wide{grid-column:auto}}`})
export class AdminTrainersComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private api=inject(ApiService);
  draft:NewTrainer={email:'',password:'',full_name:'',specialization:'',phone:'',working_hours:'09:00-18:00',bio:'',photo:'',experience_years:0};
  creating=signal(false);createError=signal('');createMessage=signal('');
  leaveStatus=signal('');leaves=signal<LeaveRequest[]>([]);leaveError=signal('');reviewing=signal<number|null>(null);
  ngOnInit(){this.loadLeaves();}
  createTrainer(){this.createError.set('');this.createMessage.set('');this.creating.set(true);
    this.api.adminCreateTrainer(this.draft).subscribe({
      next:t=>{this.creating.set(false);this.createMessage.set(`Trainer ${t.full_name} created.`);this.draft={email:'',password:'',full_name:'',specialization:'',phone:'',working_hours:'09:00-18:00',bio:'',photo:'',experience_years:0};},
      error:e=>{this.creating.set(false);this.createError.set(e.error?.message||'Trainer creation failed.');}
    });
  }
  setStatus(value:string){this.leaveStatus.set(value);this.loadLeaves();}
  loadLeaves(){this.api.adminLeaves(this.leaveStatus()).subscribe({next:items=>this.leaves.set(items),error:()=>this.leaveError.set('Could not load requests.')});}
  decide(item:LeaveRequest,decision:'approved'|'declined'){this.reviewing.set(item.id);this.leaveError.set('');
    this.api.decideTrainerLeave(item.id,decision).subscribe({
      next:()=>{this.reviewing.set(null);this.loadLeaves();},
      error:e=>{this.reviewing.set(null);this.leaveError.set(e.error?.message||'Cannot change leave status.');}
    });
  }
}
