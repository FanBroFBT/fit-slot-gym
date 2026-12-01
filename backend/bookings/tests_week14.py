"""Focused integration tests for FitSlot Week 14; run with manage.py test bookings."""
from datetime import timedelta
from unittest.mock import patch
from django.contrib.auth.models import User
from django.core import signing
from django.test import TestCase
from rest_framework.test import APIClient
from .clock import now_local
from .models import (Attendance, Booking, Exercise, Member, Notification, Profile, Trainer,
                     TrainerTimeOff, WaitlistEntry)
from . import services


class Week14ApiTests(TestCase):
    def setUp(self):
        self.t = Trainer.objects.create(full_name='Coach One', specialization='Fitness', working_hours='07:00-22:00')
        self.t2 = Trainer.objects.create(full_name='Coach Two', specialization='Strength', working_hours='07:00-22:00')
        self.member = Member.objects.create(full_name='Member One', phone='+77000000001', email='w14-1@example.com')
        self.member2 = Member.objects.create(full_name='Member Two', phone='+77000000002', email='w14-2@example.com')
        self.u = User.objects.create_user('member1@example.com', password='TestPass123!')
        self.u2 = User.objects.create_user('member2@example.com', password='TestPass123!')
        self.tu = User.objects.create_user('trainer1@example.com', password='TestPass123!')
        self.tu2 = User.objects.create_user('trainer2@example.com', password='TestPass123!')
        self.au = User.objects.create_user('adminw14@example.com', password='TestPass123!')
        Profile.objects.create(user=self.u, role='member', member=self.member)
        Profile.objects.create(user=self.u2, role='member', member=self.member2)
        Profile.objects.create(user=self.tu, role='trainer', trainer=self.t)
        Profile.objects.create(user=self.tu2, role='trainer', trainer=self.t2)
        Profile.objects.create(user=self.au, role='admin')
        self.api = APIClient()
        self.start = (now_local() + timedelta(days=2)).replace(hour=18,minute=0,second=0,microsecond=0)

    def as_user(self, user):
        self.api.force_authenticate(user=user)

    def test_exercises_seeded_and_filterable(self):
        self.as_user(self.u)
        response = self.api.get('/api/exercises/?muscle=chest')
        self.assertEqual(response.status_code, 200)
        self.assertGreaterEqual(len(response.data), 3)
        self.assertTrue(all(row['muscle_group'] == 'chest' for row in response.data))

    def test_goal_based_plan_is_saved_and_member_scoped(self):
        self.as_user(self.u)
        r = self.api.post('/api/ai/workout-plan/', {'goal':'muscle', 'days_per_week':3}, format='json')
        self.assertEqual(r.status_code, 201)
        self.assertEqual(len(r.data['plan']), 3)
        self.assertTrue(r.data['plan'][0]['exercises'])
        r = self.api.get('/api/ai/workout-plan/')
        self.assertEqual(r.data['goal'], 'muscle')
        self.as_user(self.u2)
        self.assertIsNone(self.api.get('/api/ai/workout-plan/').data['plan'])
        self.assertEqual(self.api.post('/api/ai/workout-plan/',{'goal':'bad','days_per_week':0},format='json').status_code,422)

    def test_waitlist_notification_after_cancellation_no_auto_charge(self):
        booked = Booking.objects.create(member=self.member,trainer=self.t,session_start=self.start,training_type='individual',status='Confirmed')
        self.as_user(self.u2)
        payload={'trainer_id':self.t.pk, 'session_start':self.start.strftime('%Y-%m-%d %H:%M'),'training_type':'individual'}
        r = self.api.post('/api/waitlist/',payload,format='json')
        self.assertEqual(r.status_code,201)
        self.assertEqual(self.api.post('/api/waitlist/',payload,format='json').status_code,200)
        self.as_user(self.u)
        services.cancel_booking(booked)
        entry = WaitlistEntry.objects.get(pk=r.data['id'])
        self.assertEqual(entry.status,'notified')
        self.assertTrue(Notification.objects.filter(member=self.member2, title='A training slot is available').exists())
        self.assertFalse(Booking.objects.filter(member=self.member2).exists())

    def test_trainer_role_profile_and_permissions(self):
        self.as_user(self.tu)
        r=self.api.get('/api/trainer/me/')
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.data['trainer_id'],self.t.pk)
        r=self.api.patch('/api/trainer/me/',{'bio':'Coach bio updated','phone':'+77001234567'},format='json')
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.data['bio'],'Coach bio updated')
        self.assertEqual(self.api.get('/api/waitlist/').status_code,403)
        self.as_user(self.u)
        self.assertEqual(self.api.get('/api/trainer/me/').status_code,403)

    def test_trainer_day_off_blocks_booking_and_slots(self):
        self.as_user(self.tu)
        date = self.start.date().isoformat()
        r=self.api.post('/api/trainer/days-off/',{'date':date,'reason':'Rest'},format='json')
        self.assertEqual(r.status_code,201)
        self.assertTrue(TrainerTimeOff.objects.filter(trainer=self.t).exists())
        self.as_user(self.u)
        r=self.api.get(f'/api/trainers/{self.t.pk}/slots/?date={date}')
        self.assertTrue(all(not s['available'] for s in r.data['slots']))
        r=self.api.post('/api/bookings/',{'trainer_id':self.t.pk,'session_start':self.start.strftime('%Y-%m-%d %H:%M'),
                                          'payment_method':'Card','training_type':'individual'},format='json')
        self.assertEqual(r.status_code,409)
        self.assertEqual(r.data['error'],'trainer_day_off')

    def test_qr_checkin_rejects_cross_trainer_and_replay(self):
        booking = Booking.objects.create(member=self.member,trainer=self.t,session_start=self.start,training_type='individual')
        self.as_user(self.u)
        response=self.api.get(f'/api/bookings/{booking.pk}/qr/')
        self.assertEqual(response.status_code,200)
        self.assertTrue(response.data['image'].startswith('data:image/png;base64,'))
        token=response.data['token']
        self.as_user(self.tu2)
        with patch('bookings.week14.now_local',return_value=self.start-timedelta(minutes=30)):
            self.assertEqual(self.api.post('/api/attendance/check-in/',{'token':token},format='json').status_code,403)
        self.as_user(self.tu)
        with patch('bookings.week14.now_local',return_value=self.start-timedelta(minutes=30)):
            success=self.api.post('/api/attendance/check-in/',{'token':token},format='json')
            self.assertEqual(success.status_code,201)
            self.assertEqual(self.api.post('/api/attendance/check-in/',{'token':token},format='json').status_code,409)
        self.assertEqual(Attendance.objects.filter(booking=booking).count(),1)
        self.assertEqual(self.api.post('/api/attendance/check-in/',{'token':token+'tamper'},format='json').status_code,422)

    def test_qr_pass_not_visible_to_another_member(self):
        booking=Booking.objects.create(member=self.member,trainer=self.t,session_start=self.start)
        self.as_user(self.u2)
        self.assertEqual(self.api.get(f'/api/bookings/{booking.pk}/qr/').status_code,404)

    def test_weekly_report_uses_verified_attendance(self):
        b=Booking.objects.create(member=self.member,trainer=self.t,session_start=now_local()-timedelta(days=1))
        Attendance.objects.create(booking=b,checked_by=self.tu)
        self.as_user(self.u)
        r=self.api.get('/api/ai/weekly-report/')
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.data['sessions_scheduled_in_past'],1)
        self.assertEqual(r.data['checked_in'],1)
        self.assertEqual(r.data['provider'],'local')
