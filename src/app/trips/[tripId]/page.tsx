'use client';

import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileBarChart2,
  Lock,
  Plus,
  Receipt,
  Route as RouteIcon,
  Share2,
  Unlock,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';
import { DemoPersonaBar } from '@/components/DemoPersonaBar';
import { AddExpenseModal } from '@/components/expenses/AddExpenseModal';
import { ExpenseList } from '@/components/expenses/ExpenseList';
import { LiveBalancesBar } from '@/components/expenses/LiveBalancesBar';
import { InviteModal } from '@/components/members/InviteModal';
import { MemberList } from '@/components/members/MemberList';
import { Navbar } from '@/components/Navbar';
import { RoutePlanner } from '@/components/route/RoutePlanner';
import { SettlementDashboard } from '@/components/settlement/SettlementDashboard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateShort, formatDateTimeReadable, formatMoney } from '@/lib/format';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  getDemoPersonaId,
  getLocalActorProfile,
  getTripBundle,
  setDemoPersonaId,
  subscribeToTrip,
  updateTripStatus,
} from '@/lib/trip-store';
import type { ExpenseWithSplits, TripBundle, TripMember } from '@/lib/types';

type WorkspaceTab = 'route' | 'expenses' | 'settlement' | 'members' | 'activity';

export default function TripWorkspacePage() {
  const params = useParams<{ tripId: string }>();
  const tripId = params.tripId;

  const [bundle, setBundle] = React.useState<TripBundle | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>('route');
  const [activeMemberId, setActiveMemberId] = React.useState<string | null>(
    null
  );

  const [expenseModalOpen, setExpenseModalOpen] = React.useState(false);
  const [editingExpense, setEditingExpense] =
    React.useState<ExpenseWithSplits | null>(null);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [togglingStatus, setTogglingStatus] = React.useState(false);

  const loadBundle = React.useCallback(async () => {
    try {
      const data = await getTripBundle(tripId);
      setBundle(data);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  React.useEffect(() => {
    void loadBundle();
    const unsubscribe = subscribeToTrip(tripId, () => {
      void loadBundle();
    });
    return unsubscribe;
  }, [tripId, loadBundle]);

  // Resolve active member (Auth user -> saved persona -> local actor name -> first admin)
  React.useEffect(() => {
    if (!bundle || bundle.members.length === 0) return;

    const resolveMember = async () => {
      const savedId = getDemoPersonaId(bundle.trip.id);
      if (savedId && bundle.members.some((m) => m.id === savedId)) {
        setActiveMemberId(savedId);
        return;
      }

      const supabase = createSupabaseBrowserClient();
      if (supabase && !bundle.trip.is_demo) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const authMember = bundle.members.find((m) => m.user_id === user.id);
          if (authMember) {
            setActiveMemberId(authMember.id);
            return;
          }
        }
      }

      const profile = getLocalActorProfile();
      const byName = bundle.members.find(
        (m) =>
          m.display_name.toLowerCase() === profile.displayName.toLowerCase()
      );
      if (byName) {
        setActiveMemberId(byName.id);
        return;
      }

      const firstAdmin =
        bundle.members.find((m) => m.role === 'admin') ?? bundle.members[0];
      setActiveMemberId(firstAdmin.id);
    };

    void resolveMember();
  }, [bundle]);

  const activeMember: TripMember | null = React.useMemo(() => {
    if (!bundle || !activeMemberId) return null;
    return bundle.members.find((m) => m.id === activeMemberId) ?? null;
  }, [bundle, activeMemberId]);

  const isAdmin = activeMember?.role === 'admin';
  const actorName = activeMember?.display_name ?? 'Member';

  function handleSelectPersona(memberId: string) {
    if (!bundle) return;
    setActiveMemberId(memberId);
    setDemoPersonaId(bundle.trip.id, memberId);
    const chosen = bundle.members.find((m) => m.id === memberId);
    if (chosen) {
      toast.info(
        `Switched persona to ${chosen.display_name} (${
          chosen.role === 'admin' ? 'Trip Admin' : 'Member'
        })`
      );
    }
  }

  async function handleToggleTripStatus() {
    if (!bundle) return;
    if (!isAdmin) {
      toast.error('Only a Trip Admin can close or reopen the trip');
      return;
    }
    const nextStatus = bundle.trip.status === 'active' ? 'closed' : 'active';
    setTogglingStatus(true);
    try {
      await updateTripStatus(bundle.trip.id, nextStatus, actorName);
      toast.success(
        nextStatus === 'closed'
          ? 'Trip closed! Final settlement report ready.'
          : 'Trip reopened for edits.'
      );
      await loadBundle();
      if (nextStatus === 'closed') {
        setActiveTab('settlement');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setTogglingStatus(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </main>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="mx-auto max-w-lg px-4 py-14 text-center">
          <Card>
            <CardContent className="p-8 space-y-4">
              <h1 className="text-xl font-bold text-slate-900">
                Trip Not Found
              </h1>
              <p className="text-sm text-slate-500">
                This trip doesn&apos;t exist in your current workspace or you
                may need to join with its invite code.
              </p>
              <div className="flex justify-center gap-2">
                <Link href="/trips">
                  <Button variant="outline">My Trips</Button>
                </Link>
                <Link href="/">
                  <Button>Back Home</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const { trip, members, stops, expenses, activities } = bundle;
  const totalMinor = expenses.reduce((sum, e) => sum + e.amount_minor, 0);

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'route',
      label: 'Route & Map',
      shortLabel: 'Route',
      icon: <RouteIcon className="h-4 w-4" />,
      badge: stops.length,
    },
    {
      id: 'expenses',
      label: 'Expenses',
      shortLabel: 'Expenses',
      icon: <Receipt className="h-4 w-4" />,
      badge: expenses.length,
    },
    {
      id: 'settlement',
      label: 'Settlement & Analytics',
      shortLabel: 'Settle',
      icon: <FileBarChart2 className="h-4 w-4" />,
    },
    {
      id: 'members',
      label: 'Members',
      shortLabel: 'Members',
      icon: <Users className="h-4 w-4" />,
      badge: members.length,
    },
    {
      id: 'activity',
      label: 'Activity',
      shortLabel: 'Feed',
      icon: <Activity className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F6F4] pb-36 md:pb-24 dark:bg-[#090A0D]">
      <Navbar
        rightSlot={
          <div className="flex items-center gap-1.5">
            {trip.status === 'active' && (
              <Button
                size="sm"
                onClick={() => {
                  setEditingExpense(null);
                  setExpenseModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Add Expense</span>
                <span className="sm:hidden">Expense</span>
              </Button>
            )}
          </div>
        }
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5">
        {/* Back link */}
        <div className="no-print flex items-center justify-between gap-2">
          <Link
            href="/trips"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Trips
          </Link>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Acting as:</span>
            <Badge variant={isAdmin ? 'indigo' : 'secondary'}>
              {activeMember?.display_name ?? 'Guest'} (
              {isAdmin ? 'Admin' : 'Member'})
            </Badge>
          </div>
        </div>

        {/* Trip Header Card */}
        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  {trip.name}
                </h1>
                <Badge
                  variant={trip.status === 'closed' ? 'secondary' : 'success'}
                >
                  {trip.status === 'closed' ? (
                    <>
                      <Lock className="h-3 w-3" />
                      Closed
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3 w-3" />
                      Active
                    </>
                  )}
                </Badge>
                {trip.is_demo && <Badge variant="accent">Demo Trip</Badge>}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-600">
                <span className="font-semibold text-slate-800">
                  {stops[0]?.name ?? trip.origin} →{' '}
                  {stops[stops.length - 1]?.name ?? trip.destination}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {formatDateShort(trip.start_date)} –{' '}
                  {formatDateShort(trip.end_date)}
                </span>
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 font-mono font-bold text-neutral-900 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-100 cursor-pointer"
                >
                  Code: {trip.join_code}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-right">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Total Spend
                </div>
                <div className="font-mono text-lg font-extrabold text-slate-900 tabular-nums">
                  {formatMoney(totalMinor, trip.base_currency, {
                    compactDecimals: true,
                  })}
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setInviteOpen(true)}
              >
                <Share2 className="h-4 w-4" />
                Invite
              </Button>

              <Link href={`/trips/${trip.id}/settlement`}>
                <Button variant="outline" size="sm">
                  <FileBarChart2 className="h-4 w-4 text-neutral-700 dark:text-neutral-200" />
                  Report
                </Button>
              </Link>

              {isAdmin && (
                <Button
                  size="sm"
                  variant={trip.status === 'active' ? 'accent' : 'secondary'}
                  onClick={handleToggleTripStatus}
                  disabled={togglingStatus}
                >
                  {trip.status === 'active' ? (
                    <>
                      <Lock className="h-4 w-4" />
                      Close & Settle
                    </>
                  ) : (
                    <>
                      <Unlock className="h-4 w-4" />
                      Reopen Trip
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>

          {/* Desktop Tabs */}
          <div className="mt-5 hidden border-t border-neutral-100 pt-3 md:flex md:items-center md:gap-1.5 dark:border-neutral-800">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-neutral-950 text-white shadow-xs dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                        active
                          ? 'bg-white/20 text-white dark:bg-neutral-900/15 dark:text-neutral-950'
                          : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Live Net Balances Strip */}
        <LiveBalancesBar
          trip={trip}
          members={members}
          expenses={expenses}
          activeMemberId={activeMemberId}
        />

        {/* Active Workspace Panel with smooth tab transitions */}
        <div key={activeTab} className="animate-tab-fade">
        {activeTab === 'route' && (
          <RoutePlanner
            trip={trip}
            stops={stops}
            actorName={actorName}
            onChanged={() => void loadBundle()}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpenseList
            trip={trip}
            members={members}
            expenses={expenses}
            actorName={actorName}
            onAddNew={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
            onEdit={(exp) => {
              setEditingExpense(exp);
              setExpenseModalOpen(true);
            }}
            onChanged={() => void loadBundle()}
          />
        )}

        {activeTab === 'settlement' && (
          <SettlementDashboard
            trip={trip}
            members={members}
            expenses={expenses}
            actorName={actorName}
            onChanged={() => void loadBundle()}
          />
        )}

        {activeTab === 'members' && (
          <MemberList
            trip={trip}
            members={members}
            activeMember={activeMember}
            isAdmin={isAdmin}
            onChanged={() => void loadBundle()}
            onOpenInvite={() => setInviteOpen(true)}
          />
        )}

        {activeTab === 'activity' && (
          <Card>
            <CardContent className="p-5">
              <h3 className="mb-4 text-base font-bold text-slate-900">
                Collaborative Activity Feed
              </h3>
              {activities.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No activity logged yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {activities.map((act) => (
                    <div
                      key={act.id}
                      className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0"
                    >
                      <div className="text-sm text-slate-700">
                        <span className="font-bold text-slate-900">
                          {act.actor_name}
                        </span>{' '}
                        {act.action}
                      </div>
                      <span className="shrink-0 text-xs text-slate-400">
                        {formatDateTimeReadable(act.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Trip sections"
        className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-neutral-950 dark:text-white'
                    : 'text-neutral-400 dark:text-neutral-500'
                }`}
              >
                {item.icon}
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Floating Demo Persona Switcher */}
      <DemoPersonaBar
        trip={trip}
        members={members}
        activeMemberId={activeMemberId}
        onSelectPersona={handleSelectPersona}
        onResetDemo={() => void loadBundle()}
      />

      {/* Modals */}
      <AddExpenseModal
        open={expenseModalOpen}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        trip={trip}
        members={members}
        activeMember={activeMember}
        isAdmin={isAdmin}
        editingExpense={editingExpense}
        onSaved={() => void loadBundle()}
      />

      <InviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        trip={trip}
      />
    </div>
  );
}
