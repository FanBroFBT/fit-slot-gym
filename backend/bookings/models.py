from datetime import date, datetime, time
from django.contrib.auth.models import User
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone
from .clock import now_local


def next_id(model, prefix, width, start):
    last = model.objects.order_by('-pk').first()
    number = int(last.pk.split('-')[1]) + 1 if last else start
    return f'{prefix}{str(number).zfill(width)}'


class News(models.Model):
    title = models.CharField(max_length=200)
    content = models.TextField()
    image_url = models.URLField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return self.title


class Member(models.Model):
    STATUSES = [('Active', 'Active'), ('Frozen', 'Frozen'), ('Expired', 'Expired')]
    member_id = models.CharField(max_length=10, primary_key=True, blank=True, validators=[RegexValidator(r'^M-\d{4}$')])
    full_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    email = models.EmailField(unique=True, blank=True, null=True)
    membership_status = models.CharField(max_length=10, choices=STATUSES, default='Active')
    membership_end_date = models.DateField(null=True, blank=True)
    balance_kzt = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    subscription_until = models.DateField(null=True, blank=True)

    def has_subscription(self, on=None):
        return bool(self.subscription_until and self.subscription_until >= (on or now_local().date()))

    def save(self, *args, **kwargs):
        if not self.member_id:
            self.member_id = next_id(Member, 'M-', 4, 1001)
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.member_id} {self.full_name}'


class Trainer(models.Model):
    trainer_id = models.CharField(max_length=10, primary_key=True, blank=True, validators=[RegexValidator(r'^T-\d{2}$')])
    full_name = models.CharField(max_length=100)
    photo = models.URLField(blank=True, null=True)
    specialization = models.CharField(max_length=50)
    phone = models.CharField(max_length=20, blank=True)
    working_hours = models.CharField(max_length=11, default='07:00-22:00', validators=[RegexValidator(r'^\d{2}:\d{2}-\d{2}:\d{2}$')])
    bio = models.TextField(blank=True)
    experience_years = models.PositiveSmallIntegerField(default=0)

    def save(self, *args, **kwargs):
        if not self.trainer_id:
            self.trainer_id = next_id(Trainer, 'T-', 2, 1)
        super().save(*args, **kwargs)

    def hours(self):
        a, b = self.working_hours.split('-')
        return time.fromisoformat(a), time.fromisoformat(b)

    def __str__(self):
        return f'{self.trainer_id} {self.full_name}'


class TrainerCertificate(models.Model):
    trainer = models.ForeignKey(Trainer, on_delete=models.CASCADE, related_name='certificates')
    title = models.CharField(max_length=150)
    issuer = models.CharField(max_length=150)
    year = models.PositiveSmallIntegerField()
    credential_id = models.CharField(max_length=100, blank=True)
    file = models.FileField(upload_to='certificates/', blank=True, null=True)
    class Meta:
        ordering = ['-year', 'title']


class TrainerAvailability(models.Model):
    """A recurring weekly slot during which a trainer declares themselves free for sessions."""
    WEEKDAYS = [(0, 'Monday'), (1, 'Tuesday'), (2, 'Wednesday'), (3, 'Thursday'),
                (4, 'Friday'), (5, 'Saturday'), (6, 'Sunday')]
    trainer = models.ForeignKey(Trainer, on_delete=models.CASCADE, related_name='availability')
    weekday = models.PositiveSmallIntegerField(choices=WEEKDAYS)
    start_time = models.TimeField()
    end_time = models.TimeField()

    class Meta:
        ordering = ['weekday', 'start_time']

    def hours(self):
        today = date(2000, 1, 1)
        delta = datetime.combine(today, self.end_time) - datetime.combine(today, self.start_time)
        return max(0.0, delta.total_seconds() / 3600)


class TrainerLeave(models.Model):
    """A vacation/sick-leave request a trainer sends to the administrator."""
    KINDS = [('vacation', 'Vacation'), ('sick', 'Sick leave')]
    STATUSES = [('pending', 'Pending'), ('approved', 'Approved'), ('declined', 'Declined')]
    trainer = models.ForeignKey(Trainer, on_delete=models.CASCADE, related_name='time_off')
    kind = models.CharField(max_length=10, choices=KINDS)
    date_from = models.DateField()
    date_to = models.DateField()
    note = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=10, choices=STATUSES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class Booking(models.Model):
    STATUSES = [('Confirmed', 'Confirmed'), ('Cancelled', 'Cancelled'), ('Completed', 'Completed')]
    TRAINING_TYPES = [('individual', 'Individual'), ('group', 'Group')]
    booking_id = models.CharField(max_length=10, primary_key=True, blank=True, validators=[RegexValidator(r'^BK-\d{4}$')])
    member = models.ForeignKey(Member, on_delete=models.PROTECT, related_name='bookings')
    trainer = models.ForeignKey(Trainer, on_delete=models.PROTECT, related_name='bookings')
    session_start = models.DateTimeField()
    training_type = models.CharField(max_length=10, choices=TRAINING_TYPES, default='individual')
    status = models.CharField(max_length=10, choices=STATUSES, default='Confirmed')
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['trainer', 'session_start'], condition=Q(training_type='individual') & ~Q(status='Cancelled'), name='uq_individual_trainer_slot'),
            models.UniqueConstraint(fields=['member', 'session_start'], condition=~Q(status='Cancelled'), name='uq_member_slot'),
        ]

    def save(self, *args, **kwargs):
        if not self.booking_id:
            self.booking_id = next_id(Booking, 'BK-', 4, 1)
        super().save(*args, **kwargs)


