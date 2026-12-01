"""Trainer/admin portal APIs added in the upstream new-version merge.
Kept separate to preserve the existing Week 14 QR/booking APIs.
"""
import re
from datetime import date, datetime, time, timedelta
from pathlib import Path
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Avg, Count, Q
from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView
from .clock import now_local
from .models import Booking, Profile, Trainer, TrainerAvailability, TrainerCertificate, TrainerLeave
from .permissions import IsAdminRole, IsTrainerRole
from .serializers import (AdminTimeOffSerializer, AvailabilitySerializer, BookingSerializer,
                          CertificateSerializer, TimeOffSerializer, TrainerSerializer)

MIN_WEEKLY_AVAILABILITY_HOURS = 30


def fail(code, message, http_status=422, **extras):
    return Response({'error':code, 'message':message, **extras},status=http_status)


class AdminTrainerCreateView(APIView):
    permission_classes = [IsAdminRole]

    @transaction.atomic
    def post(self, request):
        data = request.data
        email = str(data.get('email','')).strip().lower()
        full_name = str(data.get('full_name','')).strip()
        specialization = str(data.get('specialization','')).strip()
        password = str(data.get('password',''))
        phone = str(data.get('phone','')).strip()
        hours = str(data.get('working_hours','07:00-22:00')).strip()
        try:
            experience = int(data.get('experience_years',0) or 0)
            start,end=(time.fromisoformat(part) for part in hours.split('-'))
        except (TypeError,ValueError):
            return fail('invalid_data','Invalid working hours or experience years.')
        if not (email and '@' in email and full_name and specialization) or len(full_name)>100 or len(specialization)>50:
            return fail('invalid_data','Name, specialization and a valid email are required.')
        if start>=end or experience < 0 or experience > 100 or len(phone)>20:
            return fail('invalid_data','Invalid work hours, phone or experience years.')
        if User.objects.filter(username=email).exists():
            return fail('email_taken','This email is already registered.',409)
        try:
            validate_password(password,user=User(username=email,email=email,first_name=full_name))
        except ValidationError as e:
            return fail('weak_password',e.messages[0])
        trainer=Trainer.objects.create(full_name=full_name,specialization=specialization,phone=phone,
            working_hours=hours,bio=str(data.get('bio',''))[:4000],
            photo=str(data.get('photo',''))[:200] or None,experience_years=experience)
        user=User.objects.create_user(username=email,email=email,password=password)
        Profile.objects.create(user=user,role='trainer',trainer=trainer)
        return Response(TrainerSerializer(trainer).data,status=201)


class AdminTimeOffListView(APIView):
    permission_classes = [IsAdminRole]
    def get(self,request):
        qs=TrainerLeave.objects.select_related('trainer')
        status=request.query_params.get('status')
        if status in ('pending','approved','declined'):
            qs=qs.filter(status=status)
        return Response(AdminTimeOffSerializer(qs[:200],many=True).data)


class AdminTimeOffDecisionView(APIView):
    permission_classes = [IsAdminRole]
    @transaction.atomic
    def patch(self,request,time_off_id):
        leave=get_object_or_404(TrainerLeave.objects.select_for_update().select_related('trainer'),pk=time_off_id)
        decision=request.data.get('status')
        if decision not in ('approved','declined','pending'):
            return fail('invalid_data','Status must be approved, declined or pending.')
        if decision=='approved':
            # Never silently cancel a client's confirmed booking without refund.
            existing=Booking.objects.filter(trainer=leave.trainer,status='Confirmed',
                session_start__date__gte=leave.date_from,session_start__date__lte=leave.date_to)
            if existing.exists():
                return fail('existing_bookings','Reschedule or cancel existing bookings before approving this leave.',409,
                            bookings=existing.count())
        leave.status=decision
        leave.save(update_fields=['status'])
        return Response(AdminTimeOffSerializer(leave).data)


class MyTrainerProfileView(APIView):
    permission_classes = [IsTrainerRole]
    def get(self,request):
        obj=Trainer.objects.prefetch_related('certificates','reviews').annotate(
           avg_rating=Avg('reviews__rating'),reviews_count=Count('reviews')).get(pk=request.user.profile.trainer_id)
        return Response(TrainerSerializer(obj).data)
    def patch(self,request):
        trainer=request.user.profile.trainer
        updates={}
        if 'working_hours' in request.data:
            hours=str(request.data['working_hours']).strip()
            try:
                begin,end=[time.fromisoformat(x) for x in hours.split('-')]
            except ValueError:
                return fail('invalid_data','Use working_hours=09:00-18:00.')
            if begin>=end:
                return fail('invalid_data','End time must be later than start time.')
            updates['working_hours']=hours
        for key,maxlen in (('phone',20),('photo',200),('bio',4000)):
            if key in request.data:
                val=str(request.data[key]).strip()
                if len(val)>maxlen:
                    return fail('invalid_data',f'{key} is too long.')
                updates[key]=val
        if 'experience_years' in request.data:
            try: n=int(request.data['experience_years'])
            except (TypeError,ValueError):return fail('invalid_data','Experience years must be numeric.')
            if not 0<=n<=100:return fail('invalid_data','Experience must be 0-100.')
            updates['experience_years']=n
        for k,v in updates.items():setattr(trainer,k,v)
        if updates:trainer.save(update_fields=list(updates))
        return Response(TrainerSerializer(trainer).data)


class MyTrainerBookingsView(APIView):
    permission_classes = [IsTrainerRole]
    def get(self,request):
        qs=Booking.objects.filter(trainer_id=request.user.profile.trainer_id).select_related(
            'trainer','member','payment').order_by('-session_start')[:300]
        return Response(BookingSerializer(qs,many=True).data)


