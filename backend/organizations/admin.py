from django.contrib import admin
from .models import (
    Organization,
    IndividualPublisherProfile,
    OrganizationMembership,
    PublisherVerificationDecision
)

admin.site.register(Organization)
admin.site.register(IndividualPublisherProfile)
admin.site.register(OrganizationMembership)
admin.site.register(PublisherVerificationDecision)