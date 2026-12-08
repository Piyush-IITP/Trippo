'use client';

import {
  Activity,
  ArrowLeft,
  FileBarChart2,
  Plus,
  Receipt,
  Route as RouteIcon,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import * as React from 'react';
import { DemoPersonaBar } from '@/components/DemoPersonaBar';
import { AddExpenseModal } from '@/components/expenses/AddExpenseModal';
import { ExpenseList } from '@/components/expenses/ExpenseList';
import { LiveBalancesBar } from '@/components/expenses/LiveBalancesBar';
import { InviteModal } from '@/components/members/InviteModal';
import { MemberList } from '@/components/members/MemberList';
import { RoutePlanner } from '@/components/route/RoutePlanner';
import { ScenicShell } from '@/components/ScenicShell';
import { SettlementDashboard } from '@/components/settlement/SettlementDashboard';
import {
  TripActivitySection,
  TripWorkspaceHeader,
  type WorkspaceTab,
} from '@/components/trips/TripWorkspaceHeader';
import {
  TripMobileBottomNav,
  TripNotFoundScreen,
  TripWorkspaceSkeleton,
} from '@/components/trips/TripWorkspaceShell';
import { useTripWorkspace } from '@/components/trips/use-trip-workspace';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { isSettlementExpense } from '@/lib/finance';

export default function TripWorkspacePage() {
  const { tripId } = useParams<{ tripId: string }>();
  const ws = useTripWorkspace(tripId);

  if (ws.loading) {
    return <TripWorkspaceSkeleton />;
  }

  if (!ws.bundle) {
    return <TripNotFoundScreen />;
  }

  const { trip, members, stops, expenses, activities } = ws.bundle;
  const spendingExpenses = expenses.filter((e) => !isSettlementExpense(e));
  const totalMinor = spendingExpenses.reduce(
    (sum, e) => sum + e.amount_minor,
    0
  );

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
      badge: spendingExpenses.length,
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
    <ScenicShell
      className="pb-36 md:pb-24"
      navbarRightSlot={
        trip.status === 'active' ? (
          <Button
            size="sm"
            className="hidden sm:inline-flex"
            onClick={() => {
              ws.setEditingExpense(null);
              ws.setExpenseModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Expense</span>
          </Button>
        ) : undefined
      }
    >
      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 pt-6">
        {/* Back link & active persona strip */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/trips"
            className="group relative inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-white/80 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
            <span>All Trips</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 left-0 h-px origin-left scale-x-0 bg-white transition-transform duration-300 group-hover:scale-x-100"
            />
          </Link>

          <div className="flex items-center gap-2 text-xs text-white/70">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <Badge variant={ws.isAdmin ? 'indigo' : 'default'}>
              {ws.activeMember?.display_name ?? 'Guest'} (
              {ws.isAdmin ? 'Admin' : 'Member'})
            </Badge>
          </div>
        </div>

        {/* Architectural Smoked-Glass Trip Header */}
        <TripWorkspaceHeader
          trip={trip}
          stops={stops}
          totalMinor={totalMinor}
          isAdmin={ws.isAdmin}
          togglingStatus={ws.togglingStatus}
          activeTab={ws.activeTab}
          setActiveTab={ws.setActiveTab}
          navItems={navItems}
          onOpenInvite={() => ws.setInviteOpen(true)}
          onToggleStatus={() => void ws.handleToggleTripStatus()}
        />

        {/* Live Net Balances Strip */}
        <LiveBalancesBar
          trip={trip}
          members={members}
          expenses={expenses}
          activeMemberId={ws.activeMemberId}
        />

        {/* Active Workspace Panel */}
        <div key={ws.activeTab} className="animate-tab-fade">
          {ws.activeTab === 'route' && (
            <RoutePlanner
              trip={trip}
              stops={stops}
              actorName={ws.actorName}
              onChanged={() => void ws.loadBundle()}
            />
          )}

          {ws.activeTab === 'expenses' && (
            <ExpenseList
              trip={trip}
              members={members}
              expenses={expenses}
              actorName={ws.actorName}
              onAddNew={() => {
                ws.setEditingExpense(null);
                ws.setExpenseModalOpen(true);
              }}
              onEdit={(exp) => {
                ws.setEditingExpense(exp);
                ws.setExpenseModalOpen(true);
              }}
              onChanged={() => void ws.loadBundle()}
            />
          )}

          {ws.activeTab === 'settlement' && (
            <SettlementDashboard
              trip={trip}
              members={members}
              expenses={expenses}
              actorName={ws.actorName}
              onChanged={() => void ws.loadBundle()}
            />
          )}

          {ws.activeTab === 'members' && (
            <MemberList
              trip={trip}
              members={members}
              activeMember={ws.activeMember}
              isAdmin={ws.isAdmin}
              onChanged={() => void ws.loadBundle()}
              onOpenInvite={() => ws.setInviteOpen(true)}
            />
          )}

          {ws.activeTab === 'activity' && (
            <TripActivitySection activities={activities} />
          )}
        </div>
      </main>

      <TripMobileBottomNav
        navItems={navItems}
        activeTab={ws.activeTab}
        onSelectTab={ws.setActiveTab}
      />

      <DemoPersonaBar
        trip={trip}
        members={members}
        activeMemberId={ws.activeMemberId}
        onSelectPersona={ws.handleSelectPersona}
        onResetDemo={() => void ws.loadBundle()}
      />

      <AddExpenseModal
        open={ws.expenseModalOpen}
        onClose={() => {
          ws.setExpenseModalOpen(false);
          ws.setEditingExpense(null);
        }}
        trip={trip}
        members={members}
        activeMember={ws.activeMember}
        isAdmin={ws.isAdmin}
        editingExpense={ws.editingExpense}
        onSaved={() => void ws.loadBundle()}
      />

      <InviteModal
        open={ws.inviteOpen}
        onClose={() => ws.setInviteOpen(false)}
        trip={trip}
      />
    </ScenicShell>
  );
}
