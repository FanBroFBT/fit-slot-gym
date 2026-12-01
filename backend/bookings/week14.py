"""Week 14 APIs: exercise library, goal-based plans, weekly reports, waitlist,
trainer workspace, and signed QR attendance. Keeps existing booking/payment APIs intact.
"""
import base64
import io
import re
from datetime import datetime, timedelta
from django.conf import settings
from django.core import signing
from django.core.validators import URLValidator
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import ScopedRateThrottle

from . import ai_coach, services
from .clock import now_local
from .models import (Attendance, Booking, Exercise, FitnessPlan, Member, Profile, TrainerCertificate,
                     Trainer, TrainerTimeOff, WaitlistEntry)
from .permissions import IsMemberRole, IsTrainerRole, IsAdminRole, role_of
from .serializers import BookingSerializer, TrainerSerializer, CertificateSerializer


class ExerciseListView(APIView):
    def get(self, request):
        qs = Exercise.objects.all().order_by('muscle_group', 'name')
        muscle = request.query_params.get('muscle', '').strip().lower()[:40]
        level = request.query_params.get('level', '').strip().lower()[:20]
        if muscle:
            qs = qs.filter(muscle_group__iexact=muscle)
        if level:
            qs = qs.filter(difficulty__iexact=level)
        return Response([{
            'slug': e.slug, 'name': e.name, 'muscle_group': e.muscle_group,
            'difficulty': e.difficulty, 'equipment': e.equipment,
            'instructions': e.instructions, 'duration_min': e.duration_min,
        } for e in qs[:100]])


GOALS = {
    'muscle': 'Build muscle', 'weight': 'Lose weight', 'fitness': 'Stay active',
}


def make_plan(goal, days):
    """Deterministic, auditable beginner-friendly exercise selection; no AI quota required."""
    muscle_schedule = {
        'muscle': ['chest', 'back', 'legs', 'shoulders', 'core'],
        'weight': ['cardio', 'legs', 'core', 'cardio', 'full body'],
        'fitness': ['full body', 'cardio', 'legs', 'core', 'back'],
    }[goal]
    all_exercises = list(Exercise.objects.values('slug', 'name', 'muscle_group', 'difficulty', 'duration_min'))
    weeks = []
    for d in range(days):
        category = muscle_schedule[d]
        primary = [e for e in all_exercises if e['muscle_group'] == category]
        warmup = [e for e in all_exercises if e['muscle_group'] == 'cardio']
        sample = (primary[:4] or all_exercises[:4])
        exercises = []
        if warmup and (not sample or warmup[0]['slug'] != sample[0]['slug']):
            exercises.append({**warmup[0], 'sets': 1, 'reps': '5–8 min warm-up'})
        exercises.extend({**e, 'sets': 2 if e['difficulty'] == 'beginner' else 1,
                          'reps': '8–12 repetitions or a comfortable duration'} for e in sample)
        weeks.append({'day': d + 1, 'focus': category.title(), 'exercises': exercises,
                      'note': 'Keep good form, rest as needed, and stop if you feel pain.'})
    return weeks


class FitnessPlanView(APIView):
    permission_classes = [IsMemberRole]

    def get(self, request):
        plan = FitnessPlan.objects.filter(member=request.user.profile.member).order_by('-created_at', '-id').first()
        return Response(serialize_plan(plan) if plan else {'plan': None})

    def post(self, request):
        goal = request.data.get('goal')
        try:
            days = int(request.data.get('days_per_week', 3))
        except (TypeError, ValueError):
            days = 0
        if goal not in GOALS or not 2 <= days <= 5:
            return Response({'error': 'invalid_goal', 'message': 'Choose a goal and 2–5 days per week.'}, status=422)
        member = request.user.profile.member
        data = make_plan(goal, days)
        plan = FitnessPlan.objects.create(member=member, goal=goal, days_per_week=days, plan=data)
        return Response(serialize_plan(plan), status=201)


