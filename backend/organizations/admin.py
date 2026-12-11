from django.contrib import admin
from .models import (
    Organization,
    IndividualPublisherProfile,
    OrganizationMembership
)

admin.site.register(Organization)
admin.site.register(IndividualPublisherProfile)
admin.site.register(OrganizationMembership)