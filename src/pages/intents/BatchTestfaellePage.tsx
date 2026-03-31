import { useState, useCallback } from 'react';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  IconPlus,
  IconTrash,
  IconCheck,
  IconRocket,
  IconArrowRight,
  IconArrowLeft,
  IconClipboardList,
} from '@tabler/icons-react';
import { LivingAppsService } from '@/services/livingAppsService';
import { LOOKUP_OPTIONS } from '@/types/app';

const STEPS = [
  { label: 'Gemeinsame Attribute' },
  { label: 'Testfälle hinzufügen' },
  { label: 'Überprüfen & Erstellen' },
];

interface SharedAttributes {
  verantwortlicher_vorname: string;
  verantwortlicher_nachname: string;
  testdatum: string;
  prioritaet: string;
  status: string;
}

interface TestCaseRow {
  id: string;
  titel: string;
  beschreibung: string;
  showBeschreibung: boolean;
}

const prioritaetOptions = LOOKUP_OPTIONS['testerfassung']?.prioritaet ?? [];
const statusOptions = LOOKUP_OPTIONS['testerfassung']?.status?.filter(
  (s) => s.key === 'offen' || s.key === 'in_bearbeitung'
) ?? [];

function makeRow(): TestCaseRow {
  return {
    id: crypto.randomUUID(),
    titel: '',
    beschreibung: '',
    showBeschreibung: false,
  };
}

