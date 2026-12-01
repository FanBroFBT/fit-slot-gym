from datetime import date, datetime, timedelta
import re
import unicodedata
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.throttling import ScopedRateThrottle
from django.db.models import Avg, Count, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services, ai_coach
from .models import Booking, Member, Notification, Payment, Profile, Review, Trainer, TrainerAvailability, TrainerCertificate, TrainerLeave
from .permissions import IsAdminRole, IsMemberRole, IsTrainerRole, role_of
from .serializers import (AdminTimeOffSerializer, AvailabilitySerializer, BookingSerializer, CertificateSerializer,
                           MemberSerializer, NotificationSerializer, ReviewSerializer, TimeOffSerializer,
                           TrainerSerializer, TransactionSerializer)

MIN_WEEKLY_AVAILABILITY_HOURS = 30


def auth_payload(user):
    token, _ = Token.objects.get_or_create(user=user)
    profile = user.profile
    if profile.role == "trainer":
        name = profile.trainer.full_name if profile.trainer else user.get_full_name() or user.username
    else:
        name = profile.member.full_name if profile.member else "Administrator"
    return {"token": token.key, "role": profile.role, "name": name,
            "member_id": profile.member_id, "trainer_id": profile.trainer_id}


def error(code, message, http_status, **extra):
    return Response({"error": code, "message": message, **extra}, status=http_status)


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'login'
    throttle_classes = [ScopedRateThrottle]

    def post(self, request):
        user = authenticate(username=request.data.get("email", ""), password=request.data.get("password", ""))
        if not user or not hasattr(user, "profile"):
            return error("invalid_credentials", "Wrong email or password.", 401)
        return Response(auth_payload(user))


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        password = str(request.data.get("password", ""))
        name = str(request.data.get("full_name", "")).strip()
        phone = str(request.data.get("phone", "")).strip()
        if not (email and name and phone) or "@" not in email:
            return error("invalid_data", "Name, phone and a valid email are required.", 422)
        parts = name.split()
        def valid_name_part(part):
            return (bool(part) and all(unicodedata.category(ch).startswith(('L', 'M'))
                    or ch in "-'\u2019" for ch in part)
                    and unicodedata.category(part[0]).startswith('L')
                    and unicodedata.category(part[-1]).startswith('L'))
        if len(parts) < 2 or not all(valid_name_part(part) for part in parts):
            return error('invalid_data', 'Enter a valid first and last name.', 422)
        if not re.fullmatch(r'\+[1-9]\d{7,14}', phone):
            return error('invalid_data', 'Enter a valid international phone number.', 422)
        try:
            validate_password(password, user=User(username=email, email=email, first_name=name))
        except DjangoValidationError as exc:
            return error('weak_password', exc.messages[0], 422)
        if User.objects.filter(username=email).exists():
            return error("email_taken", "This email is already registered.", 409)
        member = Member.objects.create(full_name=name, phone=phone, email=email, membership_status="Active",
                                       membership_end_date=date.today() + timedelta(days=365))
        user = User.objects.create_user(username=email, email=email, password=password)
        Profile.objects.create(user=user, role="member", member=member)
        return Response(auth_payload(user), status=201)


class TrainerListView(APIView):
    def get(self, request):
        trainers = Trainer.objects.prefetch_related('certificates', 'reviews').annotate(
            avg_rating=Avg('reviews__rating'), reviews_count=Count('reviews')).order_by('trainer_id')
        return Response(TrainerSerializer(trainers, many=True).data)


class TrainerDetailView(APIView):
    def get(self, request, trainer_id):
        trainer = get_object_or_404(Trainer.objects.prefetch_related('certificates', 'reviews'), pk=trainer_id)
        result = TrainerSerializer(trainer).data
        result['reviews'] = ReviewSerializer(trainer.reviews.select_related('member'), many=True).data
        return Response(result)


class TrainerReviewsView(APIView):
    def get(self, request, trainer_id):
        trainer = get_object_or_404(Trainer, pk=trainer_id)
        avg, count = services.trainer_rating(trainer)
        return Response({'trainer_id': trainer.pk, 'avg_rating': avg, 'reviews_count': count,
                         'reviews': ReviewSerializer(trainer.reviews.select_related('member'), many=True).data})


