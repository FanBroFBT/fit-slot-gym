import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { GymNews, NewsPayload } from '../core/final-exam.models';
import { I18nService } from '../core/i18n.service';

@Component({
  selector:'app-admin-news', imports:[FormsModule,RouterLink],
  template:`
  <section class="card fs-admin-news-hero fs-enter">
    <span class="fs-news-kicker">FITSLOT · ADMIN</span>
    <h1>{{i18n.t('News management')}}<span class="accent">.</span></h1>
    <p>{{i18n.t('Full CRUD: Create, Read, Update and Delete news articles. Only administrators have access.')}}</p>
    <a routerLink="/admin" class="btn">{{i18n.t('Back to dashboard')}}</a>
  </section>
  <div class="fs-admin-news-grid mt">
    <section class="card">
      <h2>{{editingId()===null?i18n.t('Create news'):i18n.t('Edit news')}}</h2>
      <form (submit)="$event.preventDefault();save()" class="fs-news-form">
        <label>{{i18n.t('Title')}} <input name="title" [(ngModel)]="draft.title" maxlength="200" required /></label>
        <label>{{i18n.t('Content')}} <textarea name="content" [(ngModel)]="draft.content" rows="7" maxlength="5000" required></textarea></label>
        <label>{{i18n.t('Image URL (optional)')}} <input name="image_url" type="url" [(ngModel)]="draft.image_url" maxlength="200" /></label>
        @if(error()){<p class="alert alert-error" role="alert">{{error()}}</p>}
        @if(success()){<p class="alert" role="status">{{success()}}</p>}
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn-primary" type="submit" [disabled]="busy()||!draft.title.trim()||!draft.content.trim()">
            {{busy()?i18n.t('Saving…'):(editingId()===null?i18n.t('Create'):i18n.t('Update'))}}
          </button>
          @if(editingId()!==null){<button class="btn" type="button" (click)="reset()">{{i18n.t('Cancel edit')}}</button>}
        </div>
      </form>
    </section>
    <section class="card fs-admin-news-list">
      <div class="row between"><h2>{{i18n.t('All news')}} ({{rows().length}})</h2>
        <button type="button" class="btn btn-sm" (click)="load()">{{i18n.t('Refresh')}}</button></div>
      @if(loading()){<p>{{i18n.t('Loading…')}}</p>}
      @for(item of rows();track item.id){
        <article class="fs-news-row">
          <div><b>{{item.title}}</b><p class="muted">{{item.content.slice(0,120)}}…</p></div>
          <div class="fs-news-actions">
            <button class="btn btn-sm" type="button" (click)="edit(item)">{{i18n.t('Edit')}}</button>
            <button class="btn btn-sm btn-danger" type="button" [disabled]="busy()" (click)="remove(item)">{{i18n.t('Delete')}}</button>
          </div>
        </article>
      } @empty {<p class="muted">{{i18n.t('No news found')}}</p>}
    </section>
  </div>
  `,
  styles:`
   .fs-admin-news-hero{padding:30px;background:radial-gradient(circle at top right,var(--glow),transparent 55%),var(--surface)}
   .fs-admin-news-hero h1{margin:7px 0 10px}.fs-admin-news-hero p{color:var(--muted)}.fs-news-kicker{font-size:.72rem;color:var(--primary);letter-spacing:.18em;font-weight:800}
   .fs-admin-news-grid{display:grid;grid-template-columns:minmax(270px,0.8fr) minmax(350px,1.2fr);gap:16px;align-items:start}
   .fs-news-form{display:grid;gap:13px}.fs-news-form label{display:grid;gap:6px}.fs-news-form textarea{resize:vertical;min-width:0}
   .fs-admin-news-list{max-height:70vh;overflow-y:auto}.fs-news-row{display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--border);gap:10px;padding:14px 0}
   .fs-news-row b{overflow-wrap:anywhere}.fs-news-row p{font-size:.8rem;line-height:1.5}.fs-news-actions{display:flex;gap:6px}
   @media(max-width:940px){.fs-admin-news-grid{grid-template-columns:1fr}.fs-admin-news-list{max-height:none}}@media(max-width:550px){.fs-news-row{display:block}.fs-news-actions{margin-top:10px}}
  `
})
export class AdminNewsComponent implements OnInit {
  readonly i18n=inject(I18nService); private api=inject(ApiService);
  readonly rows=signal<GymNews[]>([]);readonly loading=signal(true);
  readonly editingId=signal<number|null>(null);readonly busy=signal(false);
  readonly error=signal('');readonly success=signal('');
  draft:NewsPayload={title:'',content:'',image_url:''};
  ngOnInit(){this.load();}
  load(){this.loading.set(true);this.api.adminNews().subscribe({next:x=>{this.rows.set(x);this.loading.set(false);},error:e=>{this.loading.set(false);this.error.set(e.error?.message||this.i18n.t('Could not load news.'));}});}
  edit(item:GymNews){this.editingId.set(item.id);this.draft={title:item.title,content:item.content,image_url:item.image_url||''};this.error.set('');this.success.set('');}
  reset(){this.editingId.set(null);this.draft={title:'',content:'',image_url:''};}
  save(){if(!this.draft.title.trim()||!this.draft.content.trim()||this.busy())return;
    const body:NewsPayload={title:this.draft.title.trim(),content:this.draft.content.trim(),image_url:this.draft.image_url?.trim()||''};
    this.busy.set(true);this.error.set('');this.success.set('');
    const request=this.editingId()===null?this.api.adminAddNews(body):this.api.adminEditNews(this.editingId()!,body);
    request.subscribe({next:()=>{this.busy.set(false);this.success.set(this.i18n.t('News saved successfully'));this.reset();this.load();},error:e=>{this.busy.set(false);this.error.set(JSON.stringify(e.error?.message||e.error||this.i18n.t('Save failed')));}});
  }
  remove(item:GymNews){if(this.busy())return;
    if(!window.confirm(`${this.i18n.t('Delete')} “${item.title}”?`))return;
    this.busy.set(true);this.error.set('');this.success.set('');
    this.api.adminDeleteNews(item.id).subscribe({next:()=>{this.busy.set(false);this.success.set(this.i18n.t('News deleted successfully'));this.load();if(this.editingId()===item.id)this.reset();},error:e=>{this.busy.set(false);this.error.set(e.error?.message||this.i18n.t('Delete failed'));}});
  }
}