class TrainerCertificateListCreateView(APIView):
    permission_classes = [IsTrainerRole]
    def get(self,request):
        rows=TrainerCertificate.objects.filter(trainer_id=request.user.profile.trainer_id)
        return Response(CertificateSerializer(rows,many=True).data)
    def post(self,request):
        title=str(request.data.get('title','')).strip()
        issuer=str(request.data.get('issuer','')).strip()
        credential=str(request.data.get('credential_id','')).strip()
        try:year=int(request.data.get('year'))
        except (ValueError,TypeError):return fail('invalid_data','Year must be numeric.')
        if not title or not issuer or len(title)>150 or len(issuer)>150 or len(credential)>100 or not 1950<=year<=date.today().year+1:
            return fail('invalid_data','Valid title, issuer and year are required.')
        upload=request.FILES.get('file')
        if upload:
            if upload.size>5*1024*1024 or Path(upload.name).suffix.lower() not in ('.pdf','.jpg','.jpeg','.png'):
                return fail('invalid_file','Certificate must be PDF/JPG/PNG, max 5MB.')
        TrainerCertificate.objects.create(trainer_id=request.user.profile.trainer_id,title=title,
            issuer=issuer,year=year,credential_id=credential,file=upload)
        qs=TrainerCertificate.objects.filter(trainer_id=request.user.profile.trainer_id)
        return Response(CertificateSerializer(qs,many=True).data,status=201)


class TrainerCertificateDeleteView(APIView):
    permission_classes = [IsTrainerRole]
    def delete(self,request,cert_id):
        cert=get_object_or_404(TrainerCertificate,pk=cert_id,trainer_id=request.user.profile.trainer_id)
        cert.delete()
        return Response(status=204)


class TrainerAvailabilityView(APIView):
    permission_classes = [IsTrainerRole]
    def get(self,request):
        qs=TrainerAvailability.objects.filter(trainer_id=request.user.profile.trainer_id)
        return Response({'slots':AvailabilitySerializer(qs,many=True).data,
           'total_hours':round(sum(row.hours() for row in qs),2),
           'min_required_hours':MIN_WEEKLY_AVAILABILITY_HOURS})

    @transaction.atomic
    def put(self,request):
        raw=request.data.get('slots')
        if not isinstance(raw,list) or not raw or len(raw)>21:
            return fail('invalid_data','Provide a non-empty list of up to 21 weekly slots.')
        parsed=[]
        for item in raw:
            try:
                weekday=int(item['weekday'])
                start=time.fromisoformat(str(item['start_time']))
                end=time.fromisoformat(str(item['end_time']))
            except (KeyError,TypeError,ValueError,AttributeError):
                return fail('invalid_data','Slot needs weekday 0-6 and HH:MM start/end times.')
            if not 0<=weekday<=6 or end<=start or start.minute!=0 or end.minute!=0:
                return fail('invalid_data','Use whole-hour daytime slots with end after start.')
            parsed.append((weekday,start,end))
        for day in range(7):
            slots=sorted((a,b) for w,a,b in parsed if w==day)
            if any(slots[i][0]<slots[i-1][1] for i in range(1,len(slots))):
                return fail('overlapping_slots','Weekly availability intervals cannot overlap.')
        total=sum((datetime.combine(date.today(),b)-datetime.combine(date.today(),a)).total_seconds()/3600
                  for _,a,b in parsed)
        if total<MIN_WEEKLY_AVAILABILITY_HOURS:
            return fail('insufficient_hours',f'At least {MIN_WEEKLY_AVAILABILITY_HOURS} weekly hours are required.',422,
                        total_hours=round(total,2),min_required_hours=MIN_WEEKLY_AVAILABILITY_HOURS)
        trainer_id=request.user.profile.trainer_id
        # A schedule change cannot invalidate paid, confirmed appointments.
        future=Booking.objects.filter(trainer_id=trainer_id,status='Confirmed',session_start__gte=now_local())
        for book in future:
            start=book.session_start
            if not any(w==start.weekday() and a<=start.time() and b>=(start+timedelta(hours=1)).time()
                       for w,a,b in parsed):
                return fail('existing_bookings','Update or reschedule existing bookings before removing their availability.',409)
        TrainerAvailability.objects.filter(trainer_id=trainer_id).delete()
        TrainerAvailability.objects.bulk_create([TrainerAvailability(trainer_id=trainer_id,weekday=w,start_time=a,end_time=b) for w,a,b in parsed])
        qs=TrainerAvailability.objects.filter(trainer_id=trainer_id)
        return Response({'slots':AvailabilitySerializer(qs,many=True).data,'total_hours':round(total,2),
                          'min_required_hours':MIN_WEEKLY_AVAILABILITY_HOURS})


class TrainerTimeOffView(APIView):
    permission_classes = [IsTrainerRole]
    def get(self,request):
        qs=TrainerLeave.objects.filter(trainer_id=request.user.profile.trainer_id)
        return Response(TimeOffSerializer(qs[:200],many=True).data)
    def post(self,request):
        kind=request.data.get('kind')
        if kind not in ('vacation','sick'):
            return fail('invalid_data','Kind must be vacation or sick.')
        try:
            start=date.fromisoformat(str(request.data.get('date_from','')))
            end=date.fromisoformat(str(request.data.get('date_to','')))
        except ValueError:
            return fail('invalid_data','Use YYYY-MM-DD dates.')
        if end<start or start<now_local().date() or (end-start).days>60:
            return fail('invalid_data','Choose a future date range up to 60 days.')
        note=str(request.data.get('note','')).strip()[:300]
        obj=TrainerLeave.objects.create(trainer_id=request.user.profile.trainer_id,kind=kind,
                 date_from=start,date_to=end,note=note)
        return Response(TimeOffSerializer(obj).data,status=201)
