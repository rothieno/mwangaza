from .models import Notification


def create_notification(recipient, title, message, link=""):
    """Create an in-app notification for one recipient."""
    if recipient is None:
        return None
    return Notification.objects.create(
        recipient=recipient,
        title=title[:200],
        message=message,
        link=link[:300],
    )


def notify_opportunity_publishers(opportunity, title, message, link=""):
    """Notify the individual publisher or active publishing members."""
    recipients = []
    if opportunity.publisher_user_id:
        recipients.append(opportunity.publisher_user)
    elif opportunity.organization_id:
        recipients = [
            membership.user
            for membership in opportunity.organization.memberships.filter(
                status="active",
                role__in=["owner", "editor", "publisher"],
            ).select_related("user")
        ]

    for recipient in recipients:
        create_notification(recipient, title, message, link)
