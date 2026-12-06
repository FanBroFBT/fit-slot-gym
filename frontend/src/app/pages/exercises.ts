import { I18nService } from '../core/i18n.service';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { CoachPanelService } from '../core/coach-panel.service';
import { Exercise } from '../core/week14.models';

@Component({
  selector: 'app-exercises',
  template: `
    <section class="w14-head fs-enter"><span class="w14-kicker">FITSLOT · LEARN</span><h1>{{i18n.t('Exercise Library')}}<span class="accent">.</span></h1>
      <p>Learn safe, simple movements. Filter exercises by muscle group and difficulty.</p></section>
    @if (showPersonalize()) {
      <section class="card mt w14-personal" aria-label="Personalize your training">
        <h2>{{i18n.t('Personalize your training')}}</h2>
        <p>Enter your preferences for exercise suggestions. Measurements are optional; goal and experience are required.</p>
        <form (submit)="$event.preventDefault(); applyPreferences()">
          <div class="w14-fields">
            <label>Height (cm)<input type="number" min="80" max="250" step="0.1" placeholder="e.g. 165" [value]="height()" (input)="height.set($any($event.target).value)"></label>
            <label>Weight (kg)<input type="number" min="20" max="350" step="0.1" placeholder="e.g. 60" [value]="weight()" (input)="weight.set($any($event.target).value)"></label>
            <label>Fitness goal<select required [value]="goal()" (change)="goal.set($any($event.target).value)">
              <option value="">Select your goal</option><option value="muscle">Build muscle</option><option value="weight">Weight management</option><option value="fitness">General fitness</option>
            </select></label>
            <label>Fitness level<select required [value]="experience()" (change)="experience.set($any($event.target).value)">
              <option value="">Select your level</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option>
            </select></label>
          </div>
          <div class="w14-personal-actions">
            <button class="btn btn-primary" type="submit">Find exercises for me</button>
            <button class="btn" type="button" (click)="coach.open()">Ask AI Coach</button>
            <button class="btn" type="button" (click)="skipPreferences()">Skip for now</button>
          </div>
        </form>
        <small>Measurements stay on this page and are not sent to the server. Suggestions are general guidance, not medical advice.</small>
      </section>
    } @else {
      <div class="card mt w14-personal">
        <p>{{preferences() ? 'Exercises are sorted by your goal and experience. All exercises remain available.' : 'Explore the full exercise library.'}}</p>
        <button class="btn" type="button" (click)="showPersonalize.set(true)">Personalize exercises</button>
        @if (preferences()) { <button class="btn" type="button" (click)="skipPreferences()">Clear preferences</button> }
      </div>
    }
    <div class="card w14-toolbar">
      <label>Muscle group<select [value]="muscle()" (change)="muscle.set($any($event.target).value)">
        <option value="">All muscles</option>
        @for (m of muscles; track m) { <option [value]="m">{{m}}</option> }
      </select></label>
      <label>Difficulty<select [value]="level()" (change)="level.set($any($event.target).value)">
        <option value="">All levels</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option>
      </select></label>
      <span class="w14-count">{{filtered().length}} {{i18n.t('exercises')}}</span>
    </div>
    @if (loading()) { <div class="grid grid-3 mt">@for (x of [1,2,3,4,5,6]; track x) {<div class="card"><div class="skeleton" style="height:160px"></div><div class="skeleton mt" style="height:24px"></div></div>}</div> }
    @else if (error()) { <div class="card mt">Could not load exercises. <button class="btn" (click)="load()">Retry</button></div> }
    @else {
      <div class="grid grid-3 mt">
        @for (e of filtered(); track e.slug) {
          <button type="button" class="card w14-exercise" (click)="selected.set(selected()?.slug===e.slug ? null : e)">
            <div class="w14-exercise-top"><span class="w14-exercise-icon">{{icon(e.muscle_group)}}</span><span class="w14-pill">{{e.difficulty}}</span></div>
            <small>{{e.muscle_group.toUpperCase()}}</small><h3>{{e.name}}</h3>
            <p>{{e.equipment}} · {{e.duration_min}} {{i18n.t('minutes')}}</p>
            @if (preferences() && recommended(e)) { <span class="w14-pill w14-match">Suggested for you</span> }
            <p class="w14-guidance">{{guidance(e)}}</p>
            <span class="w14-link">{{selected()?.slug===e.slug?'Close guide':'View instructions'}} ↗</span>
            @if (selected()?.slug===e.slug) { <div class="w14-instructions">{{e.instructions}}<br><br><em>Use comfortable intensity. Stop if you feel pain.</em></div> }
          </button>
        } @empty {<div class="card">No exercises match your filters.</div>}
      </div>
    }
  `,
  styles: `
    .w14-head{padding:32px;border-radius:25px;background:radial-gradient(circle at right,var(--glow),transparent 55%),var(--surface);border:1px solid var(--border)}
    .w14-kicker{color:var(--primary);font-size:.75rem;font-weight:800;letter-spacing:.15em}.w14-head h1{margin:10px 0}.w14-head p{max-width:550px}
    .w14-toolbar{display:flex;align-items:end;gap:16px;margin-top:18px;flex-wrap:wrap}.w14-toolbar label{display:grid;gap:6px;min-width:160px;font-size:.8rem}.w14-count{margin-left:auto;color:var(--muted)}
    .w14-exercise{display:block;width:100%;text-align:left;color:var(--text);cursor:pointer;transition:transform .18s,border-color .18s;min-height:230px}
    .w14-exercise:hover{transform:translateY(-2px);border-color:var(--primary)}.w14-exercise-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}
    .w14-exercise-icon{font-size:2.5rem}.w14-pill{border-radius:50px;padding:5px 9px;background:var(--surface-2);font-size:.75rem}
    .w14-exercise h3{margin:8px 0}.w14-exercise small{color:var(--primary);font-weight:800}.w14-exercise p{color:var(--muted)}.w14-link{color:var(--primary);font-size:.82rem;font-weight:700}
    .w14-instructions{padding:13px;border-radius:10px;background:var(--surface-2);margin-top:16px;font-size:.87rem;line-height:1.65}.w14-instructions em{color:var(--muted)}
    .w14-personal h2{margin-top:0}.w14-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}.w14-fields label{display:grid;gap:6px;font-size:.85rem}.w14-fields input,.w14-fields select{width:100%;min-width:0;box-sizing:border-box}.w14-personal-actions{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}.w14-personal small{color:var(--muted)}.w14-match{color:var(--primary);display:inline-block}.w14-guidance{font-size:.82rem;line-height:1.5}
    @media(prefers-reduced-motion:reduce){.w14-exercise{transition:none}}
  `
})
export class ExercisesComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private api=inject(ApiService);
  readonly exercises=signal<Exercise[]>([]); readonly selected=signal<Exercise|null>(null);
  readonly loading=signal(true); readonly error=signal(false);
  readonly muscle=signal(''); readonly level=signal('');
  readonly muscles=['chest','back','legs','shoulders','core','cardio','full body'];
  readonly coach=inject(CoachPanelService);
  readonly showPersonalize=signal(true);
  readonly height=signal(''); readonly weight=signal('');
  readonly goal=signal(''); readonly experience=signal('');
  readonly preferences=signal<{height:number|null;weight:number|null;goal:string;experience:string}|null>(null);
  readonly filtered=computed(()=>{
    const items=this.exercises().filter(e=>(!this.muscle()||e.muscle_group===this.muscle())&&(!this.level()||e.difficulty===this.level()));
    return this.preferences() ? items.sort((a,b)=>this.score(b)-this.score(a)) : items;
  });
  applyPreferences(){
    if(!['muscle','weight','fitness'].includes(this.goal()) || !['beginner','intermediate'].includes(this.experience())) return;
    const h=Number(this.height()),w=Number(this.weight());
    this.preferences.set({height:this.height()&&h>=80&&h<=250?h:null,weight:this.weight()&&w>=20&&w<=350?w:null,goal:this.goal(),experience:this.experience()});
    this.showPersonalize.set(false);
  }
  skipPreferences(){this.preferences.set(null);this.height.set('');this.weight.set('');this.goal.set('');this.experience.set('');this.showPersonalize.set(false);}
  score(e:Exercise){
    const p=this.preferences();if(!p)return 0;
    let score=e.difficulty===p.experience?3:0;
    if(p.experience==='beginner'&&e.difficulty!=='beginner')return -1;
    if(p.goal==='muscle'&&e.muscle_group!=='cardio')score+=2;
    if(p.goal==='weight'&&['cardio','full body'].includes(e.muscle_group))score+=2;
    if(p.goal==='fitness'&&['core','full body','cardio'].includes(e.muscle_group))score+=2;
    return score;
  }
  recommended(e:Exercise){return this.score(e)>=3;}
  guidance(e:Exercise){
    const name=e.name.toLowerCase();
    let tip=e.muscle_group==='cardio'?'Build endurance at a comfortable pace.':'Build strength and movement control with a comfortable resistance.';
    if(/step.?up/.test(name))tip='Build leg strength and balance. Choose a stable step height.';
    else if(/bench press/.test(name))tip='Train chest, shoulders and triceps. Keep feet supported and start with a manageable load.';
    else if(/squat|lunge/.test(name))tip='Train lower-body strength. Adjust stance and depth to your comfortable range of motion.';
    const p=this.preferences();
    if(p?.height)tip+=' Adjust equipment and range of motion to your proportions.';
    if(p?.weight&&/step.?up|squat|lunge|jump|push.?up/.test(name))tip+=' Use support or an easier variation if needed.';
    if(p?.experience==='beginner')tip+=' Start slowly and prioritize technique.';
    return tip;
  }
  ngOnInit(){this.load();}
  load(){this.loading.set(true);this.error.set(false);this.api.exercises().subscribe({next:x=>{this.exercises.set(x);this.loading.set(false);},error:()=>{this.loading.set(false);this.error.set(true);}})}
  icon(group:string){return ({chest:'💪',back:'↗',legs:'🦵',shoulders:'◆',core:'◎',cardio:'♥','full body':'⚡'} as Record<string,string>)[group]||'●';}
}
