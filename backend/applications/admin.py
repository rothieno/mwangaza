
from django.contrib import admin
from .models import Application, SavedOpportunity


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):

    list_display = (
        'applicant',
        'opportunity',
        'status',
        'applied_at',
    )

    list_filter = ('status', 'applied_at')

    search_fields = (
        'applicant__email',
        'opportunity__title',
    )

    list_editable = ('status',)


@admin.register(SavedOpportunity)
class SavedOpportunityAdmin(admin.ModelAdmin):

    list_display = (
        'user',
        'opportunity',
        'saved_at',
    )

    search_fields = (
        'user__email',
        'opportunity__title',
    )