class TrainerSlotsView(APIView):
    def get(self, request, trainer_id):
        trainer = get_object_or_404(Trainer, pk=trainer_id)
        try:
            day = datetime.strptime(request.query_params.get("date", ""), "%Y-%m-%d").date()
        except ValueError:
            return error("invalid_date", "Use date=YYYY-MM-DD.", 422)
        try:
            slots = services.slots_for_day(trainer, day, request.query_params.get('training_type', 'individual'))
        except services.BookingError as e:
            return Response(e.payload(), status=e.http_status)
        return Response({'trainer_id': trainer.trainer_id, 'date': day.isoformat(), 'slots': slots})


class BookingCreateView(APIView):
    permission_classes = [IsMemberRole]

    def post(self, request):
        trainer = Trainer.objects.filter(pk=request.data.get("trainer_id")).first()
        if not trainer:
            return error("trainer_not_found", "Trainer not found.", 404)
        try:
            start = datetime.strptime(str(request.data.get("session_start", "")), "%Y-%m-%d %H:%M")
        except ValueError:
            return error("invalid_time", "Use session_start=YYYY-MM-DD HH:MM.", 422)
        try:
            booking = services.create_booking(
                request.user.profile.member, trainer, start,
                method=str(request.data.get("payment_method", "Card"))[:20],
                simulate_payment_failure=request.data.get("simulate_payment_failure") is True,
                training_type=str(request.data.get("training_type", "individual")))
        except services.BookingError as e:
            return Response(e.payload(), status=e.http_status)
        return Response(BookingSerializer(booking).data, status=201)


class MyBookingsView(APIView):
    permission_classes = [IsMemberRole]

    def get(self, request):
        qs = Booking.objects.filter(member=request.user.profile.member).select_related("trainer", "member", "payment").order_by("-session_start")
        return Response(BookingSerializer(qs, many=True).data)


class CancelBookingView(APIView):
    def post(self, request, booking_id):
        booking = get_object_or_404(Booking, pk=booking_id)
        is_admin = role_of(request.user) == "admin"
        if not is_admin and booking.member_id != request.user.profile.member_id:
            return error("forbidden", "This is not your booking.", 403)
        try:
            if request.data.get('choice') == 'reschedule':
                try:
                    start = datetime.strptime(str(request.data.get('new_session_start', '')), '%Y-%m-%d %H:%M')
                except ValueError:
                    return error('invalid_time', 'Use new_session_start=YYYY-MM-DD HH:MM.', 422)
                booking = services.reschedule_booking(booking, start)
                return Response(BookingSerializer(booking).data)
            booking, refund_info = services.cancel_booking(booking)
        except services.BookingError as e:
            return Response(e.payload(), status=e.http_status)
        payload = BookingSerializer(booking).data
        payload['refund_info'] = refund_info
        return Response(payload)


class AdminBookingsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        qs = Booking.objects.select_related("trainer", "member", "payment").order_by("-session_start")
        for param, field in (("trainer", "trainer_id"), ("status", "status")):
            if request.query_params.get(param):
                qs = qs.filter(**{field: request.query_params[param]})
        return Response(BookingSerializer(qs, many=True).data)


class AdminMembersView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        return Response(MemberSerializer(Member.objects.order_by("member_id"), many=True).data)


class AdminMemberStatusView(APIView):
    permission_classes = [IsAdminRole]

    def patch(self, request, member_id):
        member = get_object_or_404(Member, pk=member_id)
        new_status = request.data.get("membership_status")
        if new_status not in ("Active", "Frozen", "Expired"):
            return error("invalid_data", "Status must be Active, Frozen or Expired.", 422)
        member.membership_status = new_status
        member.save(update_fields=["membership_status"])
        return Response(MemberSerializer(member).data)


