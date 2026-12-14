from django.contrib import admin
from .models import Application, ApplicationReview, SavedOpportunity


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = (
        'applicant',
        'opportunity',
        'status',
        'reviewed_by',
        'reviewed_at',
        'applied_at',
    )
    list_filter = ('status', 'applied_at', 'reviewed_at')
    search_fields = (
        'applicant__email',
        'opportunity__title',
        'reviewed_by__email',
    )
    readonly_fields = (
        'applicant',
        'opportunity',
        'cover_letter',
        'cv',
        'supporting_document',
        'status',
        'eligibility_score',
        'skills_score',
        'motivation_score',
        'experience_score',
        'completeness_score',
        'review_notes',
        'decision_reason',
        'reviewed_by',
        'reviewed_at',
        'applied_at',
        'updated_at',
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(ApplicationReview)
class ApplicationReviewAdmin(admin.ModelAdmin):
    list_display = (
        'application',
        'reviewer',
        'status',
        'reviewed_at',
    )
    list_filter = ('status', 'reviewed_at')
    search_fields = (
        'application__applicant__email',
        'application__opportunity__title',
        'reviewer__email',
    )
    readonly_fields = (
        'application',
        'reviewer',
        'status',
        'eligibility_score',
        'skills_score',
        'motivation_score',
        'experience_score',
        'completeness_score',
        'review_notes',
        'decision_reason',
        'reviewed_at',
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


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
    readonly_fields = ('user', 'opportunity', 'saved_at')

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
