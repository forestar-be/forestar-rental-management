/**
 * Fiche client commune (FORESTAR-248) — ce que la gestion des locations calcule
 * entre une location et sa fiche client. Aucun rendu, aucun appel réseau.
 *
 * Une location garde **ses** coordonnées (`client*`) et pointe vers la fiche
 * (`clientId`). Le serveur dit quels groupes de coordonnées ne correspondent
 * plus (`clientOutOfDate`) et renvoie la fiche en regard (`currentClient*`) :
 * ce module en tire les lignes de « Vérifier », les points d'alerte de la carte
 * Client, les libellés et le message de confirmation.
 *
 * Vocabulaire fixe : « location » et « fiche client », jamais « fiche » seul.
 */
import {
  CLIENT_DIFF_GROUPS,
  CLIENT_DIFF_GROUP_LABELS,
  type ClientCheckChoice,
  type ClientCheckChoices,
  type ClientChoice,
  type ClientDiffGroup,
  type ClientField,
  type ClientInput,
  type RentalClientState,
} from '@forestar-be/core';

/** Colonne de la location pour chaque champ de la fiche client. */
export const RENTAL_COLUMN_OF_FIELD = {
  firstName: 'clientFirstName',
  lastName: 'clientLastName',
  company: 'clientCompany',
  phone: 'clientPhone',
  email: 'clientEmail',
  address: 'clientAddress',
  postalCode: 'clientPostal',
  city: 'clientCity',
} as const;

export type RentalClientColumn =
  (typeof RENTAL_COLUMN_OF_FIELD)[keyof typeof RENTAL_COLUMN_OF_FIELD];

/** Les champs que chaque groupe de coordonnées porte (voir `rentalClientDiff.ts`). */
export const FIELDS_OF_GROUP: Readonly<
  Record<ClientDiffGroup, readonly ClientField[]>
> = {
  name: ['firstName', 'lastName', 'company'],
  phone: ['phone'],
  email: ['email'],
  address: ['address', 'postalCode', 'city'],
};

/** Les coordonnées d'une location, telles que ses colonnes les portent. */
export type RentalClientColumns = Partial<
  Record<RentalClientColumn, string | null | undefined>
>;

/** Une location lue pour la vérification : ses colonnes et l'état de la fiche. */
export type RentalWithClientState = RentalClientColumns &
  Partial<RentalClientState>;

const text = (value: string | null | undefined) => (value ?? '').trim();

/** Colonnes d'une location remplies depuis une fiche client (ou une saisie). */
export function rentalColumnsFromClient(
  client: ClientInput,
): Record<RentalClientColumn, string> {
  const columns = {} as Record<RentalClientColumn, string>;
  for (const field of Object.keys(RENTAL_COLUMN_OF_FIELD) as ClientField[]) {
    columns[RENTAL_COLUMN_OF_FIELD[field]] = text(client[field]);
  }
  return columns;
}

/** Les coordonnées d'une location, lues comme une fiche client. */
export function clientInputFromRental(
  rental: RentalClientColumns,
): ClientInput {
  const input: ClientInput = {};
  for (const field of Object.keys(RENTAL_COLUMN_OF_FIELD) as ClientField[]) {
    input[field] = text(rental[RENTAL_COLUMN_OF_FIELD[field]]);
  }
  return input;
}

/** Les coordonnées de la fiche client en regard de la location. */
export function currentClientInput(
  rental: Partial<RentalClientState>,
): ClientInput {
  return {
    firstName: text(rental.currentClientFirstName),
    lastName: text(rental.currentClientLastName),
    company: text(rental.currentClientCompany),
    phone: text(rental.currentClientPhone),
    email: text(rental.currentClientEmail),
    address: text(rental.currentClientAddress),
    postalCode: text(rental.currentClientPostalCode),
    city: text(rental.currentClientCity),
  };
}

/** Colonnes de la location à marquer d'un point : celles des groupes pas à jour. */
export function outOfDateColumns(
  groups: readonly ClientDiffGroup[] | undefined,
): Set<RentalClientColumn> {
  const columns = new Set<RentalClientColumn>();
  for (const group of groups ?? []) {
    for (const field of FIELDS_OF_GROUP[group] ?? []) {
      columns.add(RENTAL_COLUMN_OF_FIELD[field]);
    }
  }
  return columns;
}

/** Valeur lisible d'un groupe : « Camille Dubois », « Rue X 12, 1300 Wavre »… */
export function describeGroupValue(
  group: ClientDiffGroup,
  coordinates: ClientInput,
): string {
  const join = (separator: string, ...parts: (string | null | undefined)[]) =>
    parts
      .map((part) => text(part))
      .filter(Boolean)
      .join(separator);
  let value: string;
  switch (group) {
    case 'name': {
      const person = join(' ', coordinates.firstName, coordinates.lastName);
      const company = text(coordinates.company);
      value = person && company ? `${person} (${company})` : person || company;
      break;
    }
    case 'phone':
      value = text(coordinates.phone);
      break;
    case 'email':
      value = text(coordinates.email);
      break;
    case 'address':
      value = join(
        ', ',
        coordinates.address,
        join(' ', coordinates.postalCode, coordinates.city),
      );
      break;
  }
  return value || 'vide';
}

/** Une ligne de « Vérifier » : le groupe et ses deux valeurs. */
export interface VerifyRow {
  group: ClientDiffGroup;
  label: string;
  rentalValue: string;
  clientValue: string;
}

