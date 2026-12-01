from django.contrib import admin
from .models import Booking, Member, Payment, Profile, Trainer, TrainerAvailability, TrainerCertificate, TrainerTimeOff

for m in (Member, Trainer, Booking, Payment, Profile, TrainerCertificate, TrainerAvailability, TrainerTimeOff):
    admin.site.register(m)