def serialize_plan(plan):
    return {'id': plan.id, 'goal': plan.goal, 'goal_label': GOALS[plan.goal],
            'days_per_week': plan.days_per_week, 'created_at': plan.created_at,
            'plan': plan.plan}


class WeeklyReportView(APIView):
    permission_classes = [IsMemberRole]
    # Prevent repeated external AI calls through the report endpoint.
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'weekly_report'

    def get_throttles(self):
        # Reading local statistics should not consume the external-AI quota.
        if self.request.query_params.get('ai', '0') != '1':
            return []
        return super().get_throttles()

    def get(self, request):
        member = request.user.profile.member
        now = now_local()
        since = now - timedelta(days=7)
        qs = Booking.objects.filter(member=member, session_start__gte=since,
                                    session_start__lt=now).exclude(status='Cancelled')
        attended = Attendance.objects.filter(booking__in=qs).count()
        completed = qs.filter(status='Completed').count()
        booked = qs.count()
        by_trainer = list(qs.values('trainer__full_name').annotate(sessions=Count('pk')).order_by('-sessions')[:5])
        data = {'period_start': since.date().isoformat(), 'period_end': now.date().isoformat(),
                'sessions_scheduled_in_past': booked, 'checked_in': attended,
                'completed_status': completed, 'by_trainer': by_trainer}
        lang = request.query_params.get('lang', 'en')
        generate = request.query_params.get('ai', '0') == '1'
        if lang not in ('en', 'ru', 'kk'):
            lang = 'en'
        local = (f'In the last seven days, you had {booked} past sessions, {attended} verified check-ins '
                 f'and {completed} sessions marked completed. This report counts attendance only when QR check-in is verified.')
        reply = local
        provider = 'local'
        provider_error = None
        if generate:
            prompt = (f'Summarize the user\'s LAST 7 DAYS workout data in {lang}. Be concise and supportive. '
                      f'Never claim a booking equals attendance. No medical diagnosis or guaranteed results. '
                      f'Past scheduled sessions: {booked}; verified QR check-ins: {attended}; '
                      f'completed status: {completed}. Trainer counts: {by_trainer}. '
                      f'Give one actionable general fitness suggestion in 3 short sentences.')
            result = ai_coach.chat(prompt, member=member, lang=lang, history=[])
            provider, provider_error = result['provider'], result.get('provider_error')
            if provider != 'local':
                reply = result['reply']
        return Response({**data, 'summary': reply, 'provider': provider, 'provider_error': provider_error})


class WaitlistView(APIView):
    permission_classes = [IsMemberRole]

    def get(self, request):
        entries = WaitlistEntry.objects.filter(member=request.user.profile.member).select_related('trainer').order_by('-created_at')[:50]
        return Response([serialize_waitlist(e) for e in entries])

    @transaction.atomic
    def post(self, request):
        trainer = Trainer.objects.filter(pk=request.data.get('trainer_id')).first()
        training_type = request.data.get('training_type', 'group')
        try:
            start = datetime.strptime(request.data.get('session_start', ''), '%Y-%m-%d %H:%M')
        except (ValueError, TypeError):
            return Response({'error': 'invalid_time', 'message': 'Use YYYY-MM-DD HH:MM.'}, status=422)
        if not trainer or training_type not in ('individual', 'group'):
            return Response({'error': 'invalid_data', 'message': 'Invalid trainer or session type.'}, status=422)
        trainer = Trainer.objects.select_for_update().get(pk=trainer.pk)
        member = request.user.profile.member
        try:
            services.validate_membership(member, start.date())
        except services.BookingError as exc:
            return Response(exc.payload(), status=exc.http_status)
        try:
            services._validate_time(trainer, start)
            services._check_member_time_uniqueness(member, start)
        except services.BookingError as exc:
            return Response(exc.payload(), status=exc.http_status)
        state = services.slot_state(trainer, start)
        if state['slot_mode'] is None or (training_type == 'group' and state['slot_mode'] == 'group' and state['spots_taken'] < services.GROUP_CAPACITY):
            return Response({'error': 'slot_available', 'message': 'A slot is available. Book normally instead.'}, status=409)
        entry, created = WaitlistEntry.objects.get_or_create(
            member=member, trainer=trainer, session_start=start, training_type=training_type,
            defaults={'status': 'waiting'})
        if not created and entry.status != 'waiting':
            entry.status = 'waiting'
            entry.save(update_fields=['status'])
        return Response(serialize_waitlist(entry), status=201 if created else 200)


