"""Automatic lead assignment: who runs it, which leads it hands out, and who
gets them.

The sales manager runs it as well as an admin — on/off and the strategy in the
AI Manager's Config, and "Auto-Assign" for the unassigned leads. It hands leads
to active tele callers only; it used to pick from every account that was not an
admin or a branch manager, accounts and documentation staff and the spectator
among them.
"""
from django.test import TestCase
from rest_framework_simplejwt.tokens import RefreshToken

from leads.models import Lead
from users.models import User
from .engine import assign_lead, get_or_create_config


def token_for(user):
    return f"Bearer {RefreshToken.for_user(user).access_token}"


def mk(username, role, **extra):
    u = User.objects.create_user(username=username, password='Pw@123456', first_name=username)
    u.role = role
    for field, value in extra.items():
        setattr(u, field, value)
    u.save()
    return u


def configure(enabled=True, strategy='workload_balanced'):
    config = get_or_create_config()
    config.auto_assign_enabled, config.assignment_strategy = enabled, strategy
    config.save()
    return config


class WhoGetsTheLeadsTests(TestCase):
    """The engine hands a lead to an active tele caller, and to nobody else."""

    def setUp(self):
        # Everyone the old pool took in besides the tele callers.
        for role in ('accounts_staff', 'documentation_staff', 'purchase_staff', 'project_manager',
                     'spectator', 'sales_manager', 'documentation_manager', 'liasoning_officer', 'bde'):
            mk(f'pool_{role}', role)
        self.caller_a = mk('pool_caller_a', 'tele_caller')
        self.caller_b = mk('pool_caller_b', 'tele_caller')
        mk('pool_caller_suspended', 'tele_caller', is_active=False)
        configure()

    def lead(self, i):
        return Lead.objects.create(first_name=f'Lead {i}', phone=f'98951{i:05d}')

    def test_only_active_tele_callers_get_them(self):
        callers = {self.caller_a.id, self.caller_b.id}
        for i in range(6):
            lead = self.lead(i)
            who = assign_lead(lead)
            self.assertIn(who.id, callers)
            lead.refresh_from_db()
            self.assertEqual(lead.assigned_to_id, who.id)
            # Recorded as the lead's tele caller too, as assigning it by hand does.
            self.assertEqual(lead.tele_caller_id, who.id)
            self.assertIsNotNone(lead.owner_since)

    def test_workload_balanced_shares_them_evenly(self):
        for i in range(6):
            assign_lead(self.lead(i))
        self.assertEqual(Lead.objects.filter(assigned_to=self.caller_a).count(), 3)
        self.assertEqual(Lead.objects.filter(assigned_to=self.caller_b).count(), 3)

    def test_round_robin_also_keeps_to_the_tele_callers(self):
        configure(strategy='round_robin')
        for i in range(4):
            assign_lead(self.lead(i))
        self.assertEqual(set(Lead.objects.values_list('assigned_to', flat=True)),
                         {self.caller_a.id, self.caller_b.id})

    def test_with_no_active_tele_caller_the_lead_waits(self):
        User.objects.filter(role='tele_caller').update(is_active=False)
        lead = self.lead(1)
        self.assertIsNone(assign_lead(lead))
        lead.refresh_from_db()
        self.assertIsNone(lead.assigned_to_id)

    def test_switched_off_or_manual_assigns_nothing(self):
        for enabled, strategy in ((False, 'workload_balanced'), (True, 'manual')):
            configure(enabled, strategy)
            lead = self.lead(1 if enabled else 2)
            self.assertIsNone(assign_lead(lead))


