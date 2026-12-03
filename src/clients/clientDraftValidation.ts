import type { ClientInput } from '@forestar-be/core';
import type { ClientFieldErrors } from './ClientCoordinatesFields';

const PHONE_REGEX =
  /^(\+?[1-9]\d{0,2}[-.\s]?)?(0?\d{1,4}[-.\s]?\d{1,4}[-.\s]?\d{1,9}(?:[-.\s]?\d{1,9})?)$/;
const POSTAL_REGEX = /^[0-9]{4,5}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Règles d'un nouveau client de location : prénom, nom et téléphone sont
 * obligatoires, comme avant la fiche client commune (le serveur n'exige que le
 * nom ; la location a besoin d'un moyen de joindre le client).
 */
export function validateRentalClientDraft(
  draft: ClientInput,
): ClientFieldErrors {
  const errors: ClientFieldErrors = {};
  if (!draft.firstName?.trim()) errors.firstName = 'Prénom est requis';
  if (!draft.lastName?.trim()) errors.lastName = 'Nom est requis';
  if (!draft.phone?.trim()) errors.phone = 'Téléphone est requis';
  else if (!PHONE_REGEX.test(draft.phone.trim())) {
    errors.phone = 'Numéro de téléphone invalide';
  }
  if (draft.email?.trim() && !EMAIL_REGEX.test(draft.email.trim())) {
    errors.email = 'Email invalide';
  }
  if (draft.postalCode?.trim() && !POSTAL_REGEX.test(draft.postalCode.trim())) {
    errors.postalCode = 'Code postal invalide';
  }
  return errors;
}

/**
 * Règles de modification d'une fiche client existante : seuls les formats sont
 * vérifiés, une fiche « nom seul » reste modifiable sans téléphone ni e-mail.
 */
export function validateClientEdit(draft: ClientInput): ClientFieldErrors {
  const errors: ClientFieldErrors = {};
  if (
    !draft.firstName?.trim() &&
    !draft.lastName?.trim() &&
    !draft.company?.trim()
  ) {
    errors.lastName = 'Un nom ou une entreprise est requis';
  }
  if (draft.phone?.trim() && !PHONE_REGEX.test(draft.phone.trim())) {
    errors.phone = 'Numéro de téléphone invalide';
  }
  if (draft.email?.trim() && !EMAIL_REGEX.test(draft.email.trim())) {
    errors.email = 'Email invalide';
  }
  if (draft.postalCode?.trim() && !POSTAL_REGEX.test(draft.postalCode.trim())) {
    errors.postalCode = 'Code postal invalide';
  }
  return errors;
}
