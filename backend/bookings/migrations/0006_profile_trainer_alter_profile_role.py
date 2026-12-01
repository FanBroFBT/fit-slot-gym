# GitHub main migration, preserved for existing database compatibility.
import django.db.models.deletion
from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [('bookings', '0005_week13_trainer_demo_certificates')]
    operations = [
        migrations.AddField(model_name='profile',name='trainer',field=models.OneToOneField(blank=True,null=True,on_delete=django.db.models.deletion.PROTECT,related_name='profile',to='bookings.trainer')),
        migrations.AlterField(model_name='profile',name='role',field=models.CharField(choices=[('member','member'),('trainer','trainer'),('admin','admin')],default='member',max_length=10)),
    ]