export default function BatchTestfaellePage() {
  const [step, setStep] = useState(1);

  const [shared, setShared] = useState<SharedAttributes>({
    verantwortlicher_vorname: '',
    verantwortlicher_nachname: '',
    testdatum: '',
    prioritaet: 'mittel',
    status: 'offen',
  });

  const [rows, setRows] = useState<TestCaseRow[]>([makeRow()]);

  const [creating, setCreating] = useState(false);
  const [createProgress, setCreateProgress] = useState(0);
  const [createTotal, setCreateTotal] = useState(0);
  const [created, setCreated] = useState(false);
  const [createdCount, setCreatedCount] = useState(0);
  const [createError, setCreateError] = useState<string | null>(null);

  const handleSharedChange = useCallback(
    (field: keyof SharedAttributes, value: string) => {
      setShared((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleRowChange = useCallback(
    (id: string, field: keyof Omit<TestCaseRow, 'id' | 'showBeschreibung'>, value: string) => {
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
      );
    },
    []
  );

  const toggleBeschreibung = useCallback((id: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, showBeschreibung: !r.showBeschreibung } : r
      )
    );
  }, []);

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, makeRow()]);
  }, []);

  const removeRow = useCallback((id: string) => {
    setRows((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((r) => r.id !== id);
    });
  }, []);

  const canProceedStep1 =
    shared.verantwortlicher_vorname.trim() !== '' &&
    shared.verantwortlicher_nachname.trim() !== '' &&
    shared.testdatum !== '' &&
    shared.prioritaet !== '' &&
    shared.status !== '';

  const validRows = rows.filter((r) => r.titel.trim() !== '');

  const canProceedStep2 = validRows.length > 0;

  const handleCreate = useCallback(async () => {
    setCreating(true);
    setCreateError(null);
    setCreateProgress(0);
    setCreateTotal(validRows.length);

    let successCount = 0;
    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i];
      try {
        await LivingAppsService.createTesterfassungEntry({
          titel: row.titel.trim(),
          beschreibung: row.beschreibung.trim() || undefined,
          status: shared.status,
          prioritaet: shared.prioritaet,
          testdatum: shared.testdatum,
          verantwortlicher_vorname: shared.verantwortlicher_vorname.trim(),
          verantwortlicher_nachname: shared.verantwortlicher_nachname.trim(),
        });
        successCount++;
      } catch {
        // continue with remaining
      }
      setCreateProgress(i + 1);
    }

    setCreating(false);
    setCreatedCount(successCount);
    setCreated(true);
  }, [validRows, shared]);

  const handleReset = useCallback(() => {
    setShared({
      verantwortlicher_vorname: '',
      verantwortlicher_nachname: '',
      testdatum: '',
      prioritaet: 'mittel',
      status: 'offen',
    });
    setRows([makeRow()]);
    setCreated(false);
    setCreatedCount(0);
    setCreateProgress(0);
    setCreateTotal(0);
    setCreateError(null);
    setStep(1);
  }, []);

  const prioritaetLabel =
    prioritaetOptions.find((o) => o.key === shared.prioritaet)?.label ?? shared.prioritaet;
  const statusLabel =
    statusOptions.find((o) => o.key === shared.status)?.label ??
    LOOKUP_OPTIONS['testerfassung']?.status?.find((o) => o.key === shared.status)?.label ??
    shared.status;

  return (
    <IntentWizardShell
      title="Batch-Testfälle erstellen"
      subtitle="Erstelle mehrere Testfälle auf einmal für eine neue Testrunde"
      steps={STEPS}
      currentStep={step}
      onStepChange={setStep}
      loading={false}
      error={null}
    >
      {/* Step 1: Gemeinsame Attribute */}
      {step === 1 && (
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardContent className="p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-foreground mb-1">
                  Gemeinsame Attribute
                </h2>
                <p className="text-sm text-muted-foreground">
                  Diese Werte gelten für alle Testfälle in dieser Runde.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">
                    Vorname Verantwortlicher
                  </label>
                  <Input
                    placeholder="z. B. Max"
                    value={shared.verantwortlicher_vorname}
                    onChange={(e) =>
                      handleSharedChange('verantwortlicher_vorname', e.target.value)
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">
                    Nachname Verantwortlicher
                  </label>
                  <Input
                    placeholder="z. B. Mustermann"
                    value={shared.verantwortlicher_nachname}
                    onChange={(e) =>
                      handleSharedChange('verantwortlicher_nachname', e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Testdatum</label>
                <Input
                  type="date"
                  value={shared.testdatum}
                  onChange={(e) => handleSharedChange('testdatum', e.target.value)}
                  className="max-w-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">Priorität</label>
                  <Select
                    value={shared.prioritaet}
                    onValueChange={(v) => handleSharedChange('prioritaet', v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Priorität wählen" />
                    </SelectTrigger>
                    <SelectContent>
                      {prioritaetOptions.map((o) => (
                        <SelectItem key={o.key} value={o.key}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">Status</label>
                  <Select
                    value={shared.status}
                    onValueChange={(v) => handleSharedChange('status', v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Status wählen" />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((o) => (
                        <SelectItem key={o.key} value={o.key}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Preview */}
          <div className="rounded-xl border border-dashed border-muted-foreground/30 bg-secondary/40 p-4">
            <p className="text-xs text-muted-foreground font-medium mb-2 uppercase tracking-wide">
              Vorschau — Diese Werte gelten für alle Testfälle in dieser Runde
            </p>
            <div className="flex flex-wrap gap-2">
              {shared.verantwortlicher_vorname || shared.verantwortlicher_nachname ? (
                <Badge variant="secondary">
                  {[shared.verantwortlicher_vorname, shared.verantwortlicher_nachname]
                    .filter(Boolean)
                    .join(' ')}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground">
                  Kein Verantwortlicher
                </Badge>
              )}
              {shared.testdatum ? (
                <Badge variant="secondary">{shared.testdatum}</Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground">
                  Kein Datum
                </Badge>
              )}
              <Badge variant="secondary">{prioritaetLabel}</Badge>
              <Badge variant="secondary">{statusLabel}</Badge>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              disabled={!canProceedStep1}
              onClick={() => setStep(2)}
              className="gap-2"
            >
              Weiter
              <IconArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Testfälle hinzufügen */}
      {step === 2 && (
        <div className="space-y-5">
          {/* Summary bar */}
          <div className="rounded-xl bg-secondary/50 border border-border p-4 flex flex-wrap gap-3 items-center">
            <IconClipboardList size={18} className="text-muted-foreground shrink-0" />
            <span className="text-sm text-muted-foreground font-medium">Gemeinsame Attribute:</span>
            <Badge variant="secondary">
              {shared.verantwortlicher_vorname} {shared.verantwortlicher_nachname}
            </Badge>
            <Badge variant="secondary">{shared.testdatum}</Badge>
            <Badge variant="secondary">{prioritaetLabel}</Badge>
            <Badge variant="secondary">{statusLabel}</Badge>
          </div>

          {/* Counter */}
          <div className="flex items-center justify-between">
            <p className="text-2xl font-bold text-primary">
              {validRows.length}{' '}
              <span className="text-base font-medium text-muted-foreground">
                {validRows.length === 1 ? 'Testfall bereit' : 'Testfälle bereit'}
              </span>
            </p>
            <Button variant="outline" size="sm" onClick={addRow} className="gap-1.5">
              <IconPlus size={15} />
              Testfall hinzufügen
            </Button>
          </div>

          {/* Rows */}
          <div className="space-y-3">
            {rows.map((row, idx) => (
              <Card key={row.id} className="overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-muted-foreground w-6 shrink-0 text-right">
                      {idx + 1}.
                    </span>
                    <Input
                      placeholder="Titel des Testfalls (erforderlich)"
                      value={row.titel}
                      onChange={(e) => handleRowChange(row.id, 'titel', e.target.value)}
                      className="flex-1 min-w-0"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeRow(row.id)}
                      disabled={rows.length <= 1}
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label="Testfall entfernen"
                    >
                      <IconTrash size={16} />
                    </Button>
                  </div>

                  {!row.showBeschreibung ? (
                    <button
                      type="button"
                      onClick={() => toggleBeschreibung(row.id)}
                      className="ml-9 text-xs text-primary hover:underline"
                    >
                      + Beschreibung hinzufügen
                    </button>
                  ) : (
                    <div className="ml-9">
                      <Textarea
                        placeholder="Beschreibung (optional)"
                        value={row.beschreibung}
                        onChange={(e) =>
                          handleRowChange(row.id, 'beschreibung', e.target.value)
                        }
                        rows={2}
                        className="text-sm"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <Button
            variant="outline"
            onClick={addRow}
            className="w-full gap-2 border-dashed"
          >
            <IconPlus size={16} />
            Weiteren Testfall hinzufügen
          </Button>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(1)} className="gap-2">
              <IconArrowLeft size={16} />
              Zurück
            </Button>
            <Button disabled={!canProceedStep2} onClick={() => setStep(3)} className="gap-2">
              Weiter
              <IconArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Überprüfen & Erstellen */}
      {step === 3 && !created && (
        <div className="space-y-5">
          {/* Total count */}
          <div className="rounded-xl bg-primary/5 border border-primary/20 p-5 text-center">
            <p className="text-4xl font-bold text-primary">{validRows.length}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {validRows.length === 1 ? 'Testfall wird erstellt' : 'Testfälle werden erstellt'}
            </p>
          </div>

          {/* Shared attributes summary */}
          <Card className="overflow-hidden">
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Gemeinsame Attribute
              </p>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div>
                  <dt className="text-muted-foreground text-xs">Verantwortlicher</dt>
                  <dd className="font-medium truncate">
                    {shared.verantwortlicher_vorname} {shared.verantwortlicher_nachname}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Testdatum</dt>
                  <dd className="font-medium">{shared.testdatum}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Priorität</dt>
                  <dd className="font-medium">{prioritaetLabel}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Status</dt>
                  <dd className="font-medium">{statusLabel}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* Test cases list */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Testfälle</p>
            {validRows.map((row, idx) => (
              <Card key={row.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="text-sm font-semibold text-muted-foreground mt-0.5 shrink-0">
                      {idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">{row.titel}</p>
                      {row.beschreibung && (
                        <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">
                          {row.beschreibung}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Progress during creation */}
          {creating && (
            <div className="rounded-xl bg-secondary/50 p-4 text-center space-y-2">
              <p className="text-sm font-medium text-foreground">
                Erstelle {createProgress}/{createTotal}...
              </p>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary h-2 rounded-full transition-all"
                  style={{ width: `${(createProgress / createTotal) * 100}%` }}
                />
              </div>
            </div>
          )}

          {createError && (
            <p className="text-sm text-destructive text-center">{createError}</p>
          )}

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(2)} disabled={creating} className="gap-2">
              <IconArrowLeft size={16} />
              Zurück
            </Button>
            <Button onClick={handleCreate} disabled={creating} className="gap-2">
              <IconRocket size={16} />
              {creating ? `Erstelle ${createProgress}/${createTotal}...` : 'Alle erstellen'}
            </Button>
          </div>
        </div>
      )}

      {/* Success state */}
      {step === 3 && created && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-card border border-border p-10 flex flex-col items-center gap-4 text-center shadow-lg">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <IconCheck size={32} className="text-primary" stroke={2.5} />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {createdCount}{' '}
                {createdCount === 1 ? 'Testfall erstellt' : 'Testfälle erstellt'}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Alle Testfälle wurden erfolgreich angelegt.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
              <Button
                variant="outline"
                onClick={handleReset}
                className="flex-1 gap-2"
              >
                <IconClipboardList size={16} />
                Neue Runde starten
              </Button>
              <Button asChild className="flex-1 gap-2">
                <a href="#/testerfassung">
                  <IconArrowRight size={16} />
                  Zu den Tests
                </a>
              </Button>
            </div>
          </div>
        </div>
      )}
    </IntentWizardShell>
  );
}
