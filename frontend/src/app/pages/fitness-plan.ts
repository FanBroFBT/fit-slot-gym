import { I18nService } from '../core/i18n.service';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { FitnessGoal, FitnessPlan, WeeklyReport } from '../core/week14.models';

@Component({
  selector:'app-fitness-plan',imports:[FormsModule],template:`
    <section class="w14-hero fs-enter"><div><span class="w14-kicker">AI FITNESS · WEEK 14</span><h1>{{i18n.t('My Fitness Plan')}}<span class="accent">.</span></h1>
      <p>Choose your goal and get a practical weekly workout routine. Review your real attendance every week.</p></div>
      <img src="/mascot/fitslot-coach.webp" width="135" height="135" alt="FitSlot tiger coach" loading="lazy" /></section>
    <div class="grid grid-2 mt">
      <section class="card"><h2>{{i18n.t('Create your plan')}}</h2><p>Select a goal that fits you.</p>
        <div class="w14-goals">@for(g of goals;track g.value){<button type="button" class="chip" [class.on]="goal===g.value" (click)="goal=g.value">{{g.icon}} {{i18n.t(g.label)}}</button>}</div>
        <label>Training days each week<select [(ngModel)]="days"><option [ngValue]="2">2 days</option><option [ngValue]="3">3 days</option><option [ngValue]="4">4 days</option><option [ngValue]="5">5 days</option></select></label>
        <button class="btn btn-primary mt" [disabled]="busy()" (click)="create()">{{busy()?'Generating…':'Generate My Plan ✦'}}</button>
        @if(error()){<p class="w14-error">{{error()}}</p>}
      </section>
      <section class="card"><div class="row between"><h2>{{i18n.t('Weekly Performance')}}</h2><span class="w14-kicker">LAST 7 DAYS</span></div>
        <p>Only verified check-ins count as attendance.</p>
        <div class="w14-report-row"><div><b>{{report()?.sessions_scheduled_in_past??'—'}}</b><small>Past bookings</small></div><div><b>{{report()?.checked_in??'—'}}</b><small>Verified check-ins</small></div><div><b>{{report()?.completed_status??'—'}}</b><small>Marked complete</small></div></div>
        <button class="btn" [disabled]="reportBusy()" (click)="loadReport(true)">{{reportBusy()?'Loading…':'✦ Generate AI Weekly Report'}}</button>
        @if(report();as r){<p class="w14-report-copy">{{r.summary}}</p><small class="muted">Source: {{r.provider}}. Counts from your own booking records.</small>}
        @if(reportError()){<p class="w14-error">{{reportError()}}</p>}
      </section>
    </div>
    @if(plan();as result){
      <section class="w14-plan-head"><h2>✦ {{result.goal_label}} · {{result.days_per_week}} days</h2><small class="muted">General guidance, not a medical prescription.</small></section>
      <div class="grid grid-2">@for(d of result.plan;track d.day){<section class="card w14-day"><div class="row between"><span class="w14-kicker">DAY {{d.day}}</span><b>{{d.focus}}</b></div>
        @for(e of d.exercises;track e.slug){<div class="w14-move"><b>{{e.name}}</b><small>{{e.sets}} set(s) · {{e.reps}}</small></div>}
        <p>{{d.note}}</p></section>}</div>
    }
  `,styles:`
    .w14-hero{display:flex;gap:20px;justify-content:space-between;align-items:center;padding:30px;border:1px solid var(--border);border-radius:24px;background:radial-gradient(circle at right,var(--glow),transparent 55%),var(--surface)}
    .w14-hero img{object-fit:contain;max-width:30%}.w14-hero p{max-width:520px}.w14-hero h1{margin:10px 0}
    .w14-kicker{font-size:.72rem;color:var(--primary);letter-spacing:.12em;font-weight:800}.w14-goals{display:flex;flex-wrap:wrap;gap:9px;margin:20px 0}
    .w14-report-row{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:20px 0}.w14-report-row div{padding:12px;background:var(--surface-2);border-radius:13px;display:grid;gap:4px}
    .w14-report-row b{font-size:1.7rem;color:var(--primary)}.w14-report-row small{font-size:.75rem;color:var(--muted)}
    .w14-report-copy{margin:16px 0;padding:15px;border-left:3px solid var(--primary);background:var(--surface-2);border-radius:10px;line-height:1.7}
    .w14-error{color:#f58f8f;margin-top:12px}.w14-plan-head{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:30px 0 16px}
    .w14-day{display:grid;gap:12px}.w14-move{border-top:1px solid var(--border);padding-top:10px;display:grid;gap:3px}.w14-move small,.w14-day p{color:var(--muted)}
    @media(max-width:600px){.w14-hero img{width:100px}.w14-report-row{grid-template-columns:1fr 1fr}}
  `
})
export class FitnessPlanComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private api=inject(ApiService);
  goal:FitnessGoal='fitness';days=3;
  goals:{value:FitnessGoal;label:string;icon:string}[]=[{value:'muscle',label:'Build muscle',icon:'💪'},{value:'weight',label:'Lose weight',icon:'⚡'},{value:'fitness',label:'Stay fit',icon:'♥'}];
  plan=signal<FitnessPlan|null>(null);report=signal<WeeklyReport|null>(null);
  busy=signal(false);reportBusy=signal(false);error=signal('');reportError=signal('');
  ngOnInit(){this.api.fitnessPlan().subscribe({next:r=>{if(r.plan){this.plan.set(r);this.goal=r.goal;this.days=r.days_per_week;}},error:()=>{}});this.loadReport(false);}
  create(){this.busy.set(true);this.error.set('');this.api.createFitnessPlan(this.goal,this.days).subscribe({next:p=>{this.plan.set(p);this.busy.set(false);},error:e=>{this.busy.set(false);this.error.set(e.error?.message||'Could not create workout plan.');}});}
  loadReport(ai:boolean){this.reportBusy.set(true);this.reportError.set('');this.api.weeklyReport(ai).subscribe({next:r=>{this.report.set(r);this.reportBusy.set(false);},error:e=>{this.reportBusy.set(false);this.reportError.set(e.error?.message||'Could not generate report.');}});}
}