def serialize_waitlist(e):
    return {'id': e.id, 'trainer_id': e.trainer_id, 'trainer_name': e.trainer.full_name,
            'session_start': e.session_start.strftime('%Y-%m-%d %H:%M'),
            'training_type': e.training_type, 'status': e.status}


class WaitlistCancelView(APIView):
    permission_classes = [IsMemberRole]

    def delete(self, request, entry_id):
        entry = get_object_or_404(WaitlistEntry, pk=entry_id, member=request.user.profile.member)
        if entry.status in ('waiting', 'notified'):
            entry.status = 'cancelled'
            entry.save(update_fields=['status'])
        return Response({'id': entry.pk, 'status': entry.status})


def notify_waitlist_for_slot(trainer, start):
    """Called INSIDE the same atomic booking cancellation/reschedule transaction.

    Notification does not reserve a seat and never charges member's wallet.
    """
    if start <= now_local():
        return
    state = services.slot_state(trainer, start)
    qs = WaitlistEntry.objects.filter(trainer=trainer, session_start=start, status='waiting').select_related('member').order_by('created_at', 'id')
    for entry in qs:
        if state['slot_mode'] is not None and not (state['slot_mode'] == 'group' and entry.training_type == 'group' and state['remaining_spots'] > 0):
            continue
        entry.status = 'notified'
        entry.save(update_fields=['status'])
        services.notify(entry.member, 'A training slot is available',
                        f'{trainer.full_name} · {start:%Y-%m-%d %H:%M}. Book now; this place is not reserved.', 'system')
        break


class TrainerMeView(APIView):
    permission_classes = [IsTrainerRole]

    def get(self, request):
        return Response(TrainerSerializer(request.user.profile.trainer).data)

    def patch(self, request):
        trainer = request.user.profile.trainer
        accepted = {'bio', 'phone', 'working_hours', 'experience_years', 'photo'}
        if set(request.data) - accepted:
            return Response({'error': 'invalid_fields', 'message': 'Unsupported trainer profile field.'}, status=422)
        try:
            years = int(request.data.get('experience_years', trainer.experience_years))
        except (ValueError, TypeError):
            return Response({'error': 'invalid_experience'}, status=422)
        if not 0 <= years <= 70:
            return Response({'error': 'invalid_experience'}, status=422)
        photo = request.data.get('photo', trainer.photo) or ''
        if not isinstance(photo, str) or len(photo) > 2000:
            return Response({'error': 'invalid_photo'}, status=422)
        if photo:
            try:
                URLValidator(schemes=['https', 'http'])(photo)
            except ValidationError:
                return Response({'error': 'invalid_photo'}, status=422)
        hours = request.data.get('working_hours', trainer.working_hours)
        if not isinstance(hours, str) or not re.fullmatch(r'\d{2}:\d{2}-\d{2}:\d{2}', hours):
            return Response({'error': 'invalid_hours'}, status=422)
        try:
            a, b = (datetime.strptime(t, '%H:%M').time() for t in hours.split('-'))
        except ValueError:
            return Response({'error': 'invalid_hours'}, status=422)
        if a >= b:
            return Response({'error': 'invalid_hours'}, status=422)
        upcoming = Booking.objects.filter(trainer=trainer, status='Confirmed', session_start__gte=now_local())
        if any(not (a <= row.session_start.time() and
                    (datetime.combine(row.session_start.date(), b) >= row.session_start + timedelta(hours=1)))
               for row in upcoming):
            return Response({'error': 'booking_conflict', 'message': 'New hours conflict with confirmed bookings.'}, status=409)
        bio = request.data.get('bio', trainer.bio)
        phone = request.data.get('phone', trainer.phone)
        if not isinstance(bio, str) or len(bio) > 1200 or not isinstance(phone, str) or len(phone) > 20:
            return Response({'error': 'invalid_data'}, status=422)
        trainer.bio, trainer.phone, trainer.working_hours = bio, phone, hours
        trainer.photo = photo
        trainer.experience_years = years
        trainer.save(update_fields=['bio', 'phone', 'working_hours', 'photo', 'experience_years'])
        return Response(TrainerSerializer(trainer).data)