class Payment(models.Model):
    STATUSES = [(s, s) for s in ['Paid', 'Failed', 'Pending', 'Refunded', 'Partially Refunded', 'Cancelled']]
    payment_id = models.CharField(max_length=10, primary_key=True, blank=True, validators=[RegexValidator(r'^P-\d{4}$')])
    booking = models.OneToOneField(Booking, on_delete=models.PROTECT, related_name='payment')
    amount_kzt = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    payment_method = models.CharField(max_length=20)
    payment_status = models.CharField(max_length=20, choices=STATUSES)
    paid_at = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.payment_id:
            self.payment_id = next_id(Payment, 'P-', 4, 1)
        super().save(*args, **kwargs)


class Profile(models.Model):
    ROLES = [('member', 'member'), ('trainer', 'trainer'), ('admin', 'admin')]
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=10, choices=ROLES, default='member')
    member = models.OneToOneField(Member, null=True, blank=True, on_delete=models.PROTECT)
    trainer = models.OneToOneField(Trainer, null=True, blank=True, on_delete=models.PROTECT, related_name='profile')


class WalletTransaction(models.Model):
    KINDS = [(s, s) for s in ['topup', 'payment', 'refund', 'subscription', 'loyalty']]
    member = models.ForeignKey(Member, on_delete=models.PROTECT, related_name='transactions')
    kind = models.CharField(max_length=15, choices=KINDS)
    amount_kzt = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.CharField(max_length=150, blank=True)
    balance_after = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(default=timezone.now)
    class Meta:
        ordering = ['-created_at', '-id']


class Review(models.Model):
    booking = models.OneToOneField(Booking, on_delete=models.CASCADE, related_name='review')
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='reviews')
    trainer = models.ForeignKey(Trainer, on_delete=models.CASCADE, related_name='reviews')
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True, max_length=1000)
    created_at = models.DateTimeField(default=timezone.now)
    class Meta:
        ordering = ['-created_at', '-id']
        constraints = [models.CheckConstraint(condition=Q(rating__gte=1, rating__lte=5), name='ck_review_rating_1_5')]


class Notification(models.Model):
    TYPES = [(s, s.title()) for s in ('booking', 'refund', 'loyalty', 'reminder', 'system')]
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=150)
    message = models.TextField()
    notif_type = models.CharField(max_length=12, choices=TYPES)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, null=True, blank=True, related_name='notifications')
    class Meta:
        ordering = ['-created_at', '-id']
        constraints = [models.UniqueConstraint(fields=['member', 'booking', 'notif_type'], condition=Q(notif_type='reminder'), name='uq_booking_reminder')]

# Week 14: trainer self-service, safe attendance, waitlist, and exercise catalog.
class TrainerTimeOff(models.Model):
    trainer = models.ForeignKey(Trainer, on_delete=models.CASCADE, related_name='days_off')
    day = models.DateField()
    reason = models.CharField(max_length=120, blank=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=['trainer', 'day'], name='uq_trainer_day_off')]


class WaitlistEntry(models.Model):
    STATUSES = [('waiting', 'Waiting'), ('notified', 'Notified'), ('cancelled', 'Cancelled')]
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='waitlist_entries')
    trainer = models.ForeignKey(Trainer, on_delete=models.CASCADE, related_name='waitlist_entries')
    session_start = models.DateTimeField()
    training_type = models.CharField(max_length=10, choices=Booking.TRAINING_TYPES)
    status = models.CharField(max_length=12, choices=STATUSES, default='waiting')
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ['created_at', 'id']
        constraints = [models.UniqueConstraint(fields=['member', 'trainer', 'session_start', 'training_type'], name='uq_waitlist_member_slot')]


class Attendance(models.Model):
    booking = models.OneToOneField(Booking, on_delete=models.CASCADE, related_name='attendance')
    checked_by = models.ForeignKey(User, on_delete=models.PROTECT)
    checked_at = models.DateTimeField(default=timezone.now)


class Exercise(models.Model):
    slug = models.SlugField(primary_key=True)
    name = models.CharField(max_length=100)
    muscle_group = models.CharField(max_length=40)
    difficulty = models.CharField(max_length=15)
    equipment = models.CharField(max_length=80, blank=True)
    instructions = models.TextField()
    duration_min = models.PositiveSmallIntegerField(default=10)


class FitnessPlan(models.Model):
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='fitness_plans')
    goal = models.CharField(max_length=15)
    days_per_week = models.PositiveSmallIntegerField(default=3)
    plan = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
