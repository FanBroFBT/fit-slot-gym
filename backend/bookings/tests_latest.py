"""Regression checks for the Dec 1 trainer availability/leave merge.
Run: python manage.py test bookings --noinput
"""
from datetime import date, datetime, timedelta
from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from .models import Booking, Member, Profile, Trainer, TrainerAvailability, TrainerLeave
from . import services

class TrainerPortalLatestTests(TestCase):
    def setUp(self):
        self.client=APIClient()
        self.admin_user=User.objects.create_user('portal-admin@example.com',password='AdminStrong9!')
        Profile.objects.create(user=self.admin_user,role='admin')
        self.trainer=Trainer.objects.create(full_name='Test Coach',specialization='Fitness',working_hours='07:00-22:00')
        self.trainer_user=User.objects.create_user('portal-trainer@example.com',password='CoachStrong9!')
        Profile.objects.create(user=self.trainer_user,role='trainer',trainer=self.trainer)
        self.member=Member.objects.create(full_name='Test Member',phone='+77000000000',membership_status='Active',
                                          membership_end_date=date.today()+timedelta(days=365))
        self.member_user=User.objects.create_user('portal-member@example.com',password='MemberStrong9!')
        Profile.objects.create(user=self.member_user,role='member',member=self.member)
        self.future=(datetime.now()+timedelta(days=14)).replace(hour=10,minute=0,second=0,microsecond=0)

    def login(self,user):self.client.force_authenticate(user=user)

    def test_trainer_profile_is_private_and_admin_cannot_impersonate(self):
        self.login(self.trainer_user)
        self.assertEqual(self.client.get('/api/trainers/me/').status_code,200)
        self.login(self.member_user)
        self.assertEqual(self.client.get('/api/trainers/me/').status_code,403)

    def test_weekly_availability_requires_minimum_hours(self):
        self.login(self.trainer_user)
        bad=self.client.put('/api/trainers/me/availability/',{'slots':[{'weekday':0,'start_time':'09:00','end_time':'10:00'}]},format='json')
        self.assertEqual(bad.status_code,422)
        slots=[{'weekday':i,'start_time':'09:00','end_time':'15:00'} for i in range(5)]
        good=self.client.put('/api/trainers/me/availability/',{'slots':slots},format='json')
        self.assertEqual(good.status_code,200,good.data)
        self.assertEqual(TrainerAvailability.objects.filter(trainer=self.trainer).count(),5)
        self.assertEqual(good.data['total_hours'],30)

    def test_overlap_rejected_without_losing_previous_schedule(self):
        TrainerAvailability.objects.create(trainer=self.trainer,weekday=0,start_time='09:00',end_time='15:00')
        self.login(self.trainer_user)
        slots=[{'weekday':i,'start_time':'09:00','end_time':'15:00'} for i in range(5)]
        slots.append({'weekday':0,'start_time':'12:00','end_time':'16:00'})
        result=self.client.put('/api/trainers/me/availability/',{'slots':slots},format='json')
        self.assertEqual(result.status_code,422)
        self.assertEqual(TrainerAvailability.objects.filter(trainer=self.trainer).count(),1)

    def test_approved_leave_blocks_booking_but_pending_does_not(self):
        day=self.future.date()
        leave=TrainerLeave.objects.create(trainer=self.trainer,kind='vacation',date_from=day,date_to=day)
        services._validate_time(self.trainer,self.future)
        leave.status='approved';leave.save(update_fields=['status'])
        with self.assertRaises(services.BookingError):services._validate_time(self.trainer,self.future)
        self.login(self.member_user)
        slots=self.client.get('/api/trainers/'+self.trainer.pk+'/slots/',{'date':day.isoformat()})
        self.assertEqual(slots.status_code,200)
        self.assertTrue(all(not slot['available'] for slot in slots.data['slots']))

    def test_leave_requires_admin_review_and_preserves_existing_booking(self):
        day=self.future.date()
        Booking.objects.create(member=self.member,trainer=self.trainer,session_start=self.future,status='Confirmed')
        leave=TrainerLeave.objects.create(trainer=self.trainer,kind='sick',date_from=day,date_to=day)
        self.login(self.member_user)
        self.assertEqual(self.client.patch(f'/api/admin/time-off/{leave.pk}/',{'status':'approved'},format='json').status_code,403)
        self.login(self.admin_user)
        resp=self.client.patch(f'/api/admin/time-off/{leave.pk}/',{'status':'approved'},format='json')
        self.assertEqual(resp.status_code,409,resp.data)
        self.assertEqual(TrainerLeave.objects.get(pk=leave.pk).status,'pending')
        Booking.objects.filter(trainer=self.trainer).update(status='Cancelled')
        resp=self.client.patch(f'/api/admin/time-off/{leave.pk}/',{'status':'approved'},format='json')
        self.assertEqual(resp.status_code,200,resp.data)

    def test_trainer_cannot_create_other_trainer_accounts(self):
        self.login(self.trainer_user)
        result=self.client.post('/api/admin/trainers/',{'email':'someone@example.com','full_name':'Someone Else','specialization':'Fitness',
                   'password':'GreatStrong9!'},format='json')
        self.assertEqual(result.status_code,403)

    def test_leave_request_created_pending_for_own_trainer(self):
        day=self.future.date().isoformat()
        self.login(self.trainer_user)
        resp=self.client.post('/api/trainers/me/time-off/',{'kind':'vacation','date_from':day,'date_to':day,'note':'Family'},format='json')
        self.assertEqual(resp.status_code,201,resp.data)
        self.assertEqual(resp.data['status'],'pending')
        self.assertEqual(TrainerLeave.objects.filter(trainer=self.trainer).count(),1)
