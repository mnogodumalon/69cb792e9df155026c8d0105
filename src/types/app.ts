// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Testerfassung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    beschreibung?: string;
    status?: LookupValue;
    prioritaet?: LookupValue;
    testdatum?: string; // Format: YYYY-MM-DD oder ISO String
    verantwortlicher_vorname?: string;
    verantwortlicher_nachname?: string;
    anmerkungen?: string;
  };
}

export const APP_IDS = {
  TESTERFASSUNG: '69cb792334ba14782ad68846',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'testerfassung': {
    status: [{ key: "offen", label: "Offen" }, { key: "in_bearbeitung", label: "In Bearbeitung" }, { key: "abgeschlossen", label: "Abgeschlossen" }, { key: "fehlgeschlagen", label: "Fehlgeschlagen" }],
    prioritaet: [{ key: "niedrig", label: "Niedrig" }, { key: "mittel", label: "Mittel" }, { key: "hoch", label: "Hoch" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'testerfassung': {
    'titel': 'string/text',
    'beschreibung': 'string/textarea',
    'status': 'lookup/radio',
    'prioritaet': 'lookup/select',
    'testdatum': 'date/date',
    'verantwortlicher_vorname': 'string/text',
    'verantwortlicher_nachname': 'string/text',
    'anmerkungen': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateTesterfassung = StripLookup<Testerfassung['fields']>;