class TrainerCertificatesView(APIView):
    """Trainer-only certificate management. Uploads are for localhost/demo use."""
    permission_classes = [IsTrainerRole]

    def get(self, request):
        qs = TrainerCertificate.objects.filter(trainer=request.user.profile.trainer)
        return Response(CertificateSerializer(qs, many=True, context={'request': request}).data)

    def post(self, request):
        title = str(request.data.get('title', '')).strip()[:150]
        issuer = str(request.data.get('issuer', '')).strip()[:150]
        credential = str(request.data.get('credential_id', '')).strip()[:100]
        try:
            year = int(request.data.get('year'))
        except (TypeError, ValueError):
            return Response({'error': 'invalid_year'}, status=422)
        if not title or not issuer or year < 1950 or year > now_local().year + 1:
            return Response({'error': 'invalid_certificate'}, status=422)
        file = request.FILES.get('file')
        if file:
            # Allow only JPEG/PNG or PDF with a matching magic header; max 5 MB.
            head = file.read(16)
            file.seek(0)
            valid = (head.startswith(b'%PDF-') and file.name.lower().endswith('.pdf')) or (
                head.startswith(b'\x89PNG\r\n\x1a\n') and file.name.lower().endswith('.png')) or (
                head.startswith(b'\xff\xd8\xff') and file.name.lower().endswith(('.jpg', '.jpeg')))
            if file.size > 5 * 1024 * 1024 or not valid:
                return Response({'error': 'invalid_file', 'message': 'PDF/JPG/PNG files up to 5MB only.'}, status=422)
        cert = TrainerCertificate.objects.create(trainer=request.user.profile.trainer, title=title,
                                                  issuer=issuer, year=year, credential_id=credential, file=file)
        return Response(CertificateSerializer(cert, context={'request': request}).data, status=201)


class TrainerCertificateDetailView(APIView):
    permission_classes = [IsTrainerRole]

    def delete(self, request, cert_id):
        cert = get_object_or_404(TrainerCertificate, pk=cert_id, trainer=request.user.profile.trainer)
        if cert.file:
            cert.file.delete(save=False)
        cert.delete()
        return Response(status=204)


class TrainerSessionsView(APIView):
    permission_classes = [IsTrainerRole]

    def get(self, request):
        trainer = request.user.profile.trainer
        qs = Booking.objects.filter(trainer=trainer, status__in=['Confirmed', 'Completed']).select_related('member', 'trainer').order_by('session_start')[:200]
        return Response([{'booking_id': b.booking_id, 'member_name': b.member.full_name,
                          'session_start': b.session_start.strftime('%Y-%m-%d %H:%M'),
                          'status': b.status, 'training_type': b.training_type,
                          'checked_in': hasattr(b, 'attendance')} for b in qs])


class TrainerTimeOffView(APIView):
    permission_classes = [IsTrainerRole]

    def get(self, request):
        trainer = request.user.profile.trainer
        return Response([{'id': d.id, 'date': d.day.isoformat(), 'reason': d.reason}
                         for d in TrainerTimeOff.objects.filter(trainer=trainer, day__gte=now_local().date()).order_by('day')])

    def post(self, request):
        trainer = request.user.profile.trainer
        try:
            day = datetime.strptime(request.data.get('date', ''), '%Y-%m-%d').date()
        except (ValueError, TypeError):
            return Response({'error': 'invalid_date'}, status=422)
        if day <= now_local().date():
            return Response({'error': 'past_date'}, status=422)
        if Booking.objects.filter(trainer=trainer, session_start__date=day, status='Confirmed').exists():
            return Response({'error': 'booking_conflict', 'message': 'Cancel or move confirmed sessions first.'}, status=409)
        reason = str(request.data.get('reason', 'Unavailable'))[:120]
        record, created = TrainerTimeOff.objects.get_or_create(trainer=trainer, day=day, defaults={'reason': reason})
        return Response({'id': record.id, 'date': day.isoformat(), 'reason': record.reason}, status=201 if created else 200)

    def delete(self, request):
        trainer = request.user.profile.trainer
        pk = request.data.get('id')
        deleted, _ = TrainerTimeOff.objects.filter(trainer=trainer, pk=pk).delete() if str(pk).isdigit() else (0, {})
        return Response({'deleted': bool(deleted)})


