import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { WaitlistEntry } from '../core/week14.models';

@Component({selector:'app-waitlist',imports:[RouterLink],template:`
  <section class="w14-header fs-enter"><span>FITSLOT · SMART BOOKING</span><h1>My Waiting List<span class="accent">.</span></h1>
    <p>When a session is full, join the queue. If a seat becomes available, we will send you a notification. The seat is not held automatically.</p>
    <a routerLink="/book" class="btn btn-primary">Explore training slots ↗</a></section>
  <div class="row between mt"><h2>My requests</h2><button class="btn btn-sm" (click)="load()">↻ Refresh</button></div>
  @if(loading()){<div class="card mt"><div class="skeleton" style="height:90px"></div></div>}
  @else if(error()){<div class="card mt">{{error()}}</div>}
  @else{<div class="grid grid-2 mt">@for(e of entries();track e.id){<div class="card w14-wait-entry"><div class="row between"><span class="w14-name">{{e.trainer_name}}</span>
    <span class="badge">{{e.status}}</span></div><p>◷ {{e.session_start}} · {{e.training_type}}</p>
    @if(e.status==='waiting' || e.status==='notified'){<button class="btn btn-sm" type="button" (click)="cancel(e)">Leave waiting list</button>}
    @if(e.status==='notified'){
      <p class="w14-info">You were notified about an opening. The seat is not reserved; if it is full again, you may rejoin the queue.</p>
      <a class="btn btn-primary btn-sm" routerLink="/book" [queryParams]="{trainer:e.trainer_id,training_type:e.training_type,date:e.session_start.slice(0,10),time:e.session_start.slice(11,16)}">Book slot ↗</a>
      <button class="btn btn-sm" type="button" (click)="rejoin(e)">Rejoin if full</button>}
    </div>} @empty{<div class="card">No waiting list requests yet. Choose a fully booked time on the Booking page.</div>}</div>}
  `,styles:`
  .w14-header{border-radius:25px;border:1px solid var(--border);padding:30px;background:radial-gradient(circle at right,var(--glow),transparent 55%),var(--surface)}
  .w14-header span{color:var(--primary);font-size:.72rem;letter-spacing:.14em;font-weight:800}.w14-header h1{margin:9px 0}
  .w14-header p{max-width:680px;margin:10px 0 20px}.w14-wait-entry{display:grid;gap:12px}.w14-name{font-weight:800;font-size:1.15rem}.w14-info{color:var(--primary)}
  `})
export class WaitlistComponent implements OnInit {
  private api=inject(ApiService);
  entries=signal<WaitlistEntry[]>([]);loading=signal(true);error=signal('');
  ngOnInit(){this.load();}
  load(){this.loading.set(true);this.error.set('');this.api.waitlist().subscribe({next:x=>{this.entries.set(x);this.loading.set(false);},error:()=>{this.loading.set(false);this.error.set('Could not load waiting list.');}})}
  cancel(e:WaitlistEntry){this.api.cancelWaitlist(e.id).subscribe({next:()=>this.load(),error:()=>this.error.set('Could not leave the waitlist.')});}
  rejoin(e:WaitlistEntry){this.error.set('');this.api.joinWaitlist(e.trainer_id,e.session_start,e.training_type as 'individual'|'group')
    .subscribe({next:()=>this.load(),error:x=>this.error.set(x.error?.message||'If the slot is open, book it instead of joining the queue.')});}
}