class AdminTrainerCreateView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request):
        data = request.data
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        full_name = str(data.get("full_name", "")).strip()
        specialization = str(data.get("specialization", "")).strip()
        phone = str(data.get("phone", "")).strip()
        working_hours = str(data.get("working_hours", "07:00-22:00")).strip()
        bio = str(data.get("bio", "")).strip()
        photo = str(data.get("photo", "")).strip()
        try:
            experience_years = max(0, int(data.get("experience_years", 0) or 0))
        except (TypeError, ValueError):
            return error("invalid_data", "Experience years must be a number.", 422)

        if not (email and "@" in email and full_name and specialization):
            return error("invalid_data", "Full name, specialization and a valid email are required.", 422)
        if not re.fullmatch(r"\d{2}:\d{2}-\d{2}:\d{2}", working_hours):
            return error("invalid_data", "Working hours must look like 09:00-18:00.", 422)
        if User.objects.filter(username=email).exists():
            return error("email_taken", "This email is already registered.", 409)
        try:
            validate_password(password, user=User(username=email, email=email, first_name=full_name))
        except DjangoValidationError as exc:
            return error("weak_password", exc.messages[0], 422)

        trainer = Trainer.objects.create(
            full_name=full_name, specialization=specialization, phone=phone, working_hours=working_hours,
            bio=bio, photo=photo or None, experience_years=experience_years)
        user = User.objects.create_user(username=email, email=email, password=password)
        Profile.objects.create(user=user, role="trainer", trainer=trainer)
        return Response(TrainerSerializer(trainer).data, status=201)


class AdminTimeOffListView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        qs = TrainerLeave.objects.select_related("trainer")
        status_filter = request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        return Response(AdminTimeOffSerializer(qs, many=True).data)


class AdminTimeOffDecisionView(APIView):
    permission_classes = [IsAdminRole]

    def patch(self, request, time_off_id):
        request_obj = get_object_or_404(TrainerLeave, pk=time_off_id)
        new_status = request.data.get("status")
        if new_status not in ("approved", "declined", "pending"):
            return error("invalid_data", "Status must be approved, declined or pending.", 422)
        request_obj.status = new_status
        request_obj.save(update_fields=["status"])
        return Response(AdminTimeOffSerializer(request_obj).data)


def busiest(year, month):
    """SQL idea from Task 9: confirmed bookings per trainer in one month."""
    start = datetime(year, month, 1)
    end = datetime(year + (month == 12), month % 12 + 1, 1)
    rows = (Booking.objects.filter(status="Confirmed", session_start__gte=start, session_start__lt=end)
            .values("trainer_id", "trainer__full_name").annotate(total_bookings=Count("booking_id"))
            .order_by("-total_bookings"))
    return [{"trainer_id": r["trainer_id"], "trainer_name": r["trainer__full_name"],
             "total_bookings": r["total_bookings"]} for r in rows]


class AdminBusiestView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        now = timezone.now()
        try:
            year, month = int(request.query_params.get("year", now.year)), int(request.query_params.get("month", now.month))
            return Response(busiest(year, month))
        except ValueError:
            return error("invalid_data", "year and month must be numbers.", 422)


class AdminSummaryView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        now = timezone.now()
        today = Booking.objects.filter(session_start__date=now.date()).exclude(status="Cancelled").count()
        month_qs = Booking.objects.filter(session_start__year=now.year, session_start__month=now.month)
        total, cancelled = month_qs.count(), month_qs.filter(status="Cancelled").count()
        revenue = Payment.objects.filter(payment_status="Paid", booking__session_start__year=now.year,
                                         booking__session_start__month=now.month).aggregate(s=Sum("amount_kzt"))["s"] or 0
        return Response({"bookings_today": today, "active_members": Member.objects.filter(membership_status="Active").count(),
                         "revenue_month_kzt": float(revenue),
                         "cancellation_rate": round(cancelled / total * 100, 1) if total else 0,
                         "busiest_trainers": busiest(now.year, now.month)})


class NotificationListView(APIView):
    permission_classes = [IsMemberRole]
    def get(self, request):
        member = request.user.profile.member
        services.create_upcoming_reminders(member)
        qs = Notification.objects.filter(member=member)
        return Response({'notifications': NotificationSerializer(qs[:100], many=True).data,
                         'unread_count': qs.filter(is_read=False).count()})