class RunningItTests(TestCase):
    """"Auto-Assign" on the AI Manager, and its Config."""

    def setUp(self):
        self.caller = mk('aa_caller', 'tele_caller')
        self.sales_manager = mk('aa_sm', 'sales_manager')
        self.admin = mk('aa_admin', 'admin')
        self.coo = mk('aa_coo', 'coo')
        self.bde = mk('aa_bde', 'bde')
        configure()
        self.open_lead = Lead.objects.create(first_name='Open', phone='9895200001')
        self.not_for_handing_out = [
            Lead.objects.create(first_name='Trashed', phone='9895200002', is_trashed=True),
            Lead.objects.create(first_name='Archived', phone='9895200003', is_archived=True),
            Lead.objects.create(first_name='Won', phone='9895200004', status='converted'),
            Lead.objects.create(first_name='Lost', phone='9895200005', status='not_interested'),
        ]

    def send(self, user, method, path, data=None):
        return getattr(self.client, method)(path, data=data or {}, content_type='application/json',
                                            HTTP_AUTHORIZATION=token_for(user))

    def run_it(self, user):
        return self.send(user, 'post', '/api/ai-manager/auto-assign/')

    def owner(self, lead):
        lead.refresh_from_db()
        return lead.assigned_to_id

    def test_the_sales_manager_shares_out_the_open_leads(self):
        r = self.run_it(self.sales_manager)
        self.assertEqual(r.status_code, 200, r.content[:300])
        self.assertEqual((r.json()['assigned'], r.json()['message']),
                         (1, 'Assigned 1 lead to the tele callers.'))
        self.assertEqual(self.owner(self.open_lead), self.caller.id)
        # Not the trashed, archived or finished ones.
        self.assertEqual([self.owner(lead) for lead in self.not_for_handing_out], [None] * 4)

    def test_so_can_an_admin(self):
        self.assertEqual(self.run_it(self.admin).status_code, 200)
        self.assertEqual(self.owner(self.open_lead), self.caller.id)

    def test_nobody_else(self):
        for user in (self.coo, self.bde, self.caller):
            self.assertEqual(self.run_it(user).status_code, 403, user.role)
        self.assertIsNone(self.owner(self.open_lead))

    def test_switched_off_it_says_so(self):
        configure(enabled=False)
        r = self.run_it(self.sales_manager)
        self.assertEqual(r.json()['assigned'], 0)
        self.assertIn('switched off', r.json()['message'])
        self.assertIsNone(self.owner(self.open_lead))

    def test_with_no_tele_caller_it_says_so(self):
        self.caller.is_active = False
        self.caller.save()
        r = self.run_it(self.sales_manager)
        self.assertEqual(r.json()['assigned'], 0)
        self.assertIn('no active tele caller', r.json()['message'])

    def test_the_sales_manager_sets_the_switch_and_the_strategy_only(self):
        before = get_or_create_config()
        r = self.send(self.sales_manager, 'put', '/api/ai-manager/config/', {
            'assignment_strategy': 'round_robin', 'auto_assign_enabled': False,
            # The rest of the record is an admin's; sent along, it is not taken.
            'reminder_hour': 18, 'meeting_enabled': not before.meeting_enabled, 'meeting_language': 'ml-IN'})
        self.assertEqual(r.status_code, 200, r.content[:300])
        after = get_or_create_config()
        self.assertEqual((after.assignment_strategy, after.auto_assign_enabled), ('round_robin', False))
        self.assertEqual((after.reminder_hour, after.meeting_enabled, after.meeting_language),
                         (before.reminder_hour, before.meeting_enabled, before.meeting_language))

    def test_an_admin_sets_the_rest(self):
        r = self.send(self.admin, 'put', '/api/ai-manager/config/', {'reminder_hour': 18})
        self.assertEqual(r.status_code, 200, r.content[:300])
        self.assertEqual(get_or_create_config().reminder_hour, 18)

    def test_nobody_else_changes_it(self):
        for user in (self.coo, self.caller):
            r = self.send(user, 'put', '/api/ai-manager/config/', {'assignment_strategy': 'manual'})
            self.assertEqual(r.status_code, 403, user.role)
        self.assertEqual(get_or_create_config().assignment_strategy, 'workload_balanced')
