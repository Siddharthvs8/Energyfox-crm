"""Conditions on a field with a fixed set of values offer them as a dropdown.

Source most of all: leads store a code ("meta_ads"), so a label typed by hand
("Meta Ads") never matched anything. The builder now lists the codes, named.
"""
from django.test import TestCase
from rest_framework_simplejwt.tokens import RefreshToken

from leads.models import Lead
from users.models import User
from .engine import _check_condition
from .models import AutomationRule


def token_for(user):
    return f"Bearer {RefreshToken.for_user(user).access_token}"


class ConditionOptionTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(username='co_admin', password='Pw@123456')
        self.admin.role = 'admin'
        self.admin.save()

    def fields(self):
        r = self.client.get('/api/automations/metadata_options/', HTTP_AUTHORIZATION=token_for(self.admin))
        self.assertEqual(r.status_code, 200, r.content[:300])
        return {f['value']: f for f in r.json()['condition_fields']}

    def test_source_is_a_dropdown_of_the_sources_the_app_writes(self):
        source = self.fields()['source']
        self.assertEqual(source['type'], 'select')
        self.assertEqual(source['options'][:5], [
            {'value': 'meta_ads', 'label': 'Meta Ads'}, {'value': 'manual', 'label': 'Manual'},
            {'value': 'website', 'label': 'Website'}, {'value': 'referral', 'label': 'Referral'},
            {'value': 'linkedin', 'label': 'LinkedIn'}])
        codes = [o['value'] for o in source['options']]
        for code in ('inbound_call', 'voxbay', 'exotel'):
            self.assertIn(code, codes)

    def test_it_also_lists_any_other_source_already_on_a_lead(self):
        # An imported sheet keeps a source it has no alias for, spelt as typed.
        Lead.objects.create(first_name='G', phone='9846300001', source='Google Ads')
        Lead.objects.create(first_name='G', phone='9846300011', source='Google Ads')
        Lead.objects.create(first_name='H', phone='9846300002', source='google ads')
        Lead.objects.create(first_name='B', phone='9846300012', source='Brochure')
        # A case variant of a known code is the same source to the engine.
        Lead.objects.create(first_name='M', phone='9846300003', source='Manual')
        Lead.objects.create(first_name='E', phone='9846300004', source='')
        options = self.fields()['source']['options']
        codes = [o['value'] for o in options]
        # One option per source whatever the case, spelt the way most leads spell it.
        self.assertEqual([c for c in codes if c.lower() == 'google ads'], ['Google Ads'])
        self.assertEqual([c for c in codes if c.lower() == 'manual'], ['manual'])
        self.assertNotIn('', codes)
        # The others follow the known ones, in alphabetical order.
        self.assertEqual(options[-2:], [{'value': 'Brochure', 'label': 'Brochure'},
                                        {'value': 'Google Ads', 'label': 'Google Ads'}])

    def test_a_rule_on_a_picked_source_matches(self):
        AutomationRule.objects.create(
            name='Meta leads', trigger_event='lead_created', condition_logic='all',
            conditions=[{'field': 'source', 'operator': 'equals', 'value': 'meta_ads'}],
            actions=[{'type': 'add_note', 'params': {'note': 'Meta rule ran'}}])

        def create(phone, source):
            r = self.client.post('/api/leads/', {'first_name': 'New', 'phone': phone, 'status': 'new',
                                                 'source': source},
                                 content_type='application/json', HTTP_AUTHORIZATION=token_for(self.admin))
            self.assertEqual(r.status_code, 201, r.content[:300])
            return Lead.objects.get(pk=r.json()['id'])

        self.assertIn('Meta rule ran', create('9846300005', 'meta_ads').notes or '')
        self.assertNotIn('Meta rule ran', create('9846300006', 'website').notes or '')

    def test_the_pipeline_flags_offer_true_and_false(self):
        fields = self.fields()
        for name in ('is_lost', 'pushed_to_documentation', 'pushed_to_purchase',
                     'pushed_to_doc_stage2', 'pushed_to_warranty', 'pushed_to_liasoning'):
            self.assertEqual(fields[name]['type'], 'select', name)
            self.assertEqual([o['value'] for o in fields[name]['options']], ['True', 'False'], name)
        # And what the dropdown sends is what the engine matches.
        lead = Lead.objects.create(first_name='L', phone='9846300007', is_lost=True)
        self.assertTrue(_check_condition(lead, 'is_lost', 'equals', 'True'))
        self.assertFalse(_check_condition(lead, 'is_lost', 'equals', 'False'))
        self.assertTrue(_check_condition(lead, 'pushed_to_warranty', 'equals', 'False'))