class NotificationReadView(APIView):
    permission_classes = [IsMemberRole]
    def post(self, request):
        qs = Notification.objects.filter(member=request.user.profile.member, is_read=False)
        notification_id = request.data.get('id')
        if notification_id is not None:
            if not str(notification_id).isdigit():
                return error('invalid_id', 'Notification id must be an integer.', 422)
            qs = qs.filter(pk=notification_id)
            if not Notification.objects.filter(member=request.user.profile.member, pk=notification_id).exists():
                return error('not_found', 'Notification not found.', 404)
        count = qs.update(is_read=True)
        return Response({'marked_read': count, 'unread_count': Notification.objects.filter(
            member=request.user.profile.member, is_read=False).count()})


class AIChatView(APIView):
    permission_classes = [IsMemberRole]

    def post(self, request):
        if not isinstance(request.data, dict):
            return error('invalid_request', 'Expected a JSON object.', 422)
        message = request.data.get('message', '')
        if not isinstance(message, str) or not message.strip() or len(message) > 2000:
            return error('invalid_message', 'Message length must be 1–2000 characters.', 422)
        history = request.data.get('history', [])
        lang = request.data.get('lang', 'en')
        try:
            result = ai_coach.chat(
                message, member=request.user.profile.member,
                lang=lang, history=history,
            )
        except ValueError as exc:
            return error('invalid_history', str(exc), 422)
        return Response(result)


class BookingReviewView(APIView):
    permission_classes = [IsMemberRole]
    def post(self, request, booking_id):
        booking = get_object_or_404(Booking, pk=booking_id)
        if booking.member_id != request.user.profile.member_id:
            return error('forbidden', 'This is not your booking.', 403)
        try:
            services.create_review(booking, request.data.get('rating'), request.data.get('comment'))
        except services.BookingError as e:
            return Response(e.payload(), status=e.http_status)
        return Response(BookingSerializer(booking).data, status=201)


class MyStatsView(APIView):
    permission_classes = [IsMemberRole]
    def get(self, request):
        return Response(services.member_stats(request.user.profile.member))


def wallet_payload(member):
    member.refresh_from_db()
    return {'balance_kzt': float(member.balance_kzt), 'subscription_until': member.subscription_until,
            'has_subscription': member.has_subscription(),
            'plans': [{'key': k, 'name': v['name'], 'days': v['days'], 'price_kzt': float(v['price'])}
                      for k, v in services.PLANS.items()],
            'session_price_kzt': float(services.SESSION_PRICE),
            'transactions': TransactionSerializer(member.transactions.all()[:30], many=True).data}


class WalletView(APIView):
    permission_classes = [IsMemberRole]
    def get(self, request):
        return Response(wallet_payload(request.user.profile.member))


class WalletTopUpView(APIView):
    permission_classes = [IsMemberRole]
    def post(self, request):
        try:
            services.top_up(request.user.profile.member, request.data.get('amount'),
                            str(request.data.get('payment_method', 'Card'))[:20])
        except services.BookingError as e:
            return Response(e.payload(), status=e.http_status)
        return Response(wallet_payload(request.user.profile.member), status=201)


class WalletSubscribeView(APIView):
    permission_classes = [IsMemberRole]
    def post(self, request):
        try:
            services.buy_subscription(request.user.profile.member, request.data.get('plan'))
        except services.BookingError as e:
            return Response(e.payload(), status=e.http_status)
        return Response(wallet_payload(request.user.profile.member), status=201)


class ProfileView(APIView):
    permission_classes = [IsMemberRole]
    def get(self, request):
        return Response(MemberSerializer(request.user.profile.member).data)
    def patch(self, request):
        from django.db import transaction
        member = request.user.profile.member
        updates = {}
        for key, max_len in (('full_name', 100), ('phone', 20)):
            if key in request.data:
                value = str(request.data[key]).strip()
                if not value or len(value) > max_len:
                    return error('invalid_data', f'Invalid {key}.', 422)
                updates[key] = value
        if 'email' in request.data:
            email = str(request.data['email']).strip().lower()
            if '@' not in email or User.objects.exclude(pk=request.user.pk).filter(username=email).exists():
                return error('invalid_email', 'Email invalid or already registered.', 422)
            updates['email'] = email
        with transaction.atomic():
            for key, value in updates.items():
                setattr(member, key, value)
            if updates:
                member.save(update_fields=list(updates))
            if 'email' in updates:
                request.user.username = updates['email']
                request.user.email = updates['email']
                request.user.save(update_fields=['username', 'email'])
        return Response(MemberSerializer(member).data)


