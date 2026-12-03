/**
 * Message lisible d'un refus 409 de la fiche client (FORESTAR-248), ou `null`
 * quand l'erreur n'en est pas un : l'appelant garde alors son message habituel.
 */
import {
  clientDisplayName,
  decodeClientProblem,
  isClientConflict,
  isClientNotCompletable,
  isClientOutOfDate,
} from '@forestar-be/core';

const FIELD_LABEL = { phone: 'téléphone', email: 'e-mail' } as const;

export function clientProblemMessage(error: unknown): string | null {
  const problem = decodeClientProblem(error);
  if (!problem) return null;
  if (isClientConflict(problem)) {
    if (!problem.client) return problem.message;
    const name = clientDisplayName(problem.client);
    return (
      `Ce ${FIELD_LABEL[problem.field]} est déjà utilisé par une autre fiche client ` +
      `(${name}, fiche n° ${problem.client.id}). Choisissez cette fiche client ou changez le ${FIELD_LABEL[problem.field]}.`
    );
  }
  if (isClientNotCompletable(problem)) {
    return 'Cette fiche client a déjà un téléphone ou un e-mail : elle ne peut plus être complétée. Choisissez-la telle quelle.';
  }
  if (isClientOutOfDate(problem)) {
    return "La location n'est pas à jour avec la fiche client : utilisez « Vérifier » avant de modifier ses coordonnées.";
  }
  switch (problem.code) {
    case 'client_already_linked':
      return 'Cette location est déjà reliée à une fiche client.';
    case 'client_required':
      return "Choisissez ou créez une fiche client avant d'accepter la demande.";
    default:
      return null;
  }
}
