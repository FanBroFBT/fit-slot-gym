from django.conf import settings
from django.db import migrations, models
from django.utils import timezone
import django.db.models.deletion


EXERCISES = [
    ('push-ups','Push-ups','chest','beginner','Bodyweight','Keep your core tight. Lower the chest with control; push up without locking elbows.',8),
    ('incline-pushups','Incline Push-ups','chest','beginner','Bench','Place hands on a stable bench, keep a straight body line and push slowly.',8),
    ('bench-press','Bench Press','chest','intermediate','Barbell','Use a spotter and light weight. Lower to mid chest with control and press up.',12),
    ('chest-fly','Chest Fly','chest','beginner','Dumbbells','With a slight elbow bend, open arms slowly and bring them together.',10),
    ('dumbbell-row','Dumbbell Row','back','beginner','Dumbbell','Support one hand on bench, pull toward hip while keeping the back neutral.',10),
    ('lat-pulldown','Lat Pulldown','back','beginner','Machine','Pull bar toward upper chest without swinging; control the return.',10),
    ('reverse-fly','Reverse Fly','back','intermediate','Dumbbells','Hinge from the hips, keep neck neutral and raise arms slightly.',8),
    ('seated-row','Seated Cable Row','back','beginner','Machine','Keep torso tall, pull elbows toward ribs, slowly release.',10),
    ('bodyweight-squat','Bodyweight Squat','legs','beginner','Bodyweight','Keep heels grounded and knees aligned with toes; sit back comfortably.',10),
    ('walking-lunge','Walking Lunge','legs','beginner','Bodyweight','Take a controlled step and lower both knees without bouncing.',10),
    ('glute-bridge','Glute Bridge','legs','beginner','Mat','Lie on back, bend knees and lift hips while squeezing glutes.',8),
    ('calf-raises','Calf Raises','legs','beginner','Bodyweight','Stand tall, rise onto toes and lower slowly.',6),
    ('shoulder-press','Shoulder Press','shoulders','intermediate','Dumbbells','Brace core and press weights overhead without leaning backward.',10),
    ('lateral-raises','Lateral Raises','shoulders','beginner','Dumbbells','Lift light weights to shoulder height with soft elbows.',8),
    ('front-raises','Front Raises','shoulders','beginner','Dumbbells','Lift one arm at a time to shoulder height without swinging.',8),
    ('plank','Forearm Plank','core','beginner','Mat','Support body on elbows and toes, breathe steadily and hold with neutral spine.',5),
    ('dead-bug','Dead Bug','core','beginner','Mat','Keep lower back gently down as opposite arm and leg extend.',8),
    ('bird-dog','Bird Dog','core','beginner','Mat','On hands and knees, extend opposite arm and leg while hips stay level.',8),
    ('brisk-walking','Brisk Walking','cardio','beginner','None','Walk at a comfortable pace where you can still speak in short sentences.',15),
    ('step-ups','Step-ups','cardio','beginner','Stable step','Step on a stable platform with control and switch legs.',10),
    ('jumping-jacks','Low Impact Jacks','cardio','beginner','None','Step legs out one at a time while raising your arms, no jumping needed.',6),
    ('full-body-mobility','Full Body Mobility','full body','beginner','Mat','Move gently through shoulder, hip and ankle ranges; never force a stretch.',10),
    ('farmers-carry','Farmers Carry','full body','intermediate','Dumbbells','Walk with light weights at sides and tall neutral posture.',8),
    ('chair-squat','Chair Squat','full body','beginner','Chair','Sit back onto a stable chair and stand up slowly without momentum.',8),
]


def seed_exercises(apps, schema_editor):
    Exercise = apps.get_model('bookings', 'Exercise')
    for slug,name,muscle,level,equipment,instructions,minutes in EXERCISES:
        Exercise.objects.update_or_create(slug=slug, defaults={
            'name':name,'muscle_group':muscle,'difficulty':level,
            'equipment':equipment,'instructions':instructions,'duration_min':minutes})


class Migration(migrations.Migration):
    dependencies = [('bookings', '0007_trainercertificate_file'), migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(name='Exercise',fields=[
            ('slug',models.SlugField(primary_key=True,serialize=False)),('name',models.CharField(max_length=100)),
            ('muscle_group',models.CharField(max_length=40)),('difficulty',models.CharField(max_length=15)),
            ('equipment',models.CharField(max_length=80,blank=True)),('instructions',models.TextField()),
            ('duration_min',models.PositiveSmallIntegerField(default=10))]),
        migrations.CreateModel(name='FitnessPlan',fields=[
            ('id',models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name='ID')),
            ('goal',models.CharField(max_length=15)),('days_per_week',models.PositiveSmallIntegerField(default=3)),
            ('plan',models.JSONField(default=list)),('created_at',models.DateTimeField(auto_now_add=True)),
            ('member',models.ForeignKey(to='bookings.member',related_name='fitness_plans',on_delete=django.db.models.deletion.CASCADE))]),
        migrations.CreateModel(name='TrainerTimeOff', fields=[
            ('id',models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name='ID')),
            ('day',models.DateField()),('reason',models.CharField(max_length=120,blank=True)),
            ('trainer',models.ForeignKey(to='bookings.trainer',related_name='days_off',on_delete=django.db.models.deletion.CASCADE))],
            options={'constraints':[models.UniqueConstraint(fields=('trainer','day'),name='uq_trainer_day_off')]}),
        migrations.CreateModel(name='WaitlistEntry', fields=[
            ('id',models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name='ID')),
            ('session_start',models.DateTimeField()),('training_type',models.CharField(max_length=10,choices=[('individual','Individual'),('group','Group')])),
            ('status',models.CharField(max_length=12,default='waiting',choices=[('waiting','Waiting'),('notified','Notified'),('cancelled','Cancelled')])),
            ('created_at',models.DateTimeField(auto_now_add=True)),
            ('member',models.ForeignKey(to='bookings.member',related_name='waitlist_entries',on_delete=django.db.models.deletion.CASCADE)),
            ('trainer',models.ForeignKey(to='bookings.trainer',related_name='waitlist_entries',on_delete=django.db.models.deletion.CASCADE))],
            options={'ordering':['created_at','id'], 'constraints':[models.UniqueConstraint(fields=('member','trainer','session_start','training_type'),name='uq_waitlist_member_slot')]}),
        migrations.CreateModel(name='Attendance',fields=[
            ('id',models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name='ID')),
            ('checked_at',models.DateTimeField(default=timezone.now)),
            ('booking',models.OneToOneField(to='bookings.booking',related_name='attendance',on_delete=django.db.models.deletion.CASCADE)),
            ('checked_by',models.ForeignKey(to=settings.AUTH_USER_MODEL,on_delete=django.db.models.deletion.PROTECT))]),
        migrations.RunPython(seed_exercises, migrations.RunPython.noop)
    ]
