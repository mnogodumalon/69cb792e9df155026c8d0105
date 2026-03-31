import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Testerfassung } from '@/types/app';
import { LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { TesterfassungDialog } from '@/components/dialogs/TesterfassungDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
  IconAlertCircle,
  IconPlus,
  IconTrash,
  IconCalendar,
  IconUser,
  IconClipboardList,
  IconCheck,
  IconClock,
  IconX,
  IconAlertTriangle,
  IconRocket,
  IconChevronRight,
  IconLayersIntersect,
  IconChartBar,
} from '@tabler/icons-react';

const COLUMNS = [
  {
    key: 'offen',
    label: 'Offen',
    color: 'text-blue-600',
    bg: 'bg-blue-50 dark:bg-blue-950/30',
    border: 'border-blue-200 dark:border-blue-800',
    headerText: 'text-blue-700 dark:text-blue-400',
    Icon: IconClock,
  },
  {
    key: 'in_bearbeitung',
    label: 'In Bearbeitung',
    color: 'text-amber-600',
    bg: 'bg-amber-50 dark:bg-amber-950/30',
    border: 'border-amber-200 dark:border-amber-800',
    headerText: 'text-amber-700 dark:text-amber-400',
    Icon: IconClipboardList,
  },
  {
    key: 'abgeschlossen',
    label: 'Abgeschlossen',
    color: 'text-green-600',
    bg: 'bg-green-50 dark:bg-green-950/30',
    border: 'border-green-200 dark:border-green-800',
    headerText: 'text-green-700 dark:text-green-400',
    Icon: IconCheck,
  },
  {
    key: 'fehlgeschlagen',
    label: 'Fehlgeschlagen',
    color: 'text-red-600',
    bg: 'bg-red-50 dark:bg-red-950/30',
    border: 'border-red-200 dark:border-red-800',
    headerText: 'text-red-700 dark:text-red-400',
    Icon: IconX,
  },
] as const;

const PRIORITY_CONFIG: Record<string, { label: string; className: string }> = {
  hoch: { label: 'Hoch', className: 'bg-red-100 text-red-700 border border-red-200' },
  mittel: { label: 'Mittel', className: 'bg-amber-100 text-amber-700 border border-amber-200' },
  niedrig: { label: 'Niedrig', className: 'bg-green-100 text-green-700 border border-green-200' },
};