QR_SALT = 'fitslot-week14-attendance-v1'
QR_EARLY_MINUTES = 60
QR_LATE_MINUTES = 90


class BookingPassView(APIView):
    permission_classes = [IsMemberRole]

    def get(self, request, booking_id):
        booking = get_object_or_404(Booking, pk=booking_id, member=request.user.profile.member)
        if booking.status != 'Confirmed' or booking.session_start + timedelta(minutes=QR_LATE_MINUTES) < now_local():
            return Response({'error': 'pass_unavailable'}, status=409)
        if hasattr(booking, 'attendance'):
            return Response({'checked_in': True, 'image': None})
        payload = signing.dumps({'booking_id': booking.pk, 'member_id': booking.member_id}, salt=QR_SALT)
        # Generate locally: no 3rd-party QR endpoint that would receive private signed tokens.
        try:
            import qrcode
            img = qrcode.make(payload)
            output = io.BytesIO()
            img.save(output, format='PNG')
        except ImportError:
            return Response({'error': 'qr_dependency', 'message': 'Install qrcode[pil] on backend.'}, status=503)
        data_uri = 'data:image/png;base64,' + base64.b64encode(output.getvalue()).decode('ascii')
        return Response({'booking_id': booking.pk, 'image': data_uri, 'token': payload,
                         'expires_seconds': 7 * 24 * 3600, 'checked_in': False})


class CheckInView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        if role_of(request.user) not in ('trainer', 'admin'):
            return Response({'error': 'forbidden'}, status=403)
        token = request.data.get('token', '')
        if not isinstance(token, str) or len(token) > 1000:
            return Response({'error': 'invalid_token'}, status=422)
        try:
            data = signing.loads(token, salt=QR_SALT, max_age=7 * 24 * 3600)
        except (signing.BadSignature, signing.SignatureExpired):
            return Response({'error': 'invalid_or_expired_pass'}, status=422)
        if not isinstance(data, dict) or 'booking_id' not in data:
            return Response({'error': 'invalid_pass'}, status=422)
        booking = get_object_or_404(Booking.objects.select_for_update().select_related('trainer', 'member'), pk=data['booking_id'])
        if data.get('member_id') != booking.member_id or booking.status != 'Confirmed':
            return Response({'error': 'booking_not_active'}, status=409)
        if role_of(request.user) == 'trainer' and request.user.profile.trainer_id != booking.trainer_id:
            return Response({'error': 'forbidden_trainer'}, status=403)
        now = now_local()
        if not booking.session_start - timedelta(minutes=QR_EARLY_MINUTES) <= now <= booking.session_start + timedelta(minutes=QR_LATE_MINUTES):
            return Response({'error': 'outside_checkin_window', 'message': 'Check-in opens 60 minutes before a session.'}, status=409)
        if hasattr(booking, 'attendance'):
            return Response({'error': 'already_checked_in'}, status=409)
        Attendance.objects.create(booking=booking, checked_by=request.user, checked_at=now)
        services.notify(booking.member, 'Attendance confirmed',
                        f'Checked in to your session with {booking.trainer.full_name}.', 'system', booking)
        return Response({'checked_in': True, 'booking_id': booking.pk, 'trainer': booking.trainer.full_name,
                         'member_name': booking.member.full_name, 'at': now.isoformat()}, status=201)
