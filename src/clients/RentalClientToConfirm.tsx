/**
 * Demande du site sans fiche client : « Client à confirmer » (écran 3).
 * Les coordonnées saisies par le visiteur, les fiches clients qui ressemblent
 * avec la raison, « Relier à cette fiche », la recherche d'une autre fiche et
 * « Créer une fiche client ». Le nom ne relie jamais seul (P-2).
 *
 * Les fiches qui ressemblent viennent du contrôle serveur (`POST check`) :
 * ce composant n'en tire que l'affichage, jamais une règle de rattachement.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Typography,
} from '@mui/material';
import {
  type ClientChoice,
  type ClientInput,
  type ClientsApi,
  type PublicClient,
  type ClientSummary,
} from '@forestar-be/core';
import ClientPicker from './ClientPicker';
import ClientRow from './ClientRow';
import {
  describePublicMatches,
  type MatchReason,
  type PublicMatches,
} from './clientMatches';
import type { RentalClientControl } from './rentalClientModel';

interface Props {
  /** Coordonnées saisies par le visiteur. */
  declared: ClientInput;
  /** « Saisi sur forestar.be le 28/11/2026 » ; vide pour une location interne. */
  caption?: string;
  api: Pick<ClientsApi, 'search' | 'check'>;
  /** Relie, complète ou crée : la page écrit la location puis se recharge. */
  onLink: (control: RentalClientControl) => Promise<void> | void;
  busy?: boolean;
}

const TONE_COLOR: Record<
  MatchReason['tone'],
  'success' | 'warning' | 'default'
> = { same: 'success', differs: 'warning', name: 'default' };

const Reasons = ({ reasons }: { reasons: MatchReason[] }) => (
  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, my: 0.5 }}>
    {reasons.map((reason) => (
      <Chip
        key={reason.text}
        size="small"
        variant="outlined"
        color={TONE_COLOR[reason.tone]}
        label={reason.text}
      />
    ))}
  </Box>
);

const DECLARED_ROWS: { label: string; value: (c: ClientInput) => string }[] = [
  {
    label: 'Nom',
    value: (c) =>
      [c.firstName, c.lastName].filter(Boolean).join(' ') || c.company || '',
  },
  { label: 'Téléphone', value: (c) => c.phone ?? '' },
  { label: 'E-mail', value: (c) => c.email ?? '' },
  {
    label: 'Adresse',
    value: (c) =>
      [c.address, [c.postalCode, c.city].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join(', '),
  },
];

const RentalClientToConfirm = ({
  declared,
  caption,
  api,
  onLink,
  busy,
}: Props) => {
  const [matches, setMatches] = useState<PublicMatches | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [other, setOther] = useState<ClientChoice | null>(null);

  const declaredKey = JSON.stringify(declared);
  useEffect(() => {
    let cancelled = false;
    setMatches(null);
    setError(null);
    api
      .check(declared)
      .then((check) => {
        if (!cancelled) setMatches(describePublicMatches(declared, check));
      })
      .catch((caught: Error) => {
        if (!cancelled)
          setError(
            `Impossible de chercher les fiches clients : ${caught.message}`,
          );
      });
    return () => {
      cancelled = true;
    };
    // `declared` change de référence à chaque rendu : sa valeur suffit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, declaredKey]);

  const link = (client: PublicClient | ClientSummary) =>
    onLink({ clientId: client.id });
  const rows = useMemo(
    () => DECLARED_ROWS.filter((row) => row.value(declared)),
    [declared],
  );

  return (
    <Card
      elevation={3}
      data-testid="rental-client-to-confirm"
      sx={{ borderRadius: 2, mb: 3 }}
    >
      <CardHeader
        title="Client à confirmer"
        subheader={caption}
        sx={{ py: 1.5 }}
      />
      <CardContent sx={{ pt: 0 }}>
        <Box sx={{ mb: 2 }}>
          {rows.map((row) => (
            <Typography key={row.label}>
              <Box component="span" sx={{ color: 'text.secondary' }}>
                {row.label} :{' '}
              </Box>
              {row.value(declared)}
            </Typography>
          ))}
        </Box>
        <Divider sx={{ mb: 2 }} />
        {!matches && !error && <CircularProgress size={22} />}
        {error && <Alert severity="error">{error}</Alert>}
        {matches && (
          <>
            {matches.candidates.length > 0 ? (
              <>
                <Typography variant="subtitle1" sx={{ fontWeight: 500, mb: 1 }}>
                  Fiches clients qui ressemblent
                </Typography>
                {matches.candidates.map(({ client, reasons }) => (
                  <Paper
                    key={client.id}
                    variant="outlined"
                    sx={{ p: 1.5, mb: 1, borderRadius: 1.5 }}
                  >
                    <ClientRow
                      client={client}
                      reasons={<Reasons reasons={reasons} />}
                      action={
                        <Button
                          size="small"
                          variant="outlined"
                          disabled={busy}
                          onClick={() => link(client)}
                        >
                          Relier à cette fiche
                        </Button>
                      }
                    />
                  </Paper>
                ))}
              </>
            ) : (
              <Typography color="text.secondary" sx={{ mb: 1 }}>
                Aucune fiche client ne ressemble à ces coordonnées.
              </Typography>
            )}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 2 }}>
              <Button
                variant="outlined"
                onClick={() => setSearching((value) => !value)}
              >
                Chercher une autre fiche client
              </Button>
              <Button
                variant="contained"
                disabled={busy || matches.blocksCreation}
                onClick={() => onLink({ newClient: true })}
              >
                Créer une fiche client
              </Button>
            </Box>
            {matches.blocksCreation && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Une fiche client porte déjà ce téléphone ou cet e-mail : la
                relier plutôt que d'en créer une seconde.
              </Typography>
            )}
            {searching && (
              <Box sx={{ mb: 2 }}>
                <ClientPicker api={api} onChange={setOther} />
                {other?.kind === 'existing' && (
                  <Button
                    variant="contained"
                    sx={{ mt: 1 }}
                    disabled={busy}
                    onClick={() => link(other.client)}
                  >
                    Relier à cette fiche
                  </Button>
                )}
              </Box>
            )}
            {matches.note && (
              <Alert severity="info" icon={false}>
                <strong>{matches.note.title}</strong>
                <br />
                {matches.note.text}
              </Alert>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default RentalClientToConfirm;