class ChangePasswordView(APIView):
    # Any authenticated account may update its own password; strong validator still applies.
    permission_classes = [IsAuthenticated]
    def post(self, request):
        old = request.data.get('old_password', '')
        new = request.data.get('new_password', '')
        confirm = request.data.get('new_password_confirm', '')
        if not request.user.check_password(old):
            return error('invalid_password', 'Current password is incorrect.', 400)
        if not isinstance(new, str) or new != confirm:
            return error('invalid_password', 'Password confirmation does not match.', 400)
        try:
            validate_password(new, user=request.user)
        except DjangoValidationError as exc:
            return error('weak_password', exc.messages[0], 422)
        request.user.set_password(new)
        request.user.save(update_fields=['password'])
        return Response({'message': 'Password updated successfully.'})


class MyTrainerProfileView(APIView):
    permission_classes = [IsTrainerRole]

    def get(self, request):
        trainer = Trainer.objects.prefetch_related('certificates', 'reviews').annotate(
            avg_rating=Avg('reviews__rating'), reviews_count=Count('reviews')).get(pk=request.user.profile.trainer_id)
        return Response(TrainerSerializer(trainer).data)

    def patch(self, request):
        trainer = request.user.profile.trainer
        updates = {}
        if 'working_hours' in request.data:
            value = str(request.data['working_hours']).strip()
            if not re.fullmatch(r'\d{2}:\d{2}-\d{2}:\d{2}', value):
                return error('invalid_data', 'Working hours must look like 09:00-18:00.', 422)
            updates['working_hours'] = value
        for key, max_len in (('phone', 20), ('photo', 200)):
            if key in request.data:
                value = str(request.data[key]).strip()
                if max_len and len(value) > max_len:
                    return error('invalid_data', f'Invalid {key}.', 422)
                updates[key] = value
        if 'bio' in request.data:
            updates['bio'] = str(request.data['bio']).strip()
        if 'experience_years' in request.data:
            try:
                updates['experience_years'] = max(0, int(request.data['experience_years']))
            except (TypeError, ValueError):
                return error('invalid_data', 'Experience years must be a number.', 422)
        for key, value in updates.items():
            setattr(trainer, key, value)
        if updates:
            trainer.save(update_fields=list(updates))
        return Response(TrainerSerializer(trainer).data)


class MyTrainerBookingsView(APIView):
    permission_classes = [IsTrainerRole]

    def get(self, request):
        qs = (Booking.objects.filter(trainer_id=request.user.profile.trainer_id)
              .select_related('trainer', 'member', 'payment').order_by('-session_start'))
        return Response(BookingSerializer(qs, many=True).data)


class TrainerCertificateListCreateView(APIView):
    permission_classes = [IsTrainerRole]

    def post(self, request):
        trainer = request.user.profile.trainer
        title = str(request.data.get('title', '')).strip()
        issuer = str(request.data.get('issuer', '')).strip()
        try:
            year = int(request.data.get('year'))
        except (TypeError, ValueError):
            return error('invalid_data', 'Year must be a number.', 422)
        credential_id = str(request.data.get('credential_id', '')).strip()
        if not title or not issuer:
            return error('invalid_data', 'Title and issuer are required.', 422)
        TrainerCertificate.objects.create(trainer=trainer, title=title, issuer=issuer, year=year,
                                           credential_id=credential_id, file=request.FILES.get('file'))
        return Response(CertificateSerializer(trainer.certificates.all(), many=True).data, status=201)


class TrainerCertificateDeleteView(APIView):
    permission_classes = [IsTrainerRole]

    def delete(self, request, cert_id):
        cert = get_object_or_404(TrainerCertificate, pk=cert_id, trainer_id=request.user.profile.trainer_id)
        cert.delete()
        return Response(status=204)


