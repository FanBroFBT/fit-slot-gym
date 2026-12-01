# GitHub main migration, preserved for existing database compatibility.
from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [('bookings', '0006_profile_trainer_alter_profile_role')]
    operations = [migrations.AddField(model_name='trainercertificate',name='file',field=models.FileField(blank=True,null=True,upload_to='certificates/'))]
