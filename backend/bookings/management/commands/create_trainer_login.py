"""Provision a trainer account safely; no public self-registration as a trainer."""
from getpass import getpass
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from bookings.models import Profile, Trainer


class Command(BaseCommand):
    help = 'Create a trainer login for an existing Trainer record, prompting for password.'

    def add_arguments(self, parser):
        parser.add_argument('--trainer', required=True, help='Trainer ID, for example T-01')
        parser.add_argument('--email', required=True, help='Trainer login email')

    @transaction.atomic
    def handle(self, *args, **options):
        trainer = Trainer.objects.filter(pk=options['trainer']).first()
        if not trainer:
            raise CommandError('Trainer does not exist. Check python manage.py seed.')
        if Profile.objects.filter(trainer=trainer).exists():
            raise CommandError('This trainer already has an account.')
        email = options['email'].strip().lower()
        if '@' not in email or User.objects.filter(username=email).exists():
            raise CommandError('Email is invalid or already in use.')
        password = getpass('New trainer password: ')
        if password != getpass('Confirm trainer password: '):
            raise CommandError('Passwords did not match.')
        user = User(username=email, email=email, first_name=trainer.full_name)
        validate_password(password, user=user)
        user.set_password(password)
        user.save()
        Profile.objects.create(user=user, role='trainer', trainer=trainer)
        self.stdout.write(self.style.SUCCESS(f'Created trainer login for {trainer.trainer_id} ({email})'))
