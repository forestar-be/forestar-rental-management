/**
 * « Client à confirmer » (demande du site) : pourquoi une fiche client ressemble
 * aux coordonnées saisies par le visiteur.
 *
 * Le serveur est seul à savoir ce qui est « le même » téléphone ou e-mail (clés
 * normalisées) : on lui demande le contrôle `POST check` avec les coordonnées
 * déclarées. `conflicts` désigne les fiches qui portent le même téléphone ou le
 * même e-mail, `similar` celles dont le nom ressemble. Ce module n'en tire que
 * l'affichage : jamais une règle de rattachement. Le nom ne relie jamais seul.
 *
 * Candidat à promouvoir dans `@forestar-be/core` dès qu'un second front
 * (reparobot, back-office) a le même besoin.
 */
import {
  clientDisplayName,
  type ClientCheckResult,
  type ClientInput,
  type ClientSummary,
  type PublicClient,
} from '@forestar-be/core';

export type MatchTone = 'same' | 'differs' | 'name';

export interface MatchReason {
  text: string;
  tone: MatchTone;
}

export interface MatchCandidate {
  client: PublicClient | ClientSummary;
  reasons: MatchReason[];
}

export interface PublicMatches {
  candidates: MatchCandidate[];
  /** Une fiche porte le même téléphone ou le même e-mail : on ne peut pas en créer une autre. */
  blocksCreation: boolean;
  /** Pourquoi la demande n'est pas reliée seule ; `null` quand rien ne ressemble. */
  note: { title: string; text: string } | null;
}

const fold = (value: string | null | undefined) =>
  (value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const NOTE_TEXT =
  "Il faut le téléphone et l'e-mail de la même fiche client. Le nom ne relie jamais.";

export function describePublicMatches(
  declared: ClientInput,
  check: ClientCheckResult,
): PublicMatches {
  const byId = new Map<
    number,
    {
      client: PublicClient | ClientSummary;
      phone: boolean;
      email: boolean;
      similar: boolean;
    }
  >();
  const entry = (client: PublicClient | ClientSummary) => {
    let found = byId.get(client.id);
    if (!found) {
      found = { client, phone: false, email: false, similar: false };
      byId.set(client.id, found);
    }
    return found;
  };
  for (const conflict of check.conflicts) {
    entry(conflict.client)[conflict.field] = true;
  }
  for (const client of check.similar) entry(client).similar = true;

  const declaredName = fold(
    clientDisplayName({
      firstName: declared.firstName ?? '',
      lastName: declared.lastName ?? '',
      company: declared.company ?? '',
    }),
  );
  const declaredEmail = fold(declared.email);
  const declaredPhone = (declared.phone ?? '').trim();

  const candidates: MatchCandidate[] = [...byId.values()].map((found) => {
    const { client } = found;
    const reasons: MatchReason[] = [];
    if (found.phone) reasons.push({ text: 'Même téléphone', tone: 'same' });
    if (found.email) reasons.push({ text: 'Même e-mail', tone: 'same' });
    if (
      found.phone &&
      !found.email &&
      declaredEmail &&
      fold(client.email) !== declaredEmail
    ) {
      reasons.push({
        text: client.email ? `Autre e-mail : ${client.email}` : 'Sans e-mail',
        tone: 'differs',
      });
    }
    if (found.email && !found.phone && declaredPhone && client.phone.trim()) {
      reasons.push({
        text: `Autre téléphone : ${client.phone}`,
        tone: 'differs',
      });
    }
    const sameName =
      declaredName !== '' && declaredName === fold(clientDisplayName(client));
    if (sameName) reasons.push({ text: 'Même nom', tone: 'name' });
    else if (found.similar) reasons.push({ text: 'Nom proche', tone: 'name' });
    if (!found.phone && !found.email) {
      const others = [
        client.phone.trim() ? 'autre téléphone' : '',
        client.email.trim() ? 'autre e-mail' : '',
      ].filter(Boolean);
      if (others.length) {
        const joined = others.join(', ');
        reasons.push({
          text: joined.charAt(0).toUpperCase() + joined.slice(1),
          tone: 'differs',
        });
      }
    }
    return { client, reasons };
  });

  // Les fiches qui portent un même téléphone ou e-mail d'abord.
  const weight = (candidate: MatchCandidate) =>
    candidate.reasons.filter((reason) => reason.tone === 'same').length;
  candidates.sort((a, b) => weight(b) - weight(a));

  const phoneOn = [...byId.values()].filter((found) => found.phone);
  const emailOn = [...byId.values()].filter((found) => found.email);
  const blocksCreation = check.conflicts.length > 0;

  let note: PublicMatches['note'] = null;
  if (candidates.length) {
    if (phoneOn.length && emailOn.length) {
      const sameFiche = phoneOn.some((found) => found.email);
      note = sameFiche
        ? {
            title:
              "Le téléphone et l'e-mail correspondent à la même fiche client.",
            text: 'Elle peut être reliée sans risque.',
          }
        : {
            title:
              "Pas reliée seule : le téléphone et l'e-mail désignent deux fiches clients différentes.",
            text: NOTE_TEXT,
          };
    } else if (phoneOn.length) {
      note = {
        title: 'Pas reliée seule : seul le téléphone correspond.',
        text: NOTE_TEXT,
      };
    } else if (emailOn.length) {
      note = {
        title: "Pas reliée seule : seul l'e-mail correspond.",
        text: NOTE_TEXT,
      };
    } else {
      note = {
        title: 'Pas reliée seule : seul le nom ressemble.',
        text: NOTE_TEXT,
      };
    }
  }

  return { candidates, blocksCreation, note };
}
