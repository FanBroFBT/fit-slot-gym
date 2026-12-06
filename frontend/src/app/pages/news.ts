import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { GymNews } from '../core/final-exam.models';
import { I18nService } from '../core/i18n.service';

@Component({
  selector:'app-news',
  imports:[FormsModule],
  template:`
  <section class="card fs-news-hero fs-enter">
    <span class="fs-news-kicker">FITSLOT · STORIES</span>
    <h1>{{i18n.t('Club News & Special Offers')}}<span class="accent">.</span></h1>
    <p>{{i18n.t('News from our gym, saved in the database and managed by administrators.')}}</p>
    <div class="fs-news-tools">
      <input type="search" [ngModel]="query()" (ngModelChange)="query.set($event)"
        [placeholder]="i18n.t('Search news by title or content')" aria-label="Search news" />
      <button class="btn" type="button" (click)="load()">{{i18n.t('Refresh')}}</button>
    </div>
  </section>
  @if(loading()){<p class="card mt">{{i18n.t('Loading…')}}</p>}
  @else if(error()){<p class="alert alert-error mt">{{error()}}</p>}
  @else {
    <p class="fs-news-count muted">{{filtered().length}} {{i18n.t('articles')}}</p>
    <div class="fs-news-grid">
      @for(article of filtered();track article.id){
        <article class="card fs-news-card">
          @if(article.image_url){<img [src]="article.image_url" [alt]="article.title" loading="lazy" />}
          @else {<div class="fs-news-symbol">📰</div>}
          <div class="fs-news-content"><time>{{article.created_at.slice(0,10)}}</time>
            <h3>{{article.title}}</h3><p>{{article.content}}</p></div>
        </article>
      } @empty{<div class="card fs-news-empty">{{i18n.t('No news found')}}</div>}
    </div>
  }
  `,
  styles:`
   .fs-news-hero{padding:32px;background:radial-gradient(circle at top right,var(--glow),transparent 60%),var(--surface)}
   .fs-news-kicker{color:var(--primary);font-size:.74rem;letter-spacing:.17em;font-weight:800}
   .fs-news-hero h1{font-size:clamp(1.7rem,3.5vw,3rem);margin:10px 0}.fs-news-hero p,.fs-news-count{color:var(--muted)}
   .fs-news-tools{display:flex;gap:10px;margin-top:18px}.fs-news-tools input{flex:1;min-width:0}
   .fs-news-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-bottom:48px}
   .fs-news-count{margin:18px 0}.fs-news-card{padding:0;overflow:hidden}.fs-news-card img,.fs-news-symbol{width:100%;height:170px;object-fit:cover;background:var(--surface-2)}
   .fs-news-symbol{display:grid;place-items:center;font-size:3rem}.fs-news-content{padding:19px}.fs-news-content time{font-size:.72rem;color:var(--primary);font-weight:700}
   .fs-news-content h3{font-size:1.12rem;margin:12px 0}.fs-news-content p{line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}.fs-news-empty{grid-column:1/-1;text-align:center}
   @media(max-width:960px){.fs-news-grid{grid-template-columns:repeat(2,1fr)}}@media(max-width:600px){.fs-news-grid{grid-template-columns:1fr}.fs-news-tools{flex-wrap:wrap}.fs-news-tools button{width:100%}}
  `
})
export class NewsComponent implements OnInit {
  readonly i18n=inject(I18nService);
  private api=inject(ApiService);
  readonly query=signal(''); readonly rows=signal<GymNews[]>([]);
  readonly loading=signal(true); readonly error=signal('');
  readonly filtered=computed(()=>{
    const q=this.query().toLocaleLowerCase().trim();
    return q ? this.rows().filter(x=>(x.title+' '+x.content).toLocaleLowerCase().includes(q)) : this.rows();
  });
  ngOnInit(){this.load();}
  load(){this.loading.set(true);this.error.set('');this.api.news().subscribe({
    next:data=>{this.rows.set(data);this.loading.set(false);},
    error:e=>{this.error.set(e.error?.message||this.i18n.t('News could not be loaded.'));this.loading.set(false);}
  });}
  shortDate(value:string){return value.slice(0,10);}
}
