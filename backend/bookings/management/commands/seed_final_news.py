"""Idempotent, harmless demo News seeding for final defense."""
from django.core.management.base import BaseCommand
from bookings.models import News

DEMO_NEWS = (
    ('Strength Training Workshop', 'Join our trainers for a practical strength and recovery workshop.', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438'),
    ('Yoga and Mobility Classes', 'Morning and evening yoga sessions are available this week.', 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b'),
    ('Boxing Group Sessions', 'Meet our boxing trainers and book a group training session.', 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed'),
    ('Fitness Cardio Challenge', 'Try guided cardio training with our fitness specialists.', 'https://images.unsplash.com/photo-1538805060514-97d9cc17730c'),
    ('Trainer Booking Tips', 'Search trainers, select a free slot, and confirm your booking online.', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b'),
    ('Healthy Recovery Week', 'Learn how to plan rest days and support your workout recovery.', 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b'),
)

class Command(BaseCommand):
    help = 'Insert six demonstrational News articles without deleting existing data.'

    def handle(self, *args, **options):
        created = 0
        for title, content, image_url in DEMO_NEWS:
            _, was_created = News.objects.get_or_create(title=title, defaults={'content': content, 'image_url': image_url})
            created += int(was_created)
        self.stdout.write(self.style.SUCCESS(f'News demo: {created} new, {len(DEMO_NEWS)-created} already present.'))