class TrainerAvailabilityView(APIView):
    """Lets a trainer declare the recurring weekly hours they're free to train.
    The whole week is replaced on every save, and must add up to at least
    MIN_WEEKLY_AVAILABILITY_HOURS hours or the save is rejected."""
    permission_classes = [IsTrainerRole]

    def get(self, request):
        qs = TrainerAvailability.objects.filter(trainer_id=request.user.profile.trainer_id)
        total = round(sum(a.hours() for a in qs), 2)
        return Response({'slots': AvailabilitySerializer(qs, many=True).data,
                         'total_hours': total, 'min_required_hours': MIN_WEEKLY_AVAILABILITY_HOURS})

    def put(self, request):
        raw_slots = request.data.get('slots')
        if not isinstance(raw_slots, list) or not raw_slots:
            return error('invalid_data', 'Provide a non-empty list of slots.', 422)

        parsed, total = [], 0.0
        for i, slot in enumerate(raw_slots):
            try:
                weekday = int(slot.get('weekday'))
                start = datetime.strptime(str(slot.get('start_time')), '%H:%M').time()
                end = datetime.strptime(str(slot.get('end_time')), '%H:%M').time()
            except (AttributeError, TypeError, ValueError):
                return error('invalid_data', f'Slot {i + 1}: use weekday 0-6 and HH:MM times.', 422)
            if not (0 <= weekday <= 6):
                return error('invalid_data', f'Slot {i + 1}: weekday must be between 0 (Mon) and 6 (Sun).', 422)
            if end <= start:
                return error('invalid_data', f'Slot {i + 1}: end time must be after start time.', 422)
            hours = (datetime.combine(date.today(), end) - datetime.combine(date.today(), start)).total_seconds() / 3600
            total += hours
            parsed.append((weekday, start, end))

        if total < MIN_WEEKLY_AVAILABILITY_HOURS:
            return error('insufficient_hours',
                         f'Your weekly schedule totals {round(total, 2)}h — at least {MIN_WEEKLY_AVAILABILITY_HOURS}h are required.',
                         422, total_hours=round(total, 2), min_required_hours=MIN_WEEKLY_AVAILABILITY_HOURS)

        trainer_id = request.user.profile.trainer_id
        from django.db import transaction
        with transaction.atomic():
            TrainerAvailability.objects.filter(trainer_id=trainer_id).delete()
            TrainerAvailability.objects.bulk_create([
                TrainerAvailability(trainer_id=trainer_id, weekday=w, start_time=s, end_time=e)
                for w, s, e in parsed])
        qs = TrainerAvailability.objects.filter(trainer_id=trainer_id)
        return Response({'slots': AvailabilitySerializer(qs, many=True).data,
                         'total_hours': round(total, 2), 'min_required_hours': MIN_WEEKLY_AVAILABILITY_HOURS})


class TrainerTimeOffView(APIView):
    """A trainer's own vacation / sick-leave requests, sent to the administrator."""
    permission_classes = [IsTrainerRole]

    def get(self, request):
        qs = TrainerLeave.objects.filter(trainer_id=request.user.profile.trainer_id)
        return Response(TimeOffSerializer(qs, many=True).data)

    def post(self, request):
        kind = request.data.get('kind')
        if kind not in ('vacation', 'sick'):
            return error('invalid_data', 'Kind must be "vacation" or "sick".', 422)
        try:
            date_from = datetime.strptime(str(request.data.get('date_from', '')), '%Y-%m-%d').date()
            date_to = datetime.strptime(str(request.data.get('date_to', '')), '%Y-%m-%d').date()
        except ValueError:
            return error('invalid_data', 'Use date_from/date_to=YYYY-MM-DD.', 422)
        if date_to < date_from:
            return error('invalid_data', 'date_to must not be before date_from.', 422)
        note = str(request.data.get('note', '')).strip()[:300]
        time_off = TrainerLeave.objects.create(trainer_id=request.user.profile.trainer_id, kind=kind,
                                                 date_from=date_from, date_to=date_to, note=note)
        return Response(TimeOffSerializer(time_off).data, status=201)
