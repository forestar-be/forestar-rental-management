import {
  buildVerifyRows,
  changedClientGroups,
  clientInputFromRental,
  outOfDateColumns,
  rentalColumnsFromClient,
  summarizeVerify,
  verifyChoices,
} from './rentalClientModel';
import { describePublicMatches } from './clientMatches';
import {
  validateClientEdit,
  validateRentalClientDraft,
} from './clientDraftValidation';
import { clientChoiceForDocument, type PublicClient } from '@forestar-be/core';

const rental = {
  clientFirstName: 'Camille',
  clientLastName: 'Dubois',
  clientCompany: '',
  clientPhone: '+32 470 12 34 56',
  clientEmail: 'c.dubois@exemple.test',
  clientAddress: 'Rue des Tilleuls 12',
  clientPostal: '1300',
  clientCity: 'Wavre',
  clientId: 1,
  clientOutOfDate: ['email', 'address'] as ('email' | 'address')[],
  currentClientFirstName: 'Camille',
  currentClientLastName: 'Dubois',
  currentClientCompany: '',
  currentClientPhone: '+32 470 12 34 56',
  currentClientEmail: 'camille.dubois@exemple.test',
  currentClientAddress: 'Avenue des Combattants 8',
  currentClientPostalCode: '1340',
  currentClientCity: 'Ottignies',
};

describe('modèle location / fiche client', () => {
  it('passe des champs de la fiche aux colonnes de la location et retour', () => {
    const columns = rentalColumnsFromClient({
      postalCode: '1300',
      city: 'Wavre',
    });
    expect(columns.clientPostal).toBe('1300');
    expect(columns.clientFirstName).toBe('');
    expect(clientInputFromRental(columns).postalCode).toBe('1300');
  });

  it('marque les colonnes des groupes pas à jour', () => {
    expect([...outOfDateColumns(['email', 'address'])].sort()).toEqual([
      'clientAddress',
      'clientCity',
      'clientEmail',
      'clientPostal',
    ]);
  });

  it('construit les lignes de « Vérifier » dans l’ordre, adresse d’un bloc', () => {
    const rows = buildVerifyRows(rental);
    expect(rows.map((row) => row.group)).toEqual(['email', 'address']);
    expect(rows[0]).toMatchObject({
      label: 'E-mail',
      rentalValue: 'c.dubois@exemple.test',
      clientValue: 'camille.dubois@exemple.test',
    });
    expect(rows[1]!.rentalValue).toBe('Rue des Tilleuls 12, 1300 Wavre');
    expect(rows[1]!.clientValue).toBe(
      'Avenue des Combattants 8, 1340 Ottignies',
    );
  });

  it('suit le choix : bouton, avertissement, message', () => {
    const rows = buildVerifyRows(rental);
    const none = summarizeVerify(rows, {});
    expect(none).toMatchObject({
      applyLabel: 'Mettre à jour la location',
      warning: null,
      doneMessage: 'Location mise à jour.',
    });
    const mixed = summarizeVerify(rows, { email: 'rental' });
    expect(mixed.applyLabel).toBe(
      'Mettre à jour la location et la fiche client',
    );
    expect(mixed.warning?.text).toBe(
      'La fiche client sera modifiée (e-mail). Elle est commune à toutes les applications Forestar.',
    );
    const all = summarizeVerify(rows, { email: 'rental', address: 'rental' });
    expect(all.applyLabel).toBe('Mettre à jour la fiche client');
    expect(all.doneMessage).toBe('Fiche client mise à jour.');
    expect(verifyChoices(rows, { email: 'rental' })).toEqual({
      email: 'rental',
      address: 'client',
    });
  });

  it('repère les groupes modifiés à l’édition', () => {
    expect(
      changedClientGroups(rental, {
        ...rental,
        clientEmail: 'autre@exemple.test',
      }),
    ).toEqual(['email']);
    expect(
      changedClientGroups(rental, { ...rental, clientCity: 'Namur' }),
    ).toEqual(['address']);
    expect(changedClientGroups(rental, { ...rental })).toEqual([]);
  });
});

const fiche = (over: Partial<PublicClient>): PublicClient => ({
  id: 1,
  firstName: 'Camille',
  lastName: 'Dubois',
  company: '',
  phone: '+32 470 12 34 56',
  email: 'camille.dubois@exemple.test',
  address: '',
  postalCode: '',
  city: '',
  origin: 'SUPERVISOR',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...over,
});