/** Les groupes pas à jour, dans l'ordre d'affichage, avec les deux valeurs. */
export function buildVerifyRows(rental: RentalWithClientState): VerifyRow[] {
  const outOfDate = new Set(rental.clientOutOfDate ?? []);
  const own = clientInputFromRental(rental);
  const current = currentClientInput(rental);
  return CLIENT_DIFF_GROUPS.filter((group) => outOfDate.has(group)).map(
    (group) => ({
      group,
      label: CLIENT_DIFF_GROUP_LABELS[group],
      rentalValue: describeGroupValue(group, own),
      clientValue: describeGroupValue(group, current),
    }),
  );
}

/** Ce que le personnel a choisi par groupe ; sans choix, la fiche client est gardée. */
export type VerifyPicks = Partial<Record<ClientDiffGroup, ClientCheckChoice>>;

export const pickOf = (
  picks: VerifyPicks,
  group: ClientDiffGroup,
): ClientCheckChoice => picks[group] ?? 'client';

/** Corps de `client-check` : un choix pour chaque ligne affichée. */
export function verifyChoices(
  rows: readonly VerifyRow[],
  picks: VerifyPicks,
): ClientCheckChoices {
  const choices: ClientCheckChoices = {};
  for (const row of rows) choices[row.group] = pickOf(picks, row.group);
  return choices;
}

const lower = (labels: string[]) => labels.map((label) => label.toLowerCase());

/** Groupes dont la valeur de la location est gardée : ils modifient la fiche client. */
export function groupsKeptFromRental(
  rows: readonly VerifyRow[],
  picks: VerifyPicks,
): ClientDiffGroup[] {
  return rows
    .filter((row) => pickOf(picks, row.group) === 'rental')
    .map((row) => row.group);
}

export interface VerifySummary {
  /** Libellé du bouton : suit le choix. */
  applyLabel: string;
  /** Avertissement « La fiche client sera modifiée (e-mail, adresse). » ; `null` sinon. */
  warning: { names: string; text: string } | null;
  /** Message de confirmation une fois appliqué. */
  doneMessage: string;
  /** Vrai si la location change. */
  writesRental: boolean;
  /** Vrai si la fiche client change. */
  writesClient: boolean;
}

export const CLIENT_SHARED_NOTICE =
  'Elle est commune à toutes les applications Forestar.';

export function summarizeVerify(
  rows: readonly VerifyRow[],
  picks: VerifyPicks,
): VerifySummary {
  const keptFromRental = groupsKeptFromRental(rows, picks);
  const writesClient = keptFromRental.length > 0;
  const writesRental = rows.some(
    (row) => pickOf(picks, row.group) === 'client',
  );
  const applyLabel =
    writesClient && writesRental
      ? 'Mettre à jour la location et la fiche client'
      : writesClient
        ? 'Mettre à jour la fiche client'
        : 'Mettre à jour la location';
  const doneMessage =
    writesClient && writesRental
      ? 'Location et fiche client mises à jour.'
      : writesClient
        ? 'Fiche client mise à jour.'
        : 'Location mise à jour.';
  const names = lower(
    keptFromRental.map((group) => CLIENT_DIFF_GROUP_LABELS[group]),
  ).join(', ');
  return {
    applyLabel,
    warning: writesClient
      ? {
          names,
          text: `La fiche client sera modifiée (${names}). ${CLIENT_SHARED_NOTICE}`,
        }
      : null,
    doneMessage,
    writesRental,
    writesClient,
  };
}

/** Groupes de coordonnées que deux états de location ne partagent pas (édition). */
export function changedClientGroups(
  before: RentalClientColumns,
  after: RentalClientColumns,
): ClientDiffGroup[] {
  const same = (column: RentalClientColumn) =>
    text(before[column]) === text(after[column]);
  return CLIENT_DIFF_GROUPS.filter((group) =>
    FIELDS_OF_GROUP[group].some(
      (field) => !same(RENTAL_COLUMN_OF_FIELD[field]),
    ),
  );
}

/** Avertissement de l'édition quand une coordonnée d'une location reliée change. */
export const EDIT_SHARED_WARNING = `La fiche client sera aussi modifiée. ${CLIENT_SHARED_NOTICE}`;

/** Ce que le choix du client ajoute à la location envoyée au serveur. */
export interface ClientChoicePayload {
  /** Coordonnées de la location (colonnes `client*`). */
  columns: Record<RentalClientColumn, string>;
  /** Une seule indication : fiche choisie, fiche complétée ou nouvelle fiche. */
  control: RentalClientControl;
}

/** Ce que le corps d'une location dit de sa fiche client. */
export interface RentalClientControl {
  clientId?: number;
  completeClientId?: number;
  newClient?: true;
}

export function payloadOfClientChoice(
  choice: ClientChoice,
): ClientChoicePayload {
  switch (choice.kind) {
    case 'existing':
      return {
        columns: rentalColumnsFromClient(choice.client),
        control: { clientId: choice.client.id },
      };
    case 'complete':
      return {
        columns: rentalColumnsFromClient(choice.input),
        control: { completeClientId: choice.client.id },
      };
    case 'new':
      return {
        columns: rentalColumnsFromClient(choice.input),
        control: { newClient: true },
      };
  }
}
