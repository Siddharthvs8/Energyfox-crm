"""Who may use Automations through the API: the people the sidebar shows it to.

It answered anyone signed in, so a BDE or a tele caller could create, switch,
run or delete a rule with no Automations in their sidebar at all.
"""
from django.test import TestCase
from rest_framework_simplejwt.tokens import RefreshToken

from users.models import CustomRole, User
from .models import AutomationRule


def token_for(user):
    return f"Bearer {RefreshToken.for_user(user).access_token}"


def mk(username, role, **extra):
    u = User.objects.create_user(username=username, password='Pw@123456', first_name=username)
    u.role = role
    for field, value in extra.items():
        setattr(u, field, value)
    u.save()
    return u


RULE = {'name': 'Round-robin new leads', 'trigger_event': 'lead_created', 'condition_logic': 'all',
        'conditions': [], 'actions': [{'type': 'ai_auto_assign', 'params': {}}]}


class AutomationsAccessTests(TestCase):
    def setUp(self):
        self.rule = AutomationRule.objects.create(name='Existing', trigger_event='lead_created', actions=[])

    def call(self, user, method='get', path='', data=None):
        url = f'/api/automations/{path}'
        auth = {'HTTP_AUTHORIZATION': token_for(user)}
        if data is not None:
            return getattr(self.client, method)(url, data=data, content_type='application/json', **auth)
        return getattr(self.client, method)(url, **auth)

    def test_the_floor_is_refused(self):
        for role in ('bde', 'tele_caller', 'accounts_staff', 'documentation_staff',
                     'branch_manager', 'leads_manager'):
            u = mk(f'au_{role}', role)
            self.assertEqual(self.call(u).status_code, 403, role)
            self.assertEqual(self.call(u, 'post', '', RULE).status_code, 403, role)
            self.assertEqual(self.call(u, 'post', f'{self.rule.id}/toggle/').status_code, 403, role)
            self.assertEqual(self.call(u, 'post', f'{self.rule.id}/bulk_run/').status_code, 403, role)
            self.assertEqual(self.call(u, 'delete', f'{self.rule.id}/').status_code, 403, role)
        rule = AutomationRule.objects.get(pk=self.rule.pk)
        self.assertTrue(rule.is_active)
        self.assertEqual(AutomationRule.objects.count(), 1)

    def test_admins_general_managers_and_the_sales_manager(self):
        for role in ('superadmin', 'admin', 'coo', 'sales_manager'):
            u = mk(f'au_{role}', role)
            self.assertEqual(self.call(u).status_code, 200, role)
            r = self.call(u, 'post', '', {**RULE, 'name': f'{role} rule'})
            self.assertEqual(r.status_code, 201, (role, r.content[:200]))
            self.assertEqual(self.call(u, 'post', f'{r.json()["id"]}/toggle/').status_code, 200, role)

    def test_the_spectator_reads_only(self):
        u = mk('au_spec', 'spectator')
        self.assertEqual(self.call(u).status_code, 200)
        self.assertEqual(self.call(u, 'post', '', RULE).status_code, 403)
        self.assertEqual(AutomationRule.objects.count(), 1)

    def test_a_custom_role_goes_by_its_own_list(self):
        with_it = CustomRole.objects.create(name='Ops with automations', permissions=['automations'])
        without = CustomRole.objects.create(name='Ops without', permissions=['leads'])
        self.assertEqual(self.call(mk('au_custom_a', 'custom', custom_role=with_it)).status_code, 200)
        self.assertEqual(self.call(mk('au_custom_b', 'custom', custom_role=without)).status_code, 403)
