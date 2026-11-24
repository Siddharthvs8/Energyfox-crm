"""The AI Manager's "Agent Targets & Performance" board lists the sales team —
tele callers and BDEs — not every account that is not an admin."""
from decimal import Decimal

from django.test import TestCase
from django.utils import timezone

from .models import MonthlyTarget
from .test_auto_assign import mk, token_for


class AgentBoardTests(TestCase):
    def setUp(self):
        self.admin = mk('ab_admin', 'admin')
        self.caller = mk('ab_caller', 'tele_caller')
        self.bde = mk('ab_bde', 'bde')
        self.accounts = mk('ab_accounts', 'accounts_staff')
        # Everyone the board used to list beside the sales team.
        for role in ('documentation_staff', 'purchase_staff', 'project_manager', 'spectator',
                     'sales_manager', 'branch_manager', 'liasoning_officer'):
            mk(f'ab_{role}', role)
        mk('ab_caller_suspended', 'tele_caller', is_active=False)
        self.today = timezone.localdate()

    def board(self):
        r = self.client.get(f'/api/ai-manager/dashboard/?month={self.today.month}&year={self.today.year}',
                            HTTP_AUTHORIZATION=token_for(self.admin))
        self.assertEqual(r.status_code, 200, r.content[:300])
        return r.json()

    def test_the_sales_team_and_no_one_else(self):
        d = self.board()
        self.assertEqual({a['name']: a['role'] for a in d['agents']},
                         {'ab_caller': 'Tele Caller', 'ab_bde': 'BDE'})
        self.assertEqual(d['summary']['total_agents'], 2)

    def test_a_target_set_earlier_keeps_its_holder_on_the_board(self):
        MonthlyTarget.objects.create(agent=self.accounts, month=self.today.month, year=self.today.year,
                                     target_leads=5, target_amount=Decimal('100000'))
        roles = {a['name']: a['role'] for a in self.board()['agents']}
        self.assertEqual(roles, {'ab_caller': 'Tele Caller', 'ab_bde': 'BDE', 'ab_accounts': 'Accounts Staff'})
