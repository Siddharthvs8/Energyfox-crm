"""A lead has one tele caller: the latest one it was given to.

Given from one tele caller to another — by the lead form, Bulk Assign, Bulk
Update or an automation — it is the new one's alone: their name in the Owner
column, their lead under the Assignee filter, and out of the first one's list.
It used to keep the first tele caller, so a lead moved from Sabitha to Keziya
still showed under Sabitha. Handed on to a BDE, it keeps its tele caller.
"""
from datetime import timedelta
from importlib import import_module

from django.apps import apps as django_apps
from django.test import TestCase
from django.utils import timezone

from .models import Lead
from .tests import mk, token_for


class OneTeleCallerTests(TestCase):
    def setUp(self):
        self.admin = mk('otc_admin', 'admin')
        self.sabitha = mk('otc_sabitha', 'tele_caller')
        self.keziya = mk('otc_keziya', 'tele_caller')
        self.bde = mk('otc_bde', 'bde')
        self.lead = Lead.objects.create(first_name='Jits', last_name='Pb', phone='9846149514',
                                        assigned_to=self.sabitha, value=0)
        self.long_ago = timezone.now() - timedelta(days=30)
        Lead.objects.filter(pk=self.lead.pk).update(tele_caller_since=self.long_ago,
                                                    owner_since=self.long_ago)

    def post(self, path, body):
        r = self.client.post(path, body, content_type='application/json',
                             HTTP_AUTHORIZATION=token_for(self.admin))
        self.assertEqual(r.status_code, 200, r.content[:300])

    def under_assignee(self, user):
        r = self.client.get(f'/api/leads/?assigned_to={user.id}', HTTP_AUTHORIZATION=token_for(self.admin))
        rows = r.json() if isinstance(r.json(), list) else r.json()['results']
        return [row['id'] for row in rows]

    def assert_keziyas(self):
        self.lead.refresh_from_db()
        self.assertEqual((self.lead.assigned_to_id, self.lead.tele_caller_id), (self.keziya.id, self.keziya.id))
        self.assertGreater(self.lead.tele_caller_since, self.long_ago)
        self.assertIn(self.lead.id, self.under_assignee(self.keziya))
        self.assertNotIn(self.lead.id, self.under_assignee(self.sabitha))

    def test_by_the_lead_form(self):
        r = self.client.patch(f'/api/leads/{self.lead.id}/', {'assigned_to': self.keziya.id},
                              content_type='application/json', HTTP_AUTHORIZATION=token_for(self.admin))
        self.assertEqual(r.status_code, 200, r.content[:300])
        self.assertEqual(r.json()['tele_caller_name'], 'otc_keziya')
        self.assert_keziyas()

    def test_by_bulk_assign(self):
        self.post('/api/leads/bulk_assign/', {'ids': [self.lead.id], 'user_id': self.keziya.id})
        self.assert_keziyas()

    def test_by_bulk_update(self):
        self.post('/api/leads/bulk_update/', {'ids': [self.lead.id], 'data': {'assigned_to_id': self.keziya.id}})
        self.assert_keziyas()

    def test_by_an_automation(self):
        from automations.engine import _action_assign_lead
        _action_assign_lead({'user_id': self.keziya.id}, Lead.objects.get(pk=self.lead.pk), {})
        self.assert_keziyas()

    def test_handed_to_a_bde_it_keeps_its_tele_caller(self):
        self.post('/api/leads/bulk_assign/', {'ids': [self.lead.id], 'user_id': self.bde.id})
        self.lead.refresh_from_db()
        self.assertEqual((self.lead.tele_caller_id, self.lead.bde_id), (self.sabitha.id, self.bde.id))
        self.assertEqual(self.lead.tele_caller_since, self.long_ago)
        self.assertIn(self.lead.id, self.under_assignee(self.sabitha))

    def test_from_a_bde_to_another_tele_caller_it_is_the_new_ones(self):
        self.post('/api/leads/bulk_assign/', {'ids': [self.lead.id], 'user_id': self.bde.id})
        self.post('/api/leads/bulk_assign/', {'ids': [self.lead.id], 'user_id': self.keziya.id})
        self.lead.refresh_from_db()
        self.assertEqual(self.lead.tele_caller_id, self.keziya.id)
        self.assertNotIn(self.lead.id, self.under_assignee(self.sabitha))

    def test_giving_it_to_its_own_tele_caller_again_keeps_their_date(self):
        self.post('/api/leads/bulk_assign/', {'ids': [self.lead.id], 'user_id': self.sabitha.id})
        self.lead.refresh_from_db()
        self.assertEqual((self.lead.tele_caller_id, self.lead.tele_caller_since), (self.sabitha.id, self.long_ago))


class PuttingRightTheLeadsHandedOverBeforeTests(TestCase):
    """Migration 0087: a lead whose owner is a tele caller gets that tele caller."""

    def setUp(self):
        self.sabitha = mk('fix_sabitha', 'tele_caller')
        self.keziya = mk('fix_keziya', 'tele_caller')
        self.bde = mk('fix_bde', 'bde')
        self.admin = mk('fix_admin', 'admin')
        self.when = timezone.now() - timedelta(days=3)

        def lead(phone, owner):
            made = Lead.objects.create(first_name='L', phone=phone, assigned_to=self.sabitha, value=0)
            # Handed over the old way: the owner moved, the tele caller stayed.
            Lead.objects.filter(pk=made.pk).update(assigned_to=owner, owner_since=self.when)
            return made

        self.moved = lead('9846100001', self.keziya)
        self.with_bde = lead('9846100002', self.bde)
        self.with_admin = lead('9846100003', self.admin)
        self.undated = lead('9846100004', self.keziya)
        Lead.objects.filter(pk=self.undated.pk).update(owner_since=None)
        self.blank = lead('9846100005', self.keziya)
        Lead.objects.filter(pk=self.blank.pk).update(tele_caller=None)

    def run_migration(self):
        module = import_module('leads.migrations.0087_one_tele_caller_per_lead')
        module.one_tele_caller_per_lead(django_apps, None)

    def test_the_latest_tele_caller_takes_over(self):
        self.run_migration()
        self.moved.refresh_from_db()
        self.assertEqual((self.moved.tele_caller_id, self.moved.tele_caller_since), (self.keziya.id, self.when))
        self.blank.refresh_from_db()
        self.assertEqual(self.blank.tele_caller_id, self.keziya.id)

    def test_an_undated_hand_over_is_dated_now(self):
        self.run_migration()
        self.undated.refresh_from_db()
        self.assertEqual(self.undated.tele_caller_id, self.keziya.id)
        self.assertGreater(self.undated.tele_caller_since, self.when)

    def test_a_lead_with_a_bde_or_anyone_else_keeps_its_tele_caller(self):
        self.run_migration()
        for lead in (self.with_bde, self.with_admin):
            lead.refresh_from_db()
            self.assertEqual(lead.tele_caller_id, self.sabitha.id)
