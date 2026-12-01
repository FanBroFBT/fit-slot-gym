import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { Certificate, Trainer } from '../core/models';
import { CheckinResult, TimeOff, TrainerSession } from '../core/week14.models';

interface BrowserBarcodeDetector {detect(source:HTMLVideoElement):Promise<Array<{rawValue:string}>>;}
interface BarcodeWindow {BarcodeDetector?:new (options:{formats:string[]})=>BrowserBarcodeDetector;}

@Component({selector:'app-trainer-workspace',imports:[FormsModule],template:`
  <section class="w14-work-head fs-enter"><span>FITSLOT · TRAINER WORKSPACE</span><h1>Coach Dashboard<span class="accent">.</span></h1>
    <p>Manage your profile, sessions, available days and client check-ins.</p></section>
  @if(loading()){<div class="card mt"><div class="skeleton" style="height:130px"></div></div>}
  @else if(error()){<div class="card mt">{{error()}}</div>}
  @else if(trainer();as t){
    <div class="grid grid-2 mt">
      <section class="card"><h2>My Trainer Profile</h2><h3>{{t.full_name}}</h3><p>{{t.specialization}} · {{t.experience_years}} years</p>
        <label>Biography<textarea rows="4" [(ngModel)]="bio" maxlength="1200"></textarea></label>
        <label>Contact phone<input [(ngModel)]="phone" maxlength="20" /></label>
        <label>Experience (years)<input type="number" min="0" max="70" [(ngModel)]="experience" /></label>
        <label>Photo URL<input [(ngModel)]="photo" /></label>
        <label>Working hours (HH:MM-HH:MM)<input [(ngModel)]="hours" /></label>
        <button class="btn btn-primary mt" [disabled]="saving()" (click)="save()">{{saving()?'Saving…':'Save profile'}}</button>
      </section>
      <section class="card"><h2>My Days Off</h2><p>Days with confirmed sessions cannot be blocked.</p>
        <label>Date<input type="date" [(ngModel)]="offDate" [min]="today" /></label>
        <label>Reason<input [(ngModel)]="offReason" maxlength="120" placeholder="Rest day" /></label>
        <button class="btn mt" (click)="addTimeOff()">+ Block day</button>
        <div class="w14-days">@for(d of daysOff();track d.id){<div><span>{{d.date}} · {{d.reason}}</span><button class="btn btn-sm" (click)="removeTimeOff(d)">Remove</button></div>}</div>
      </section>
    </div>
    <div class="grid grid-2 mt">
      <section class="card"><h2>My Certificates</h2>
        @for(c of certificates();track c.id){<div class="w14-cert-row"><div><b>{{c.title}}</b><p>{{c.issuer}} · {{c.year}}</p>
          @if(c.file){<a [href]="c.file" target="_blank" rel="noopener noreferrer">View certificate</a>}</div>
          <button class="btn btn-sm btn-danger" (click)="deleteCertificate(c.id)">Remove</button></div>}
        @empty{<p>No certificates yet.</p>}
        <label>Certificate title<input [(ngModel)]="certTitle" maxlength="150" /></label>
        <label>Issuer<input [(ngModel)]="certIssuer" maxlength="150" /></label>
        <label>Year<input type="number" [(ngModel)]="certYear" /></label>
        <label>Credential ID<input [(ngModel)]="certCredential" /></label>
        <label>Optional PDF/JPG/PNG<input type="file" accept=".pdf,.jpg,.jpeg,.png" (change)="onCertFile($event)" /></label>
        <button class="btn btn-primary mt" [disabled]="certBusy()" (click)="addCertificate()">Add certificate</button>
        @if(certError()){<p class="w14-error">{{certError()}}</p>}
      </section>
      <section class="card"><div class="row between"><h2>My Clients & Sessions</h2><button class="btn btn-sm" (click)="loadSessions()">↻</button></div>
        <div class="w14-session-list">@for(s of sessions();track s.booking_id){<div><strong>{{s.member_name}}</strong><small>{{s.session_start}} · {{s.training_type}}</small><span class="badge">{{s.checked_in?'Checked in':s.status}}</span></div>}
        @empty{<p>No sessions yet.</p>}</div></section>
      <section class="card"><h2>QR Attendance Check-in</h2><p>Scan a member's QR pass or paste its token. Only your own client's pass is accepted.</p>
        <label>Signed QR token<textarea [(ngModel)]="token" rows="3" placeholder="Paste a QR code token"></textarea></label>
        <div class="row"><button class="btn btn-primary" [disabled]="checking()||!token.trim()" (click)="checkIn()">Verify check-in</button>
          <button class="btn" (click)="toggleCamera()">{{cameraOpen()?'Stop camera':'Scan with camera'}}</button></div>
        @if(cameraOpen()){<video #cameraPreview autoplay playsinline muted class="w14-video"></video><p class="muted">Camera QR scanning needs browser BarcodeDetector support and HTTPS or localhost.</p>}
        @if(result();as r){<p class="w14-success">✓ {{r.member_name}} checked in successfully ({{r.booking_id}})</p>}
        @if(checkError()){<p class="w14-error">{{checkError()}}</p>}
      </section>
    </div>
  }
  `,styles:`
    .w14-work-head{padding:32px;border:1px solid var(--border);border-radius:25px;background:radial-gradient(circle at right,var(--glow),transparent 50%),var(--surface)}
    .w14-work-head span{color:var(--primary);font-size:.7rem;font-weight:800;letter-spacing:.14em}.w14-work-head h1{margin:12px 0}
    .w14-days,.w14-session-list{margin-top:16px;display:grid;gap:10px}.w14-days>div,.w14-session-list>div{padding:12px;border:1px solid var(--border);border-radius:11px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
    .w14-cert-row{padding:10px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid var(--border)}.w14-cert-row p{color:var(--muted)}.w14-cert-row a{font-size:.8rem;color:var(--primary)}
    .w14-session-list small{color:var(--muted)}.w14-video{width:100%;max-height:250px;border-radius:13px;margin-top:16px;background:#050606}.w14-success{color:var(--primary);margin-top:14px}.w14-error{color:#fb9999;margin-top:14px}
  `
})
export class TrainerWorkspaceComponent implements OnInit,OnDestroy {
  private api=inject(ApiService);
  trainer=signal<Trainer|null>(null);sessions=signal<TrainerSession[]>([]);daysOff=signal<TimeOff[]>([]);
  certificates=signal<Certificate[]>([]);certBusy=signal(false);certError=signal('');
  certTitle='';certIssuer='';certYear=new Date().getFullYear();certCredential='';certFile:File|null=null;
  loading=signal(true);saving=signal(false);checking=signal(false);error=signal('');checkError=signal('');result=signal<CheckinResult|null>(null);
  bio='';phone='';hours='07:00-22:00';experience=0;photo='';offDate='';offReason='Rest day';token='';
  today=(()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;})();
  cameraOpen=signal(false);private stream:MediaStream|null=null;private scanTimer:ReturnType<typeof setInterval>|null=null;
  ngOnInit(){this.load();this.loadSessions();this.loadDaysOff();this.loadCertificates();}
  ngOnDestroy(){this.stopCamera();}
  load(){this.loading.set(true);this.api.trainerMe().subscribe({next:t=>{this.trainer.set(t);this.bio=t.bio;this.phone=t.phone||'';this.hours=t.working_hours;this.experience=t.experience_years;this.photo=t.photo||'';this.loading.set(false);},error:()=>{this.loading.set(false);this.error.set('Trainer profile could not load.');}})}
  loadSessions(){this.api.trainerSessions().subscribe({next:x=>this.sessions.set(x),error:()=>{}})}
  loadDaysOff(){this.api.trainerDaysOff().subscribe({next:x=>this.daysOff.set(x),error:()=>{}})}
  save(){this.saving.set(true);this.error.set('');this.api.updateTrainerMe({bio:this.bio,phone:this.phone,working_hours:this.hours,experience_years:this.experience,photo:this.photo}).subscribe({next:t=>{this.trainer.set(t);this.saving.set(false);},error:e=>{this.saving.set(false);this.error.set(e.error?.message||'Could not update trainer profile.');}})}
  loadCertificates(){this.api.trainerCertificates().subscribe({next:rows=>this.certificates.set(rows),error:()=>this.certError.set('Could not load certificates.')});}
  onCertFile(e:Event){this.certFile=(e.target as HTMLInputElement).files?.[0]||null;}
  addCertificate(){if(!this.certTitle.trim()||!this.certIssuer.trim())return;
    this.certBusy.set(true);this.certError.set('');
    this.api.addTrainerCertificate({title:this.certTitle,issuer:this.certIssuer,year:this.certYear,credential_id:this.certCredential},this.certFile)
      .subscribe({next:c=>{this.certificates.update(rows=>[c,...rows]);this.certTitle='';this.certIssuer='';this.certCredential='';this.certFile=null;this.certBusy.set(false);},
        error:e=>{this.certBusy.set(false);this.certError.set(e.error?.message||e.error?.error||'Could not add certificate.');}});
  }
  deleteCertificate(id:number){this.api.removeTrainerCertificate(id).subscribe({next:()=>this.certificates.update(rows=>rows.filter(c=>c.id!==id)),error:()=>this.certError.set('Delete failed.')});}
  addTimeOff(){if(!this.offDate)return;this.error.set('');this.api.addTrainerDayOff(this.offDate,this.offReason).subscribe({next:()=>this.loadDaysOff(),error:e=>this.error.set(e.error?.message||'Cannot block a day with confirmed sessions.')});}
  removeTimeOff(d:TimeOff){this.api.removeTrainerDayOff(d.id).subscribe({next:()=>this.loadDaysOff(),error:()=>this.error.set('Could not remove day off.')});}
  checkIn(){this.checkError.set('');this.result.set(null);this.checking.set(true);this.api.checkIn(this.token.trim()).subscribe({next:r=>{this.result.set(r);this.checking.set(false);this.token='';this.loadSessions();this.stopCamera();},error:e=>{this.checking.set(false);this.checkError.set(e.error?.message||e.error?.error||'Invalid or expired QR pass.');}})}
  async toggleCamera(){if(this.cameraOpen()){this.stopCamera();return;}const Window=window as unknown as BarcodeWindow;if(!Window.BarcodeDetector){this.checkError.set('Camera QR scanner is not available in this browser. Paste the token instead.');return;}try{
    this.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    this.cameraOpen.set(true);
    setTimeout(()=>{const video=document.querySelector<HTMLVideoElement>('.w14-video');if(!video||!this.stream)return;video.srcObject=this.stream;void video.play();const Detector=Window.BarcodeDetector;if(!Detector)return;const detector=new Detector({formats:['qr_code']});
      this.scanTimer=setInterval(async()=>{if(!this.cameraOpen()||video.readyState<2)return;try{const hits=await detector.detect(video);if(hits[0]?.rawValue){this.token=hits[0].rawValue;this.stopCamera();this.checkIn();}}catch{/* keep scanning */}},650);},0);
  }catch{this.checkError.set('Camera permission denied or not supported.');this.stopCamera();}}
  private stopCamera(){if(this.scanTimer){clearInterval(this.scanTimer);this.scanTimer=null;}this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.cameraOpen.set(false);}
}
