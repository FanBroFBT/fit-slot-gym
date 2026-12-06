import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { CatalogSearchResults } from '../core/final-exam.models';
import { I18nService } from '../core/i18n.service';

@Component({
  selector: 'app-global-search',
  imports: [FormsModule, RouterLink],
  template: `
  <section class="fs-search-hero card fs-enter">
    <span class="fs-search-eyebrow">FITSLOT · DISCOVER</span>
    <h1>{{i18n.t('Search everything')}}<span class="accent">.</span></h1>
    <p>{{i18n.t('Find trainers, exercises and gym news in one place.')}}</p>
    <div class="fs-search-input">
      <span aria-hidden="true">⌕</span>
      <input type="search" [ngModel]="term()" (ngModelChange)="term.set($event)"
        (keydown.enter)="search()" [placeholder]="i18n.t('Search trainers, exercises or news')"
        aria-label="Search trainers, exercises or news" maxlength="80" />
      <button class="btn btn-primary" type="button" [disabled]="busy()" (click)="search()">
        {{i18n.t('Search')}}
      </button>
    </div>
    <div class="fs-search-chips">
      <span>{{i18n.t('Try')}}:</span>
      @for (word of suggestions; track word) {
        <button class="chip" type="button" (click)="tryWord(word)">{{word}}</button>
      }
    </div>
  </section>
  @if (busy()) {<p class="card mt" role="status">{{i18n.t('Searching…')}}</p>}
  @else if (error()) {<p class="alert alert-error mt" role="alert">{{error()}}</p>}
  @else if (result(); as data) {
    <section class="fs-search-summary row between mt">
      <div><h2>{{i18n.t('Search results')}}</h2><p>{{data.total}} {{i18n.t('matches for')}} “{{data.query}}”</p></div>
      <a class="btn" routerLink="/trainers">{{i18n.t('Browse trainers')}}</a>
    </section>
    <div class="fs-results-grid">
      <section class="card fs-search-section">
        <h3><span>01</span> {{i18n.t('Trainers')}} <small>{{data.trainers.length}}</small></h3>
        @for (trainer of data.trainers; track trainer.trainer_id) {
          <a class="fs-result-item" routerLink="/trainers">
            <span class="fs-result-symbol">🏋</span>
            <span><b>{{trainer.full_name}}</b><small>{{trainer.specialization}} · {{trainer.experience_years}} {{i18n.t('years')}}</small></span>
            <span aria-hidden="true">↗</span>
          </a>
        } @empty {<p class="muted">{{i18n.t('No trainers found')}}</p>}
      </section>
      <section class="card fs-search-section">
        <h3><span>02</span> {{i18n.t('Exercises')}} <small>{{data.exercises.length}}</small></h3>
        @for (ex of data.exercises; track ex.slug) {
          <a class="fs-result-item" routerLink="/exercises">
            <span class="fs-result-symbol">⚡</span>
            <span><b>{{ex.name}}</b><small>{{ex.muscle_group}} · {{ex.difficulty}}</small></span>
            <span aria-hidden="true">↗</span>
          </a>
        } @empty {<p class="muted">{{i18n.t('No exercises found')}}</p>}
      </section>
      <section class="card fs-search-section">
        <h3><span>03</span> {{i18n.t('News')}} <small>{{data.news.length}}</small></h3>
        @for (item of data.news; track item.id) {
          <a class="fs-result-item" routerLink="/news">
            <span class="fs-result-symbol">📰</span>
            <span><b>{{item.title}}</b><small>{{item.content.slice(0,85)}}…</small></span>
            <span aria-hidden="true">↗</span>
          </a>
        } @empty {<p class="muted">{{i18n.t('No news found')}}</p>}
      </section>
    </div>
  } @else {
    <div class="card mt fs-search-empty">⌕ <h2>{{i18n.t('Explore the FitSlot catalog')}}</h2>
    <p>{{i18n.t('Type a word to search three different data types.')}}</p></div>
  }
  `,
  styles: `
    .fs-search-hero{padding:34px;background:radial-gradient(circle at top right,var(--glow),transparent 54%),var(--surface)}
    .fs-search-eyebrow{font-size:.72rem;letter-spacing:.18em;font-weight:800;color:var(--primary)}
    .fs-search-hero h1{font-size:clamp(2rem,4vw,3.5rem);margin:10px 0}.fs-search-hero p{color:var(--muted)}
    .fs-search-input{display:flex;align-items:center;gap:11px;background:var(--surface-2);border:1px solid var(--border);border-radius:16px;padding:8px 10px;margin-top:24px}
    .fs-search-input span{font-size:30px;color:var(--primary);padding:0 6px}.fs-search-input input{flex:1;min-width:0;border:0;background:transparent;box-shadow:none;font-size:1.04rem}
    .fs-search-input .btn{min-width:112px}.fs-search-chips{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:15px}.fs-search-chips span{font-size:.78rem;color:var(--muted)}
    .fs-search-summary h2{margin:0}.fs-search-summary p{color:var(--muted);margin:4px 0 0}
    .fs-results-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin:18px 0 45px}
    .fs-search-section{min-width:0;padding:22px}.fs-search-section h3{display:flex;align-items:center;gap:10px;margin:0 0 20px}.fs-search-section h3>span{font-size:.72rem;color:var(--primary)}.fs-search-section h3 small{margin-left:auto;border-radius:20px;background:var(--surface-2);padding:5px 11px}
    .fs-result-item{display:flex;gap:10px;align-items:center;border-top:1px solid var(--border);padding:13px 0;text-decoration:none;color:var(--text);min-width:0}
    .fs-result-item:hover b{color:var(--primary)}.fs-result-item>span:nth-child(2){min-width:0;flex:1;display:grid;gap:4px}.fs-result-item b{font-size:.94rem;overflow-wrap:anywhere}
    .fs-result-item small{color:var(--muted);line-height:1.5;overflow-wrap:anywhere}.fs-result-symbol{font-size:1.4rem;background:var(--surface-2);border-radius:10px;padding:8px}.fs-search-empty{text-align:center;padding:52px 10px;font-size:2rem}.fs-search-empty h2{font-size:1.3rem}.fs-search-empty p{font-size:.95rem;color:var(--muted)}
    @media(max-width:980px){.fs-results-grid{grid-template-columns:1fr}}@media(max-width:520px){.fs-search-input{flex-wrap:wrap}.fs-search-input input{min-width:0}.fs-search-input button{width:100%}.fs-search-hero{padding:20px}}
  `
})
export class GlobalSearchComponent {
  readonly i18n = inject(I18nService);
  private api = inject(ApiService);
  readonly term = signal('');
  readonly result = signal<CatalogSearchResults|null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly suggestions = ['yoga', 'squat', 'boxing', 'fitness'];
  tryWord(word: string) { this.term.set(word); this.search(); }
  search() {
    const q = this.term().trim();
    if (!q || this.busy()) return;
    this.busy.set(true); this.error.set('');
    this.api.catalogSearch(q).subscribe({
      next: data => {this.result.set(data);this.busy.set(false);},
      error: e => {this.busy.set(false);this.error.set(e.error?.message || this.i18n.t('Search failed. Please retry.'));}
    });
  }
}
