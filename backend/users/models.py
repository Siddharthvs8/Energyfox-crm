from django.contrib.auth.models import AbstractUser
from django.db import models


class Branch(models.Model):
    """A physical/operational branch, managed from the Branches module.
    Branch managers see only their own branch's data."""
    name = models.CharField(max_length=150)
    code = models.CharField(max_length=30, blank=True, default='')

    # Office details
    manager = models.ForeignKey(
        'User', on_delete=models.SET_NULL, null=True, blank=True, related_name='managed_branches')
    location = models.CharField(max_length=200, blank=True, default='')
    address = models.TextField(blank=True, default='')
    phone = models.CharField(max_length=20, blank=True, default='')
    email = models.EmailField(blank=True, default='')

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = 'Branches'

    def __str__(self):
        return self.name


class CustomRole(models.Model):
    """A user type defined from Settings instead of in code.

    `permissions` is a list of keys from users.permission_catalog; a user on this
    role can reach exactly those modules and do exactly those things. Nothing is
    implied — an empty list is a valid (and powerless) role.
    """
    name = models.CharField(max_length=80, unique=True)
    description = models.CharField(max_length=200, blank=True, default='')
    permissions = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey('User', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        from .permission_catalog import clean_permissions
        # Never store a key we don't recognise — a stale key would look granted
        # in the UI while silently doing nothing.
        self.permissions = clean_permissions(self.permissions)
        super().save(*args, **kwargs)


class WorkspaceTeam(models.Model):
    name = models.CharField(max_length=150)
    manager = models.ForeignKey('User', on_delete=models.SET_NULL, null=True, blank=True, related_name='managed_teams')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


# ─── Roles ──────────────────────────────────────────────────────────────────────
# `role` is the single source of truth. The legacy booleans (is_staff,
# is_superuser, is_general_manager, is_manager) are kept as a denormalized cache,
# auto-maintained in User.save(), so all existing attribute checks AND ORM filters
# keep working unchanged.
ROLE_SUPERADMIN = 'superadmin'
ROLE_ADMIN = 'admin'
ROLE_COO = 'coo'
ROLE_SALES_MANAGER = 'sales_manager'
ROLE_LEADS_MANAGER = 'leads_manager'
ROLE_DOC_MANAGER = 'documentation_manager'
ROLE_DOC_STAFF = 'documentation_staff'
ROLE_ACCOUNTS_MANAGER = 'accounts_manager'
ROLE_ACCOUNTS_STAFF = 'accounts_staff'
ROLE_PURCHASE_STAFF = 'purchase_staff'
ROLE_PROJECT_MANAGER = 'project_manager'
ROLE_LIASONING_OFFICER = 'liasoning_officer'
ROLE_BRANCH_MANAGER = 'branch_manager'
ROLE_BDE = 'bde'
ROLE_TELE_CALLER = 'tele_caller'

# ── B2B (wholesale) side ──
# These people work the stock register only: no leads, no pipeline, no B2C
# modules. See User.is_b2b_only.
ROLE_STORE_MANAGER = 'store_manager'
ROLE_STORE_KEEPER = 'store_keeper'
ROLE_ACCOUNTS_B2B = 'accounts_b2b'

# Sees the whole company and changes none of it. Every module an admin can
# open, every lead, every queue — but no button inside them works. Writes are
# refused at the door by core.middleware.SpectatorReadOnlyMiddleware, so the
# role is safe by construction rather than by remembering to guard each view.
ROLE_SPECTATOR = 'spectator'

# A user type defined in Settings → Roles & Permissions rather than in code. The
# account's access comes from its CustomRole's permission list; see User.granted.
ROLE_CUSTOM = 'custom'

ROLE_CHOICES = [
    (ROLE_SUPERADMIN, 'Super Admin'),
    (ROLE_ADMIN, 'Admin'),
    (ROLE_COO, 'COO'),
    (ROLE_SALES_MANAGER, 'Sales Manager'),
    (ROLE_LEADS_MANAGER, 'Leads Manager'),
    (ROLE_DOC_MANAGER, 'Documentation Manager'),
    (ROLE_DOC_STAFF, 'Documentation Staff'),
    (ROLE_ACCOUNTS_MANAGER, 'Accounts Manager'),
    (ROLE_ACCOUNTS_STAFF, 'Accounts Staff'),
    (ROLE_PURCHASE_STAFF, 'Purchase Staff'),
    (ROLE_PROJECT_MANAGER, 'Project Manager'),
    (ROLE_LIASONING_OFFICER, 'Liasoning Officer'),
    (ROLE_BRANCH_MANAGER, 'Branch Manager'),
    (ROLE_BDE, 'BDE'),
    (ROLE_TELE_CALLER, 'Tele Caller'),
    (ROLE_STORE_MANAGER, 'Store Manager'),
    (ROLE_STORE_KEEPER, 'Store Keeper'),
    (ROLE_ACCOUNTS_B2B, 'Accounts B2B'),
    (ROLE_SPECTATOR, 'Spectator (view only)'),
    (ROLE_CUSTOM, 'Custom Role'),
]

# Roles that live entirely on the B2B side.
B2B_ONLY_ROLES = (ROLE_STORE_MANAGER, ROLE_STORE_KEEPER, ROLE_ACCOUNTS_B2B)

# The modules a sales manager opens: the sales side of the house, and none of
# the desks behind it (documentation, accounts, purchase, project, liasoning) or
# the admin screens. Keys are permission_catalog's module keys. The role keeps
# the general-manager flag for what happens *inside* these — every lead, every
# call, the whole team's numbers — but which modules it may open is answered
# from this list, the way a custom role's is from its own (see User.can).
# Tasks and Referral Rewards are everyone's; Rewards and Manager have no key and
# are granted at their own doors. Mirrored by SALES_MANAGER_HREFS in the layout.
#
# Automations is theirs because handing out leads is: its rules are how new
# leads are shared out automatically (the "AI Auto-Assign" action), and the AI
# Manager — no key, its own door (leads.access.can_run_auto_assign) — holds the
# strategy those rules follow.
SALES_MANAGER_MODULES = frozenset({
    'dashboard', 'leads', 'converted', 'closed-deals', 'calls', 'inventory',
    'leaderboard', 'company-performance', 'team', 'branches', 'automations',
})

# role -> (is_staff, is_superuser, is_general_manager, is_manager)
ROLE_BOOL_MAP = {
    ROLE_SUPERADMIN:     (True,  True,  False, False),
    ROLE_ADMIN:          (True,  False, False, False),
    ROLE_COO:            (False, False, True,  False),
    ROLE_SALES_MANAGER:  (False, False, True,  False),
    ROLE_DOC_MANAGER:    (False, False, True,  False),
    # All-False on purpose. is_general_manager would open every module in the
    # company; this role runs the lead book only, so campaigns and the Meta
    # integration are granted explicitly in core.permissions instead.
    ROLE_LEADS_MANAGER:  (False, False, False, False),
    ROLE_DOC_STAFF:      (False, False, False, False),
    # All-False on purpose. The documentation manager above carries
    # is_general_manager, which opens every module in the company; the accounts
    # manager runs accounts, so its powers are granted explicitly in access.py
    # rather than inherited from a company-wide flag.
    ROLE_ACCOUNTS_MANAGER: (False, False, False, False),
    ROLE_ACCOUNTS_STAFF: (False, False, False, False),
    ROLE_PURCHASE_STAFF: (False, False, False, False),
    ROLE_PROJECT_MANAGER: (False, False, False, False),
    ROLE_LIASONING_OFFICER: (False, False, False, False),
    ROLE_BRANCH_MANAGER: (False, False, False, True),
    ROLE_BDE:            (False, False, False, False),
    ROLE_TELE_CALLER:    (False, False, False, False),
    # All-False on purpose: is_staff / is_manager would hand these B2B roles
    # lead, team and assignment powers they have no business with.
    ROLE_STORE_MANAGER:  (False, False, False, False),
    ROLE_STORE_KEEPER:   (False, False, False, False),
    ROLE_ACCOUNTS_B2B:   (False, False, False, False),
    # All-False on purpose, and this one matters. is_staff / is_general_manager
    # would open every module — but they are also what most of the *write* gates
    # in leads.access read, so a spectator carrying either would be able to edit
    # the very records it is only meant to watch. Its visibility is granted by
    # name instead (User.sees_everything, sees_all_leads, the can_access_* gates),
    # which leaves the write gates failing closed the way they already do.
    ROLE_SPECTATOR:      (False, False, False, False),
    # A custom user type gets nothing implicitly — every door it can open is
    # listed on its CustomRole.
    ROLE_CUSTOM:         (False, False, False, False),
}


# Seniority of each role. A user may only create, edit or delete accounts that
# rank strictly *below* their own — so an admin can manage the whole company but
# cannot touch another admin or a super admin (including resetting their
# password), and only a super admin can appoint an admin.
ROLE_RANK = {
    ROLE_SUPERADMIN: 100,
    ROLE_ADMIN: 90,
    ROLE_COO: 80,
    ROLE_SALES_MANAGER: 70,
    ROLE_DOC_MANAGER: 70,
    ROLE_ACCOUNTS_MANAGER: 70,
    ROLE_LEADS_MANAGER: 70,
    ROLE_BRANCH_MANAGER: 60,
    ROLE_PROJECT_MANAGER: 40,
    ROLE_DOC_STAFF: 30,
    ROLE_ACCOUNTS_STAFF: 30,
    ROLE_PURCHASE_STAFF: 30,
    ROLE_LIASONING_OFFICER: 30,
    ROLE_BDE: 20,
    ROLE_TELE_CALLER: 20,
    ROLE_STORE_MANAGER: 60,
    ROLE_STORE_KEEPER: 30,
    ROLE_ACCOUNTS_B2B: 30,
    # Admin tier, despite holding no powers: a spectator sees the whole company,
    # so handing one out is an admin's decision. At a lower rank a branch manager
    # could mint an account with company-wide visibility from their own branch.
    ROLE_SPECTATOR: 85,
    # Staff tier: an admin can manage them, they can't manage anyone.
    ROLE_CUSTOM: 30,
}


def role_rank(role):
    """Seniority of a role; unknown/blank roles sort to the bottom."""
    return ROLE_RANK.get(role or '', 0)


def _infer_role_from_flags(*, is_superuser, is_staff, is_general_manager, is_manager):
    """Bootstrap a role for legacy rows / createsuperuser (role left blank)."""
    if is_superuser:
        return ROLE_SUPERADMIN
    if is_staff:
        return ROLE_ADMIN
    if is_general_manager:
        return ROLE_COO
    if is_manager:
        return ROLE_BRANCH_MANAGER
    return ROLE_BDE


class User(AbstractUser):
    role = models.CharField(max_length=30, choices=ROLE_CHOICES, blank=True, default='')
    is_manager = models.BooleanField(default=False)
    is_general_manager = models.BooleanField(default=False, help_text="General Manager: admin-like access except user creation")
    team = models.ForeignKey(WorkspaceTeam, on_delete=models.SET_NULL, null=True, blank=True, related_name='members')
    branch = models.ForeignKey(Branch, on_delete=models.SET_NULL, null=True, blank=True, related_name='members')

    phone = models.CharField(max_length=20, blank=True, null=True)
    voxbay_extension = models.CharField(max_length=20, blank=True, null=True)
    # Profile picture. Anyone may set their own (see UserViewSet); falls back to
    # the initial-letter avatar when empty.
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    # Only meaningful when role == ROLE_CUSTOM.
    custom_role = models.ForeignKey(CustomRole, on_delete=models.SET_NULL, null=True, blank=True,
                                    related_name='members')

    def save(self, *args, **kwargs):
        # `role` is the source of truth. Derive the cached booleans from it; if role
        # is blank (legacy / createsuperuser), infer one from the booleans first.
        if not self.role:
            self.role = _infer_role_from_flags(
                is_superuser=self.is_superuser, is_staff=self.is_staff,
                is_general_manager=self.is_general_manager, is_manager=self.is_manager,
            )
        is_staff, is_superuser, is_gm, is_mgr = ROLE_BOOL_MAP.get(self.role, (False, False, False, False))
        self.is_staff = is_staff
        self.is_superuser = is_superuser
        self.is_general_manager = is_gm
        self.is_manager = is_mgr
        super().save(*args, **kwargs)

    # ── Capability helpers (read-only; used by data-visibility + serializer output) ──
    @property
    def is_spectator(self):
        """A view-only account: reads everything, writes nothing."""
        return self.role == ROLE_SPECTATOR

    @property
    def sees_everything(self):
        """Company-wide visibility — the admin tier, plus the spectator.

        Use at read-scoping sites (which queue, whose users, which leads). Do NOT
        use it to gate a write: the spectator is in here precisely because it may
        look at everything, and the write gates must keep asking is_staff /
        is_general_manager.
        """
        return self.is_staff or self.is_general_manager or self.is_spectator

    @property
    def sees_all_leads(self):
        granted = self.can('leads.view_all')
        if granted is not None:
            return granted
        return self.sees_everything or self.role in (ROLE_DOC_STAFF, ROLE_ACCOUNTS_MANAGER, ROLE_ACCOUNTS_STAFF, ROLE_PURCHASE_STAFF, ROLE_PROJECT_MANAGER, ROLE_LIASONING_OFFICER, ROLE_LEADS_MANAGER)

    @property
    def branch_scoped(self):
        return self.role == ROLE_BRANCH_MANAGER

    # ── Custom user types ──
    @property
    def on_custom_role(self):
        """True when this account's access is driven by a CustomRole."""
        return self.role == ROLE_CUSTOM and self.custom_role_id is not None             and bool(self.custom_role and self.custom_role.is_active)

    @property
    def granted(self):
        """Permission keys this account holds, or ``None`` when it isn't on a
        custom role (i.e. the built-in role rules apply instead)."""
        if not self.on_custom_role:
            return None
        return set(self.custom_role.permissions or [])

    def can(self, key):
        """Tri-state: True/False for a custom role, ``None`` to fall through to
        the built-in role rules. Callers must distinguish None from False.

        The sales manager answers too, for modules only: its own list decides
        which ones it opens (SALES_MANAGER_MODULES), and it hands out no work
        inside the desks it has no module for. What it may do with leads falls
        through to the general-manager rules it has always had.
        """
        keys = self.granted
        if keys is not None:
            return key in keys
        if self.role == ROLE_SALES_MANAGER:
            from .permission_catalog import MODULE_KEYS
            if key in MODULE_KEYS:
                return not self.kept_out_of(key)
            if key == 'queue.assign':
                return False
        return None

    def kept_out_of(self, module):
        """True when `module` (a permission_catalog key) is not one of this
        account's role's modules.

        Only the sales manager has a fixed list among the built-in roles; for
        everyone else this is False and the rules at each door decide. Asked at
        the doors that do not consult `can`, so the list holds there too.
        """
        return self.role == ROLE_SALES_MANAGER and module not in SALES_MANAGER_MODULES

    @property
    def team_read_only(self):
        """The sales manager reads the Team module and changes nothing in it —
        no account and no team. Their own profile is still theirs to edit."""
        return self.role == ROLE_SALES_MANAGER

    @property
    def is_b2b_only(self):
        """Works the wholesale side only — the stock register, no lead pipeline."""
        return self.role in B2B_ONLY_ROLES

    # ── Account management hierarchy ──
    @property
    def rank(self):
        """This user's seniority (see ROLE_RANK)."""
        return role_rank(self.role)

    def can_manage(self, other):
        """Whether this user may edit or delete `other`'s account.

        Only accounts strictly below you in the hierarchy — so an admin cannot
        edit another admin or a super admin (which would otherwise let them reset
        that account's password and take it over). Editing your *own* profile is
        handled separately by the caller.
        """
        if other is None or not self.is_authenticated:
            return False
        # A spectator holds admin-tier rank so that only an admin may create one,
        # but rank is not permission here: it changes nothing, including its own
        # profile. Returning False keeps the Team page from offering Edit/Delete
        # buttons the API would refuse.
        if self.is_spectator:
            return False
        if self.pk == other.pk:
            return True
        if self.team_read_only:
            return False
        return self.rank > role_rank(other.role)

    def can_assign_role(self, role):
        """Whether this user may grant `role` — only roles below their own, so
        appointing an admin is a super admin's job."""
        if not role:
            return True          # no role change requested
        if self.is_spectator:
            return False
        return self.rank > role_rank(role)

    def assignable_roles(self):
        """Roles this user is allowed to grant, for the Team form's picker."""
        return [r for r, _ in ROLE_CHOICES if self.rank > role_rank(r)]

    # ── Suspension ──
    @property
    def is_suspended(self):
        """A suspended account is kept, with everything it did, but signed out
        and unable to sign back in until it is reactivated.

        It is Django's `is_active` switched off, which is what makes it hold:
        sign-in, the token check on every request and the token refresh all
        refuse an inactive account already, and every picker and round-robin
        that hands out work asks for active staff, so none reaches it.
        """
        return not self.is_active

    @property
    def can_suspend_accounts(self):
        """Suspending accounts is the super admin's power alone."""
        return self.role == ROLE_SUPERADMIN

    def can_suspend(self, other):
        """Whether this user may suspend `other`'s account, or reactivate it.

        Only accounts below them — never their own, which would leave nobody to
        let them back in, and never another super admin's, so one super admin
        cannot shut the others out.
        """
        return (self.can_suspend_accounts and other is not None
                and self.pk != other.pk and self.rank > role_rank(other.role))

    def managed_user_ids(self):
        """Ids of the people this manager oversees — members of the teams they
        head, everyone in their branch (branch managers), and themselves.

        Returns ``None`` for admins / general managers, who oversee everyone.
        Use it wherever a view scopes data to "this manager's people" so branch
        managers get their whole branch, not only formal WorkspaceTeams.
        """
        if self.sees_everything:
            return None
        ids = {self.id}
        for team in self.managed_teams.all():
            ids.update(team.members.values_list('id', flat=True))
        if self.branch_scoped and self.branch_id:
            ids.update(
                User.objects.filter(branch_id=self.branch_id).values_list('id', flat=True))
        return ids

    # Roles that own leads in the sales pipeline, so a lead can be handed to them.
    LEAD_OWNER_ROLES = (ROLE_TELE_CALLER, ROLE_BDE)

    def assignable_lead_user_ids(self):
        """Ids this user may assign a lead to, or ``None`` when unrestricted.

        Admins / GMs / managers can assign to anyone. A tele caller may hand a
        lead to their own team and to other front-line agents — teams are optional
        in this install, so team-only scoping would leave a teamless agent able to
        assign to nobody but themselves. A BDE routes nothing, so their picker is
        empty (see leads.access.can_assign_leads).
        """
        if self.is_staff or self.is_general_manager or self.is_manager:
            return None
        if self.role == ROLE_BDE:
            return set()
        ids = {self.id}
        if self.team_id:
            ids.update(User.objects.filter(team_id=self.team_id, is_active=True)
                       .values_list('id', flat=True))
        ids.update(User.objects.filter(role__in=self.LEAD_OWNER_ROLES, is_active=True)
                   .values_list('id', flat=True))
        return ids