describe('client à confirmer', () => {
  const declared = {
    firstName: 'Camille',
    lastName: 'Dubois',
    phone: '+32 470 12 34 56',
    email: 'c.dubois@exemple.test',
  };

  it('même téléphone, autre e-mail, même nom', () => {
    const result = describePublicMatches(declared, {
      conflicts: [{ field: 'phone', client: fiche({}) }],
      similar: [],
      candidates: [],
    });
    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0]!.reasons.map((r) => r.text)).toEqual([
      'Même téléphone',
      'Autre e-mail : camille.dubois@exemple.test',
      'Même nom',
    ]);
    expect(result.blocksCreation).toBe(true);
    expect(result.note?.title).toBe(
      'Pas reliée seule : seul le téléphone correspond.',
    );
  });

  it('un nom proche sans téléphone ni e-mail en commun', () => {
    const result = describePublicMatches(declared, {
      conflicts: [],
      similar: [
        {
          ...fiche({
            id: 977,
            firstName: 'Claude',
            phone: '+32 485 44 10 20',
            email: 'claude@exemple.test',
          }),
          repairCount: 1,
          lastEntryDate: null,
        },
      ],
      candidates: [],
    });
    expect(result.candidates[0]!.reasons.map((r) => r.text)).toEqual([
      'Nom proche',
      'Autre téléphone, autre e-mail',
    ]);
    expect(result.blocksCreation).toBe(false);
    expect(result.note?.title).toBe(
      'Pas reliée seule : seul le nom ressemble.',
    );
  });

  it('le téléphone et l’e-mail désignent deux fiches différentes', () => {
    const result = describePublicMatches(declared, {
      conflicts: [
        { field: 'phone', client: fiche({ id: 1 }) },
        {
          field: 'email',
          client: fiche({
            id: 2,
            firstName: 'Autre',
            phone: '0499 00 00 00',
            email: 'c.dubois@exemple.test',
          }),
        },
      ],
      similar: [],
      candidates: [],
    });
    expect(result.candidates).toHaveLength(2);
    expect(result.note?.title).toContain('deux fiches clients différentes');
  });

  it('rien ne ressemble : pas de note', () => {
    expect(
      describePublicMatches(declared, {
        conflicts: [],
        similar: [],
        candidates: [],
      }).note,
    ).toBeNull();
  });
});

describe('choix du client -> colonnes de la location', () => {
  const client = {
    id: 7,
    firstName: 'Camille',
    lastName: 'Dubois',
    company: '',
    phone: '0470 11 22 33',
    email: 'camille@example.be',
    address: 'Rue X 12',
    postalCode: '1300',
    city: 'Wavre',
    origin: 'RENTAL',
    createdAt: '',
    updatedAt: '',
  } as never;

  // Le choix vient de core (`clientChoiceForDocument`) ; seule la
  // correspondance vers les colonnes `client*` est locale.
  it('fiche existante : la location reprend la fiche et la relie', () => {
    const { control, fields } = clientChoiceForDocument({
      kind: 'existing',
      client,
    });
    const columns = rentalColumnsFromClient(fields);
    expect(control).toEqual({ clientId: 7 });
    expect(columns.clientLastName).toBe('Dubois');
    expect(columns.clientPostal).toBe('1300');
  });

  it('nouveau client : demande une nouvelle fiche', () => {
    const { control, fields } = clientChoiceForDocument({
      kind: 'new',
      input: { firstName: 'Léa', lastName: 'Martin', phone: '0470 99 88 77' },
    });
    const columns = rentalColumnsFromClient(fields);
    expect(control).toEqual({ newClient: true });
    expect(columns.clientFirstName).toBe('Léa');
    expect(columns.clientEmail).toBe('');
  });
});

describe('règles de saisie du client', () => {
  it('nouveau client de location : prénom, nom et téléphone obligatoires', () => {
    expect(validateRentalClientDraft({})).toEqual({
      firstName: 'Prénom est requis',
      lastName: 'Nom est requis',
      phone: 'Téléphone est requis',
    });
    expect(
      validateRentalClientDraft({
        firstName: 'Léa',
        lastName: 'Martin',
        phone: '0470 99 88 77',
        email: 'lea@example.be',
        postalCode: '1300',
      }),
    ).toEqual({});
  });

  it('formats refusés, ceux de core', () => {
    expect(
      validateRentalClientDraft({
        firstName: 'Léa',
        lastName: 'Martin',
        phone: 'abc',
        email: 'pas-un-email',
        postalCode: '13',
      }),
    ).toEqual({
      phone: 'Numéro de téléphone invalide',
      email: 'Email invalide',
      postalCode: 'Code postal invalide',
    });
  });

  it('modification : un nom est exigé, même avec une entreprise ; pas de téléphone requis', () => {
    expect(
      validateClientEdit({ company: 'Jardins SRL' }).lastName,
    ).toBeTruthy();
    expect(validateClientEdit({ lastName: 'Martin' })).toEqual({});
    expect(validateClientEdit({ lastName: 'Martin', email: 'x' })).toEqual({
      email: 'Email invalide',
    });
  });

  it('modification : ne valide à nouveau le téléphone que s’il a changé', () => {
    expect(validateClientEdit({ lastName: 'Martin', phone: '0' }, '0')).toEqual(
      {},
    );
    expect(
      validateClientEdit({ lastName: 'Martin', phone: '0' }, '0470 99 88 77'),
    ).toEqual({
      phone: 'Numéro de téléphone invalide',
    });
  });
});
