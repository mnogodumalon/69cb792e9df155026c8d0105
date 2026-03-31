import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { LivingAppsService } from '@/services/livingAppsService';
import type { Testerfassung } from '@/types/app';
import { formatDate } from '@/lib/formatters';
import {
  IconCheck,
  IconX,
  IconClipboardList,
  IconArrowRight,
  IconArrowLeft,
  IconAlertCircle,
  IconRefresh,
} from '@tabler/icons-react';

const WIZARD_STEPS = [
  { label: 'Tests auswählen' },
  { label: 'Ergebnisse eintragen' },
  { label: 'Zusammenfassung' },
];

type TestResult = {
  status: 'abgeschlossen' | 'fehlgeschlagen' | null;
  anmerkungen: string;
};

function prioritaetColor(key: string | undefined): string {
  if (key === 'hoch') return 'bg-red-100 text-red-700 border-red-200';
  if (key === 'mittel') return 'bg-yellow-100 text-yellow-700 border-yellow-200';
  if (key === 'niedrig') return 'bg-green-100 text-green-700 border-green-200';
  return 'bg-muted text-muted-foreground border-border';
}

function statusColor(key: string | undefined): string {
  if (key === 'offen') return 'bg-blue-100 text-blue-700 border-blue-200';
  if (key === 'in_bearbeitung') return 'bg-orange-100 text-orange-700 border-orange-200';
  return 'bg-muted text-muted-foreground border-border';
}

