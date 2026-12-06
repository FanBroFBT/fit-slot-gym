"""Final demo regression tests: 3-entity search, privacy and full admin News CRUD."""
from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.management import call_command
from rest_framework.test import APITestCase

from .models import Exercise, Member, News, Profile, Trainer


class FinalDemoFeatureTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.member = Member.objects.create(full_name='Member Test', phone='+77000000001')
        self.user = User.objects.create_user('member-demo@test.local', password='SafeTestPass!234')
        Profile.objects.create(user=self.user, member=self.member, role='member')
        self.admin = User.objects.create_user('admin-demo@test.local', password='SafeTestPass!234')
        Profile.objects.create(user=self.admin, role='admin')
        self.trainer = Trainer.objects.create(full_name='Amina Yoga', specialization='Yoga')
        self.exercise = Exercise.objects.create(slug='yoga-stretch', name='Yoga Stretch',
            muscle_group='core', difficulty='beginner', equipment='mat', instructions='Basic yoga breathing.')
        self.news = News.objects.create(title='Yoga Morning Classes', content='Morning yoga group training.')

    def test_global_search_requires_authentication(self):
        self.assertEqual(self.client.get('/api/search/', {'q': 'yoga'}).status_code, 401)

    def test_global_search_returns_three_independent_data_types(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/search/', {'q': 'yoga'})
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['total'], 3)
        self.assertEqual(response.data['trainers'][0]['trainer_id'], self.trainer.pk)
        self.assertEqual(response.data['exercises'][0]['slug'], self.exercise.pk)
        self.assertEqual(response.data['news'][0]['id'], self.news.pk)

    def test_search_is_case_insensitive_and_validates_length(self):
        self.client.force_authenticate(user=self.user)
        self.assertEqual(self.client.get('/api/search/', {'q': 'YOGA'}).data['total'], 3)
        self.assertEqual(self.client.get('/api/search/', {'q': 'x' * 81}).status_code, 422)

    def test_member_can_read_news_but_cannot_modify_it(self):
        self.client.force_authenticate(user=self.user)
        self.assertEqual(self.client.get('/api/news/').status_code, 200)
        self.assertEqual(self.client.get('/api/admin/news/').status_code, 403)
        self.assertEqual(self.client.post('/api/admin/news/', {'title': 'No', 'content': 'Not allowed'}).status_code, 403)
        self.assertEqual(self.client.patch(f'/api/admin/news/{self.news.pk}/', {'title': 'Hacked'}).status_code, 403)
        self.assertEqual(self.client.delete(f'/api/admin/news/{self.news.pk}/').status_code, 403)
        self.news.refresh_from_db()
        self.assertEqual(self.news.title, 'Yoga Morning Classes')

    def test_admin_news_create_read_update_delete(self):
        self.client.force_authenticate(user=self.admin)
        created = self.client.post('/api/admin/news/', {'title': 'New Boxing Club', 'content': 'New trainer and boxing gear.'}, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        new_id = created.data['id']
        listing = self.client.get('/api/admin/news/')
        self.assertEqual(listing.status_code, 200)
        self.assertTrue(any(article['id'] == new_id for article in listing.data))
        edited = self.client.patch(f'/api/admin/news/{new_id}/', {'title': 'Updated Boxing Club'}, format='json')
        self.assertEqual(edited.status_code, 200, edited.data)
        self.assertEqual(edited.data['title'], 'Updated Boxing Club')
        self.assertEqual(self.client.delete(f'/api/admin/news/{new_id}/').status_code, 204)
        self.assertFalse(News.objects.filter(pk=new_id).exists())

    def test_admin_validation_rejects_empty_and_bad_url(self):
        self.client.force_authenticate(user=self.admin)
        empty = self.client.post('/api/admin/news/', {'title': '', 'content': ''}, format='json')
        self.assertEqual(empty.status_code, 400)
        bad_url = self.client.post('/api/admin/news/', {'title': 'Bad', 'content': 'Valid content', 'image_url': 'javascript:bad'}, format='json')
        self.assertEqual(bad_url.status_code, 400)

    def test_seed_final_news_is_idempotent(self):
        call_command('seed_final_news', verbosity=0)
        count = News.objects.count()
        call_command('seed_final_news', verbosity=0)
        self.assertEqual(News.objects.count(), count)
        self.assertGreaterEqual(count, 6)
