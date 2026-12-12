from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from organizations.models import Organization
from opportunities.models import Opportunity


class Command(BaseCommand):
    help = (
        "Create clearly labelled demonstration opportunities for local "
        "development and filter testing. No real vacancies are represented."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--confirm",
            action="store_true",
            help="Confirm that demo records should be added to this database.",
        )

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError(
                "Demo opportunities can only be created when DEBUG=True."
            )

        if not options["confirm"]:
            raise CommandError(
                "No records were created. Re-run with --confirm to proceed."
            )

        organization, _ = Organization.objects.get_or_create(
            name="Mwangaza Demo Listings",
            defaults={
                "organization_type": "community",
                "description": (
                    "DEMONSTRATION ACCOUNT ONLY. These sample listings are "
                    "fictional and are not real vacancies or verified offers."
                ),
                "email": "demo@mwangaza.local",
                "county": "Nairobi",
                "verification_status": "approved",
            },
        )

        today = timezone.localdate()
        demo_opportunities = [
            {
                "title": "[DEMO] Graduate Data Analyst Trainee",
                "category": "internship",
                "opportunity_type": "hybrid",
                "county": "Nairobi",
                "is_remote": False,
                "days": 30,
                "description": "Fictional sample listing for testing entry-level data analysis opportunities. This is not a real vacancy.",
                "eligibility": "Demonstration content only. No applications are being accepted.",
                "required_qualifications": "Sample requirement: basic Excel, SQL and analytical thinking.",
                "benefits": "Sample benefit: guided practice and portfolio exercises.",
            },
            {
                "title": "[DEMO] Frontend Web Development Attachment",
                "category": "attachment",
                "opportunity_type": "physical",
                "county": "Kisumu",
                "is_remote": False,
                "days": 35,
                "description": "Fictional industrial attachment listing for testing the attachment category and county filters.",
                "eligibility": "Demonstration content only. No applications are being accepted.",
                "required_qualifications": "Sample requirement: HTML, CSS, JavaScript and willingness to learn.",
                "benefits": "Sample benefit: supervised practice project.",
            },
            {
                "title": "[DEMO] Community Health Research Scholarship",
                "category": "scholarship",
                "opportunity_type": "other",
                "county": "Nakuru",
                "is_remote": False,
                "days": 45,
                "description": "Fictional scholarship listing to demonstrate education and funding opportunities.",
                "eligibility": "Demonstration content only. This is not a funded scholarship.",
                "required_qualifications": "Sample requirement: interest in community research.",
                "benefits": "Sample benefit: illustrative tuition support field for interface testing.",
            },
            {
                "title": "[DEMO] Digital Marketing Assistant",
                "category": "employment",
                "opportunity_type": "part_time",
                "county": "Mombasa",
                "is_remote": False,
                "days": 28,
                "description": "Fictional part-time role for testing employment listings and search.",
                "eligibility": "Demonstration content only. No applications are being accepted.",
                "required_qualifications": "Sample requirement: writing, social media and communication skills.",
                "benefits": "Sample benefit: practical campaign exercises.",
            },
            {
                "title": "[DEMO] Python Programming Skills Bootcamp",
                "category": "training",
                "opportunity_type": "remote",
                "county": "Nairobi",
                "is_remote": True,
                "days": 21,
                "description": "Fictional online training programme for testing remote opportunity filters.",
                "eligibility": "Demonstration content only. No real training cohort exists.",
                "required_qualifications": "Sample requirement: basic computer literacy.",
                "benefits": "Sample benefit: guided coding exercises.",
            },
            {
                "title": "[DEMO] Youth Agribusiness Starter Programme",
                "category": "entrepreneurship",
                "opportunity_type": "physical",
                "county": "Uasin Gishu",
                "is_remote": False,
                "days": 40,
                "description": "Fictional entrepreneurship programme for testing business and enterprise categories.",
                "eligibility": "Demonstration content only. No funding or business support is being offered.",
                "required_qualifications": "Sample requirement: interest in agribusiness.",
                "benefits": "Sample benefit: illustrative business planning support.",
            },
            {
                "title": "[DEMO] UI/UX Design Mentorship",
                "category": "mentorship",
                "opportunity_type": "remote",
                "county": "Kiambu",
                "is_remote": True,
                "days": 25,
                "description": "Fictional mentorship listing for testing remote mentorship opportunities.",
                "eligibility": "Demonstration content only. No mentor is currently recruiting.",
                "required_qualifications": "Sample requirement: interest in design and a willingness to build a portfolio.",
                "benefits": "Sample benefit: illustrative portfolio feedback sessions.",
            },
            {
                "title": "[DEMO] Environmental Clean-up Volunteer",
                "category": "volunteering",
                "opportunity_type": "physical",
                "county": "Kisii",
                "is_remote": False,
                "days": 18,
                "description": "Fictional volunteer activity for testing volunteering and county filters.",
                "eligibility": "Demonstration content only. No event is scheduled.",
                "required_qualifications": "Sample requirement: interest in environmental conservation.",
                "benefits": "Sample benefit: community participation experience.",
            },
            {
                "title": "[DEMO] Junior Cybersecurity Support Trainee",
                "category": "internship",
                "opportunity_type": "full_time",
                "county": "Machakos",
                "is_remote": False,
                "days": 32,
                "description": "Fictional cybersecurity trainee listing for testing internship and full-time filters.",
                "eligibility": "Demonstration content only. No applications are being accepted.",
                "required_qualifications": "Sample requirement: networking fundamentals and attention to detail.",
                "benefits": "Sample benefit: simulated security lab exercises.",
            },
            {
                "title": "[DEMO] Online Customer Support Assistant",
                "category": "employment",
                "opportunity_type": "remote",
                "county": "Nyeri",
                "is_remote": True,
                "days": 26,
                "description": "Fictional remote role for testing remote employment listings.",
                "eligibility": "Demonstration content only. This is not an active job opening.",
                "required_qualifications": "Sample requirement: communication skills and reliable internet access.",
                "benefits": "Sample benefit: illustrative remote-work experience.",
            },
        ]

        created = 0
        existing = 0

        for item in demo_opportunities:
            days = item.pop("days")
            _, was_created = Opportunity.objects.get_or_create(
                title=item["title"],
                organization=organization,
                defaults={
                    **item,
                    "publisher_user": None,
                    "deadline": today + timedelta(days=days),
                    "status": "approved",
                    "contact_email": "",
                    "contact_phone": "",
                    "application_url": "",
                },
            )
            if was_created:
                created += 1
            else:
                existing += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Demo opportunities complete: {created} created, "
                f"{existing} already existed. All are labelled [DEMO]."
            )
        )
