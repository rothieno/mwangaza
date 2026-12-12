from django.contrib import admin
from .models import Opportunity, OpportunityModerationDecision


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):

    list_display = (
        'title',
        'category',
        'county',
        'status',
        'deadline',
        'created_at',
    )

    list_filter = (
        'category',
        'status',
        'county',
        'is_remote',
    )

    search_fields = (
        'title',
        'description',
        'county',
    )

    list_editable = ('status',)


admin.site.register(OpportunityModerationDecision)