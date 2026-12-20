import {
  validateClientDraft,
  validateClientFields,
  type ClientFieldErrors,
  type ClientInput,
} from '@forestar-be/core';

/**
 * Règles d'un nouveau client de location : prénom, nom et téléphone sont
 * obligatoires, comme avant la fiche client commune (le serveur n'exige que le
 * nom ; la location a besoin d'un moyen de joindre le client). Les formats
 * (téléphone, e-mail, code postal) sont ceux de `@forestar-be/core`.
 */
export function validateRentalClientDraft(
  draft: ClientInput,
): ClientFieldErrors {
  return validateClientFields(draft, {
    required: ['firstName', 'lastName', 'phone'],
  });
}

/**
 * Règles de modification d'une fiche client existante : un prénom ou un nom
 * (le serveur refuse une fiche sans, même avec une entreprise), puis les
 * formats. Une fiche « nom seul » reste modifiable sans téléphone ni e-mail.
 */
export function validateClientEdit(
  draft: ClientInput,
  originalPhone?: ClientInput['phone'],
): ClientFieldErrors {
  const phone = draft.phone === originalPhone ? undefined : draft.phone;
  const errors = validateClientFields({ ...draft, phone });
  const nameProblem = validateClientDraft(draft, {});
  if (nameProblem) errors.lastName = nameProblem;
  return errors;
}