export default function TestergebnissePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialStep = useMemo(() => {
    const s = parseInt(searchParams.get('step') ?? '1', 10);
    return s >= 1 && s <= 3 ? s : 1;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [currentStep, setCurrentStep] = useState(initialStep);
  const [allTests, setAllTests] = useState<Testerfassung[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [saving, setSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const fetchTests = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await LivingAppsService.getTesterfassung();
      setAllTests(data);
    } catch (e) {
      setLoadError(e instanceof Error ? e : new Error('Unbekannter Fehler'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
  }, []);

  const handleStepChange = (step: number) => {
    setCurrentStep(step);
    const params = new URLSearchParams(searchParams);
    if (step > 1) {
      params.set('step', String(step));
    } else {
      params.delete('step');
    }
    setSearchParams(params, { replace: true });
  };

  const pendingTests = useMemo(
    () =>
      allTests.filter(
        (t) =>
          t.fields.status?.key === 'offen' ||
          t.fields.status?.key === 'in_bearbeitung'
      ),
    [allTests]
  );

  const selectedTests = useMemo(
    () => pendingTests.filter((t) => selectedIds.has(t.record_id)),
    [pendingTests, selectedIds]
  );

  const allResultsFilled = useMemo(
    () =>
      selectedTests.length > 0 &&
      selectedTests.every((t) => results[t.record_id]?.status !== null && results[t.record_id]?.status !== undefined),
    [selectedTests, results]
  );

  const countAbgeschlossen = useMemo(
    () => selectedTests.filter((t) => results[t.record_id]?.status === 'abgeschlossen').length,
    [selectedTests, results]
  );

  const countFehlgeschlagen = useMemo(
    () => selectedTests.filter((t) => results[t.record_id]?.status === 'fehlgeschlagen').length,
    [selectedTests, results]
  );

  const countAusstehend = useMemo(
    () => selectedTests.filter((t) => !results[t.record_id]?.status).length,
    [selectedTests, results]
  );

  const countBearbeitet = useMemo(
    () => selectedTests.filter((t) => results[t.record_id]?.status).length,
    [selectedTests, results]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set(pendingTests.map((t) => t.record_id)));
  };

  const selectNone = () => {
    setSelectedIds(new Set());
  };

  const initResults = () => {
    const init: Record<string, TestResult> = {};
    for (const t of selectedTests) {
      if (!results[t.record_id]) {
        init[t.record_id] = { status: null, anmerkungen: '' };
      }
    }
    if (Object.keys(init).length > 0) {
      setResults((prev) => ({ ...init, ...prev }));
    }
  };

  const goToStep2 = () => {
    initResults();
    handleStepChange(2);
  };

  const setTestStatus = (id: string, status: 'abgeschlossen' | 'fehlgeschlagen') => {
    setResults((prev) => ({
      ...prev,
      [id]: { ...prev[id], status },
    }));
  };

  const setTestAnmerkungen = (id: string, anmerkungen: string) => {
    setResults((prev) => ({
      ...prev,
      [id]: { ...prev[id], anmerkungen },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    setSaveProgress(0);
    try {
      let done = 0;
      for (const test of selectedTests) {
        const r = results[test.record_id];
        if (!r || !r.status) continue;
        const fields: { status: string; anmerkungen?: string } = {
          status: r.status,
        };
        if (r.anmerkungen.trim()) {
          fields.anmerkungen = r.anmerkungen.trim();
        }
        await LivingAppsService.updateTesterfassungEntry(test.record_id, fields);
        done++;
        setSaveProgress(done);
      }
      setSaved(true);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Fehler beim Speichern');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSelectedIds(new Set());
    setResults({});
    setSaved(false);
    setSaveError(null);
    setSaveProgress(0);
    handleStepChange(1);
    fetchTests();
  };

  const verantwortlicherName = (t: Testerfassung) => {
    const parts = [t.fields.verantwortlicher_vorname, t.fields.verantwortlicher_nachname].filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : null;
  };

  return (
    <IntentWizardShell
      title="Testergebnisse erfassen"
      subtitle="Offene und in Bearbeitung befindliche Tests abschliessen"
      steps={WIZARD_STEPS}
      currentStep={currentStep}
      onStepChange={handleStepChange}
      loading={loading}
      error={loadError}
      onRetry={fetchTests}
    >
      {/* Step 1: Tests auswählen */}
      {currentStep === 1 && (
        <div className="space-y-4">
          {pendingTests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-green-50 flex items-center justify-center">
                <IconCheck size={28} className="text-green-600" stroke={2} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground text-lg">Alles erledigt!</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Keine offenen Tests vorhanden — alle Tests wurden bereits bearbeitet.
                </p>
              </div>
              <Button variant="outline" onClick={fetchTests}>
                <IconRefresh size={16} className="mr-2" />
                Aktualisieren
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <IconClipboardList size={18} className="text-muted-foreground shrink-0" />
                  <span className="text-sm text-muted-foreground">
                    {pendingTests.length} offene Test{pendingTests.length !== 1 ? 's' : ''} gefunden
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={selectAll}>
                    Alle auswählen
                  </Button>
                  <Button variant="outline" size="sm" onClick={selectNone}>
                    Keine
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                {pendingTests.map((test) => {
                  const isSelected = selectedIds.has(test.record_id);
                  const name = verantwortlicherName(test);
                  return (
                    <div
                      key={test.record_id}
                      className={`rounded-xl border p-4 cursor-pointer transition-colors overflow-hidden ${
                        isSelected
                          ? 'border-primary bg-primary/5'
                          : 'border-border bg-card hover:border-primary/40'
                      }`}
                      onClick={() => toggleSelect(test.record_id)}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="pt-0.5 shrink-0">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleSelect(test.record_id)}
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-sm truncate">
                              {test.fields.titel || '(Ohne Titel)'}
                            </span>
                            {test.fields.prioritaet?.key && (
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full border font-medium shrink-0 ${prioritaetColor(
                                  test.fields.prioritaet.key
                                )}`}
                              >
                                {test.fields.prioritaet.label}
                              </span>
                            )}
                            {test.fields.status?.key && (
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full border font-medium shrink-0 ${statusColor(
                                  test.fields.status.key
                                )}`}
                              >
                                {test.fields.status.label}
                              </span>
                            )}
                          </div>
                          {test.fields.beschreibung && (
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {test.fields.beschreibung}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                            {name && <span>Verantwortlich: {name}</span>}
                            {test.fields.testdatum && (
                              <span>Testdatum: {formatDate(test.fields.testdatum)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2 flex-wrap gap-3">
                <span className="text-sm text-muted-foreground font-medium">
                  {selectedIds.size} Test{selectedIds.size !== 1 ? 's' : ''} ausgewählt
                </span>
                <Button
                  onClick={goToStep2}
                  disabled={selectedIds.size === 0}
                >
                  Weiter
                  <IconArrowRight size={16} className="ml-2" />
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Step 2: Ergebnisse eintragen */}
      {currentStep === 2 && (
        <div className="space-y-4">
          {/* Progress overview */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3 overflow-hidden">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-sm font-medium">
                {countBearbeitet} von {selectedTests.length} bearbeitet
              </span>
              <div className="flex gap-3 text-xs flex-wrap">
                <span className="text-green-600 font-medium">{countAbgeschlossen} Abgeschlossen</span>
                <span className="text-red-600 font-medium">{countFehlgeschlagen} Fehlgeschlagen</span>
                <span className="text-muted-foreground">{countAusstehend} Ausstehend</span>
              </div>
            </div>
            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{
                  width: selectedTests.length > 0 ? `${(countBearbeitet / selectedTests.length) * 100}%` : '0%',
                }}
              />
            </div>
          </div>

          {/* Test list */}
          <div className="space-y-3">
            {selectedTests.map((test) => {
              const r = results[test.record_id] ?? { status: null, anmerkungen: '' };
              const name = verantwortlicherName(test);
              return (
                <div
                  key={test.record_id}
                  className={`rounded-xl border p-4 space-y-3 overflow-hidden transition-colors ${
                    r.status === 'abgeschlossen'
                      ? 'border-green-300 bg-green-50/50'
                      : r.status === 'fehlgeschlagen'
                      ? 'border-red-300 bg-red-50/50'
                      : 'border-border bg-card'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm truncate">
                        {test.fields.titel || '(Ohne Titel)'}
                      </span>
                      {test.fields.prioritaet?.key && (
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full border font-medium shrink-0 ${prioritaetColor(
                            test.fields.prioritaet.key
                          )}`}
                        >
                          {test.fields.prioritaet.label}
                        </span>
                      )}
                    </div>
                    {test.fields.beschreibung && (
                      <p className="text-xs text-muted-foreground line-clamp-3">
                        {test.fields.beschreibung}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {name && <span>Verantwortlich: {name}</span>}
                      {test.fields.testdatum && (
                        <span>Testdatum: {formatDate(test.fields.testdatum)}</span>
                      )}
                    </div>
                  </div>

                  {/* Status buttons */}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTestStatus(test.record_id, 'abgeschlossen')}
                      className={`flex-1 flex items-center justify-center gap-2 rounded-lg border-2 py-2.5 px-3 text-sm font-semibold transition-colors ${
                        r.status === 'abgeschlossen'
                          ? 'border-green-500 bg-green-500 text-white'
                          : 'border-green-300 bg-white text-green-700 hover:bg-green-50'
                      }`}
                    >
                      <IconCheck size={16} stroke={2.5} />
                      Abgeschlossen
                    </button>
                    <button
                      type="button"
                      onClick={() => setTestStatus(test.record_id, 'fehlgeschlagen')}
                      className={`flex-1 flex items-center justify-center gap-2 rounded-lg border-2 py-2.5 px-3 text-sm font-semibold transition-colors ${
                        r.status === 'fehlgeschlagen'
                          ? 'border-red-500 bg-red-500 text-white'
                          : 'border-red-300 bg-white text-red-700 hover:bg-red-50'
                      }`}
                    >
                      <IconX size={16} stroke={2.5} />
                      Fehlgeschlagen
                    </button>
                  </div>

                  {/* Anmerkungen */}
                  <Textarea
                    placeholder="Anmerkungen (optional)..."
                    value={r.anmerkungen}
                    onChange={(e) => setTestAnmerkungen(test.record_id, e.target.value)}
                    rows={2}
                    className="text-sm resize-none"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 flex-wrap gap-3">
            <Button variant="outline" onClick={() => handleStepChange(1)}>
              <IconArrowLeft size={16} className="mr-2" />
              Zurück
            </Button>
            <Button
              onClick={() => handleStepChange(3)}
              disabled={!allResultsFilled}
            >
              Weiter zur Zusammenfassung
              <IconArrowRight size={16} className="ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Zusammenfassung & Speichern */}
      {currentStep === 3 && (
        <div className="space-y-5">
          {saved ? (
            /* Success state */
            <div className="flex flex-col items-center justify-center py-16 gap-5 text-center">
              <div className="w-16 h-16 rounded-2xl bg-green-100 flex items-center justify-center">
                <IconCheck size={32} className="text-green-600" stroke={2.5} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-foreground">Erfolgreich gespeichert!</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedTests.length} Test{selectedTests.length !== 1 ? 'ergebnisse wurden' : 'ergebnis wurde'} aktualisiert.
                </p>
              </div>
              <div className="flex gap-3 flex-wrap justify-center">
                <Button onClick={handleReset} variant="outline">
                  <IconRefresh size={16} className="mr-2" />
                  Weitere Tests bearbeiten
                </Button>
                <Button asChild>
                  <a href="#/">Dashboard</a>
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Summary cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Abgeschlossen */}
                <div className="rounded-xl border border-green-200 bg-green-50 p-4 overflow-hidden">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center shrink-0">
                      <IconCheck size={16} className="text-white" stroke={2.5} />
                    </div>
                    <div>
                      <div className="text-lg font-bold text-green-700">{countAbgeschlossen}</div>
                      <div className="text-xs text-green-600 font-medium">Abgeschlossen</div>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {selectedTests
                      .filter((t) => results[t.record_id]?.status === 'abgeschlossen')
                      .map((t) => (
                        <div key={t.record_id} className="text-xs text-green-800 truncate">
                          {t.fields.titel || '(Ohne Titel)'}
                        </div>
                      ))}
                  </div>
                </div>

                {/* Fehlgeschlagen */}
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 overflow-hidden">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-lg bg-red-500 flex items-center justify-center shrink-0">
                      <IconX size={16} className="text-white" stroke={2.5} />
                    </div>
                    <div>
                      <div className="text-lg font-bold text-red-700">{countFehlgeschlagen}</div>
                      <div className="text-xs text-red-600 font-medium">Fehlgeschlagen</div>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {selectedTests
                      .filter((t) => results[t.record_id]?.status === 'fehlgeschlagen')
                      .map((t) => (
                        <div key={t.record_id} className="text-xs text-red-800 truncate">
                          {t.fields.titel || '(Ohne Titel)'}
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* Detail list */}
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border">
                  <span className="text-sm font-semibold">
                    Übersicht aller {selectedTests.length} ausgewählten Tests
                  </span>
                </div>
                <div className="divide-y divide-border">
                  {selectedTests.map((test) => {
                    const r = results[test.record_id];
                    return (
                      <div key={test.record_id} className="px-4 py-3 flex items-start gap-3 min-w-0">
                        <div className="shrink-0 mt-0.5">
                          {r?.status === 'abgeschlossen' ? (
                            <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
                              <IconCheck size={12} className="text-white" stroke={3} />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center">
                              <IconX size={12} className="text-white" stroke={3} />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="text-sm font-medium truncate">
                            {test.fields.titel || '(Ohne Titel)'}
                          </div>
                          {r?.anmerkungen && (
                            <div className="text-xs text-muted-foreground line-clamp-2">
                              {r.anmerkungen}
                            </div>
                          )}
                        </div>
                        {test.fields.prioritaet?.key && (
                          <Badge
                            variant="outline"
                            className={`text-xs shrink-0 ${prioritaetColor(test.fields.prioritaet.key)}`}
                          >
                            {test.fields.prioritaet.label}
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {saveError && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
                  <IconAlertCircle size={16} className="text-destructive mt-0.5 shrink-0" />
                  <p className="text-sm text-destructive">{saveError}</p>
                </div>
              )}

              {saving && (
                <div className="text-sm text-muted-foreground text-center">
                  Speichere {saveProgress}/{selectedTests.length}...
                </div>
              )}

              <div className="flex items-center justify-between flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={() => handleStepChange(2)}
                  disabled={saving}
                >
                  <IconArrowLeft size={16} className="mr-2" />
                  Zurück
                </Button>
                <Button onClick={handleSave} disabled={saving} size="lg">
                  {saving ? (
                    <>Speichere {saveProgress}/{selectedTests.length}...</>
                  ) : (
                    <>
                      <IconCheck size={16} className="mr-2" stroke={2.5} />
                      {selectedTests.length} Ergebnis{selectedTests.length !== 1 ? 'se' : ''} speichern
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </IntentWizardShell>
  );
}
