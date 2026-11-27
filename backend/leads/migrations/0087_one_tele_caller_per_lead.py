"""A lead has one tele caller: the latest one it was given to.

The tele caller recorded on a lead used to be the first it ever had, so a lead
handed from one tele caller to another stayed with the first as well — in their
list, under their name in the Owner column, in their Assignee filter. Lead.save()
and the bulk assignments now replace it; this puts right the leads handed over
before.

Only a lead whose owner is a tele caller is touched: that owner is the latest
tele caller it was given to. A lead handed on to a BDE keeps the tele caller who
worked it, as before.
"""
from django.db import migrations
from django.db.models import F
from django.db.models.functions import Coalesce, Now


def one_tele_caller_per_lead(apps, schema_editor):
    Lead = apps.get_model('leads', 'Lead')
    (Lead.objects.filter(assigned_to__role='tele_caller')
     .exclude(tele_caller=F('assigned_to'))
     # Dated from when the owner got it, which is when they became its tele
     # caller; now, for a lead from before owners were dated.
     .update(tele_caller=F('assigned_to'),
             tele_caller_since=Coalesce(F('owner_since'), Now())))


class Migration(migrations.Migration):

    dependencies = [
        ('leads', '0086_site_visit_location'),
        # The owner's role is what tells a tele caller apart.
        ('users', '0013_alter_user_role'),
    ]

    operations = [
        migrations.RunPython(one_tele_caller_per_lead, migrations.RunPython.noop),
    ]
