"""The Assignee condition: a rule that runs only for leads assigned to someone
(or, with "Is Empty", for unassigned ones). It matches the lead's owner by id,
so renaming a person does not break the rules that name them."""
from django.test import TestCase
from rest_framework_simplejwt.tokens import RefreshToken

from leads.models import Lead
from users.models import User
from .engine import _check_condition
from .models import AutomationRule


def token_for(user):
    return f"Bearer {RefreshToken.for_user(user).access_token}"


def mk(username, role, **extra):
    u = User.objects.create_user(username=username, password='Pw@123456')
    u.role = role
    for field, value in extra.items():
        setattr(u, field, value)
    u.save()
    return u


class AssigneeConditionTests(TestCase):
    def setUp(self):
        self.admin = mk('ac_admin', 'admin')
        self.keziya = mk('ac_keziya', 'tele_caller', first_name='Keziya', last_name='J')
        self.sabitha = mk('ac_sabitha', 'tele_caller', first_name='Sabitha', last_name='BS')

    def test_the_builder_offers_it_with_names(self):
        mk('ac_store', 'store_keeper')
        mk('ac_gone', 'tele_caller', first_name='Gone', is_active=False)
        r = self.client.get('/api/automations/metadata_options/', HTTP_AUTHORIZATION=token_for(self.admin))
        self.assertEqual(r.status_code, 200, r.content[:300])
        field = next(f for f in r.json()['condition_fields'] if f['value'] == 'assigned_to')
        self.assertEqual((field['label'], field['type'], field['condition_only']), ('Assignee', 'select', True))
        labels = {o['value']: o['label'] for o in field['options']}
        self.assertEqual(labels[str(self.keziya.id)], 'Keziya J · Tele Caller')
        self.assertTrue(any(label.startswith('Gone · Tele Caller (suspended)') for label in labels.values()))
        # B2B staff never own leads.
        self.assertFalse(any('Store Keeper' in label for label in labels.values()))

    def test_it_matches_the_owner_by_id(self):
        lead = Lead.objects.create(first_name='A', phone='9846200001', assigned_to=self.keziya)
        self.assertTrue(_check_condition(lead, 'assigned_to', 'equals', str(self.keziya.id)))
        self.assertFalse(_check_condition(lead, 'assigned_to', 'equals', str(self.sabitha.id)))
        self.assertTrue(_check_condition(lead, 'assigned_to', 'not_equals', str(self.sabitha.id)))
        self.assertTrue(_check_condition(lead, 'assigned_to', 'is_not_empty', ''))
        # Renamed, still the same person.
        self.keziya.first_name = 'Keziya Joseph'
        self.keziya.save()
        lead.refresh_from_db()
        self.assertTrue(_check_condition(lead, 'assigned_to', 'equals', str(self.keziya.id)))

    def test_is_empty_matches_an_unassigned_lead(self):
        lead = Lead.objects.create(first_name='U', phone='9846200002')
        self.assertTrue(_check_condition(lead, 'assigned_to', 'is_empty', ''))
        self.assertFalse(_check_condition(lead, 'assigned_to', 'equals', str(self.keziya.id)))

    def test_a_rule_runs_only_for_that_assignees_leads(self):
        AutomationRule.objects.create(
            name="Keziya's new leads", trigger_event='lead_created', condition_logic='all',
            conditions=[{'field': 'assigned_to', 'operator': 'equals', 'value': str(self.keziya.id)}],
            actions=[{'type': 'add_note', 'params': {'note': 'Keziya rule ran'}}])

        def create(phone, owner):
            r = self.client.post('/api/leads/', {'first_name': 'New', 'phone': phone, 'assigned_to': owner.id,
                                                 'status': 'new', 'source': 'manual'},
                                 content_type='application/json', HTTP_AUTHORIZATION=token_for(self.admin))
            self.assertEqual(r.status_code, 201, r.content[:300])
            return Lead.objects.get(pk=r.json()['id'])

        self.assertIn('Keziya rule ran', create('9846200003', self.keziya).notes or '')
        self.assertNotIn('Keziya rule ran', create('9846200004', self.sabitha).notes or '')