export default function DashboardOverview() {
  const { testerfassung, loading, error, fetchAll } = useDashboardData();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Testerfassung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Testerfassung | null>(null);
  const [defaultStatusKey, setDefaultStatusKey] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map: Record<string, Testerfassung[]> = {
      offen: [],
      in_bearbeitung: [],
      abgeschlossen: [],
      fehlgeschlagen: [],
    };
    for (const t of testerfassung) {
      const key = t.fields.status?.key ?? 'offen';
      if (key in map) map[key].push(t);
      else map['offen'].push(t);
    }
    return map;
  }, [testerfassung]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const openCreate = (statusKey?: string) => {
    setEditRecord(null);
    setDefaultStatusKey(statusKey ?? null);
    setDialogOpen(true);
  };

  const openEdit = (record: Testerfassung) => {
    setEditRecord(record);
    setDefaultStatusKey(null);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteTesterfassungEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  const handleSubmit = async (fields: Testerfassung['fields']) => {
    if (editRecord) {
      await LivingAppsService.updateTesterfassungEntry(editRecord.record_id, fields);
    } else {
      await LivingAppsService.createTesterfassungEntry(fields);
    }
    fetchAll();
  };

  const statusOpt = defaultStatusKey
    ? LOOKUP_OPTIONS['testerfassung']?.['status']?.find((o) => o.key === defaultStatusKey)
    : undefined;

  const dialogDefaultValues = editRecord
    ? editRecord.fields
    : statusOpt
    ? { status: statusOpt }
    : undefined;

  return (
    <div className="space-y-5">
      {/* Workflows */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <IconRocket size={16} className="text-primary" stroke={2} />
          <span className="font-semibold text-sm text-foreground">Workflows</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href="#/intents/batch-testfaelle"
            className="bg-card border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow flex items-center gap-3 border-l-4 border-l-primary no-underline"
          >
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <IconLayersIntersect size={18} className="text-primary" stroke={2} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm text-foreground">Batch-Testfälle erstellen</div>
              <div className="text-xs text-muted-foreground mt-0.5 truncate">Mehrere Tests auf einmal anlegen</div>
            </div>
            <IconChevronRight size={16} className="text-muted-foreground shrink-0" />
          </a>
          <a
            href="#/intents/testergebnisse"
            className="bg-card border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow flex items-center gap-3 border-l-4 border-l-primary no-underline"
          >
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <IconChartBar size={18} className="text-primary" stroke={2} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm text-foreground">Testergebnisse erfassen</div>
              <div className="text-xs text-muted-foreground mt-0.5 truncate">Offene Tests abschließen oder als fehlgeschlagen markieren</div>
            </div>
            <IconChevronRight size={16} className="text-muted-foreground shrink-0" />
          </a>
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Test-Board</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {testerfassung.length} Testfall{testerfassung.length !== 1 ? 'fälle' : ''} gesamt
          </p>
        </div>
        <Button onClick={() => openCreate()} className="gap-2 shrink-0">
          <IconPlus size={16} />
          Neuer Testfall
        </Button>
      </div>

      {/* Status summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {COLUMNS.map((col) => {
          const count = grouped[col.key]?.length ?? 0;
          const ColIcon = col.Icon;
          return (
            <button
              key={col.key}
              onClick={() => openCreate(col.key)}
              className={`rounded-2xl border ${col.border} ${col.bg} p-3 text-left hover:opacity-80 transition-opacity`}
            >
              <div className="flex items-center gap-2 mb-1">
                <ColIcon size={14} className={col.color} stroke={2} />
                <span className={`text-xs font-medium ${col.headerText}`}>{col.label}</span>
              </div>
              <div className={`text-2xl font-bold ${col.color}`}>{count}</div>
            </button>
          );
        })}
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const ColIcon = col.Icon;
          const cards = grouped[col.key] ?? [];
          return (
            <div key={col.key} className="flex flex-col gap-2 min-w-0">
              {/* Column header */}
              <div
                className={`flex items-center justify-between px-3 py-2 rounded-xl ${col.bg} border ${col.border}`}
              >
                <div className="flex items-center gap-1.5">
                  <ColIcon size={14} className={col.color} stroke={2} />
                  <span className={`text-sm font-semibold ${col.headerText}`}>{col.label}</span>
                  <span
                    className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${col.bg} ${col.color}`}
                  >
                    {cards.length}
                  </span>
                </div>
                <button
                  onClick={() => openCreate(col.key)}
                  className={`${col.color} hover:opacity-60 transition-opacity rounded p-0.5`}
                  title={`Testfall in "${col.label}" erstellen`}
                >
                  <IconPlus size={15} stroke={2} />
                </button>
              </div>

              {/* Cards list */}
              <div className="flex flex-col gap-2">
                {cards.length === 0 && (
                  <button
                    onClick={() => openCreate(col.key)}
                    className="border-2 border-dashed border-muted rounded-xl flex flex-col items-center justify-center py-8 hover:border-primary/40 hover:bg-muted/30 transition-colors gap-1 w-full"
                  >
                    <IconPlus size={18} className="text-muted-foreground/40" />
                    <span className="text-xs text-muted-foreground/50">Hinzufügen</span>
                  </button>
                )}
                {cards.map((card) => {
                  const priorityKey = card.fields.prioritaet?.key;
                  const priority = priorityKey ? PRIORITY_CONFIG[priorityKey] : null;
                  const assignee = [
                    card.fields.verantwortlicher_vorname,
                    card.fields.verantwortlicher_nachname,
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <div
                      key={card.record_id}
                      className="bg-card border rounded-xl p-3 shadow-sm hover:shadow-md transition-shadow cursor-pointer min-w-0"
                      onClick={() => openEdit(card)}
                    >
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <span className="font-medium text-sm text-foreground leading-snug truncate min-w-0 flex-1">
                          {card.fields.titel ?? '(Kein Titel)'}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(card);
                          }}
                          className="shrink-0 text-muted-foreground hover:text-destructive transition-colors p-0.5 rounded"
                          title="Löschen"
                        >
                          <IconTrash size={13} />
                        </button>
                      </div>

                      {card.fields.beschreibung && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                          {card.fields.beschreibung}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {priority && (
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${priority.className}`}
                          >
                            {priority.label}
                          </span>
                        )}
                        {card.fields.testdatum && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <IconCalendar size={11} />
                            {formatDate(card.fields.testdatum)}
                          </span>
                        )}
                        {assignee && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground min-w-0">
                            <IconUser size={11} className="shrink-0" />
                            <span className="truncate max-w-[90px]">{assignee}</span>
                          </span>
                        )}
                      </div>

                      {card.fields.anmerkungen && (
                        <div className="mt-2 border-t pt-1.5 flex items-start gap-1">
                          <IconAlertTriangle size={11} className="text-muted-foreground shrink-0 mt-0.5" />
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {card.fields.anmerkungen}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <TesterfassungDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSubmit}
        defaultValues={dialogDefaultValues}
        enablePhotoScan={AI_PHOTO_SCAN['Testerfassung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Testerfassung']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Testfall löschen"
        description={`"${deleteTarget?.fields.titel ?? 'Dieser Testfall'}" wirklich löschen?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-9 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Erneut versuchen
      </Button>
    </div>
  );
}
