/**
 * Choix du client d'une location : recherche, « Nouveau client » avec contrôle
 * des doublons, « est-ce lui ? » (D-18). Rendu MUI de la machine d'état de
 * `@forestar-be/core` (`useClientPicker`) ; aucun appel de création ici : le
 * choix remonte à l'appelant, qui l'envoie avec la location.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  CircularProgress,
  List,
  ListItem,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import {
  canCreateClientAnyway,
  clientDisplayName,
  prefillClientFromQuery,
  useClientPicker,
  type ClientChoice,
  type ClientsApi,
  isClientQuerySearchable,
} from '@forestar-be/core';
import ClientCoordinatesFields, {
  type ClientFieldErrors,
} from './ClientCoordinatesFields';
import ClientRow from './ClientRow';

/** Le contrôle se fait après trois caractères (maquette). */
const MIN_QUERY_LENGTH = 3;

interface Props {
  /** À mémoïser. */
  api: Pick<ClientsApi, 'search' | 'check'>;
  /** Le choix fait, ou `null` quand le personnel change de client. */
  onChange: (choice: ClientChoice | null) => void;
  /** Règles du nouveau client propres à l'écran appelant. */
  validateDraft?: (draft: ClientChoiceDraft) => ClientFieldErrors;
}

type ClientChoiceDraft = Extract<ClientChoice, { kind: 'new' }>['input'];

const describeChoice = (choice: ClientChoice): React.ReactNode => {
  if (choice.kind === 'existing') {
    return <ClientRow client={choice.client} />;
  }
  const input = choice.input;
  const name =
    clientDisplayName({
      firstName: input.firstName ?? '',
      lastName: input.lastName ?? '',
      company: input.company ?? '',
    }) || 'Nouveau client';
  return (
    <>
      <Typography sx={{ fontWeight: 500 }}>{name}</Typography>
      <Typography variant="body2" color="text.secondary">
        {choice.kind === 'complete'
          ? `Complète la fiche client : ${choice.client.label}`
          : 'Une fiche client sera créée avec la location.'}
      </Typography>
    </>
  );
};

const ClientPicker = ({ api, onChange, validateDraft }: Props) => {
  const controller = useClientPicker({ api, minQueryLength: MIN_QUERY_LENGTH });
  const { state } = controller;
  const [errors, setErrors] = useState<ClientFieldErrors>({});

  useEffect(() => {
    onChange(state.choice);
    // `onChange` change à chaque rendu de l'appelant : seul le choix compte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.choice]);

  const submitNew = () => {
    const found = validateDraft?.(state.draft) ?? {};
    setErrors(found);
    if (Object.keys(found).length === 0) void controller.submitNew();
  };

  const trimmed = state.query.trim();
  const tooShort = !isClientQuerySearchable(trimmed, MIN_QUERY_LENGTH);
  // FORESTAR-249 (P-5) : la seule fiche exacte, qu'Entrée choisit.
  const exact = controller.exactMatch;
  const resultCount = state.results.length;

  const card = useMemo(() => ({ p: 1.5, borderRadius: 1.5 }) as const, []);
  // Une fiche déjà proposée par « Est-ce lui ? » ne se répète pas dans « Noms proches ».
  const similar = useMemo(() => {
    const completable = new Set(
      (state.check?.candidates ?? []).map((candidate) => candidate.id),
    );
    return (state.check?.similar ?? []).filter(
      (client) => !completable.has(client.id),
    );
  }, [state.check]);

  return (
    <Box data-testid="client-picker">
      {state.step === 'search' && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <TextField
            label="Rechercher un client existant"
            type="search"
            size="small"
            fullWidth
            autoComplete="off"
            placeholder="Nom, téléphone, e-mail ou n° client"
            value={state.query}
            onChange={(event) => controller.setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              if (exact) controller.pick(exact);
            }}
            helperText={
              tooShort
                ? 'Tapez au moins trois caractères, ou un n° client.'
                : exact
                  ? 'Entrée pour choisir la fiche mise en avant.'
                  : undefined
            }
          />
          {state.searching && <CircularProgress size={20} />}
          {state.error && <Alert severity="error">{state.error}</Alert>}
          {!tooShort && !state.searching && resultCount > 0 && (
            <Box>
              <Typography variant="body2" color="text.secondary">
                {resultCount}{' '}
                {resultCount > 1 ? 'fiches trouvées' : 'fiche trouvée'}
              </Typography>
              <List disablePadding sx={{ maxHeight: 260, overflow: 'auto' }}>
                {state.results.slice(0, 20).map((client) => (
                  <ListItem key={client.id} disableGutters sx={{ py: 0.5 }}>
                    <Button
                      fullWidth
                      variant="outlined"
                      color={exact?.id === client.id ? 'primary' : 'inherit'}
                      data-exact={exact?.id === client.id ? '' : undefined}
                      onClick={() => controller.pick(client)}
                      sx={{
                        textTransform: 'none',
                        justifyContent: 'flex-start',
                        // Mise en avant lisible : fond léger et bord marqué, jamais un fond
                        // plein sous du texte secondaire (contraste mesuré à 1,4:1 en recette).
                        ...(exact?.id === client.id && {
                          borderWidth: 2,
                          bgcolor: 'action.selected',
                          '&:hover': { borderWidth: 2 },
                        }),
                      }}
                    >
                      <ClientRow client={client} />
                    </Button>
                  </ListItem>
                ))}
              </List>
            </Box>
          )}
          {!tooShort &&
            !state.searching &&
            resultCount === 0 &&
            !state.error && (
              <Typography variant="body2" color="text.secondary">
                Aucune fiche ne correspond.
              </Typography>
            )}
          <Button
            variant="outlined"
            sx={{ alignSelf: 'flex-start' }}
            onClick={() =>
              controller.startNew(prefillClientFromQuery(state.query))
            }
          >
            Nouveau client
          </Button>
        </Box>
      )}

      {state.step === 'form' && (
        <Box>
          <ClientCoordinatesFields
            value={state.draft}
            onChange={(patch) => {
              controller.setDraft(patch);
              setErrors({});
            }}
            errors={errors}
            disabled={state.checking}
            autoFocus
          />
          <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
            Une fiche client sera créée. Si ce téléphone ou cet e-mail est déjà
            connu, la fiche client existante vous sera proposée.
          </Typography>
          {state.error && (
            <Alert severity="error" sx={{ mb: 1 }}>
              {state.error}
            </Alert>
          )}
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="contained"
              onClick={submitNew}
              disabled={state.checking}
            >
              {state.checking ? 'Vérification…' : 'Continuer'}
            </Button>
            <Button onClick={controller.back} disabled={state.checking}>
              Revenir à la recherche
            </Button>
          </Box>
        </Box>
      )}

      {state.step === 'review' && state.check && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {state.check.conflicts.map((conflict) => (
            <Alert
              key={`${conflict.field}-${conflict.client.id}`}
              severity="error"
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => controller.chooseSimilar(conflict.client)}
                >
                  Choisir cette fiche client
                </Button>
              }
            >
              <AlertTitle>
                {conflict.field === 'phone'
                  ? 'Ce téléphone est déjà sur une fiche client'
                  : 'Cet e-mail est déjà sur une fiche client'}
              </AlertTitle>
              <ClientRow client={conflict.client} />
            </Alert>
          ))}

          {state.check.candidates.length > 0 && (
            <Box component="section" aria-label="Est-ce lui ?">
              <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
                Est-ce lui ?
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Des fiches clients sans téléphone ni e-mail ont un nom proche.
              </Typography>
              {state.check.candidates.map((candidate) => (
                <Paper
                  key={candidate.id}
                  variant="outlined"
                  sx={{ ...card, mb: 1 }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 1.5,
                    }}
                  >
                    <Typography sx={{ flex: '1 1 240px' }}>
                      {candidate.label}
                    </Typography>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => controller.chooseCandidate(candidate)}
                    >
                      C'est lui, compléter
                    </Button>
                  </Box>
                </Paper>
              ))}
            </Box>
          )}

          {similar.length > 0 && (
            <Box component="section" aria-label="Noms proches">
              <Typography variant="subtitle1" sx={{ fontWeight: 500, mb: 1 }}>
                Noms proches
              </Typography>
              {similar.map((client) => (
                <Paper
                  key={client.id}
                  variant="outlined"
                  sx={{ ...card, mb: 1 }}
                >
                  <ClientRow
                    client={client}
                    action={
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => controller.chooseSimilar(client)}
                      >
                        C'est lui
                      </Button>
                    }
                  />
                </Paper>
              ))}
            </Box>
          )}

          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
            <Button onClick={controller.back}>Retour</Button>
            {canCreateClientAnyway(state.check) && (
              <Button variant="contained" onClick={controller.createAnyway}>
                Créer quand même
              </Button>
            )}
          </Box>
        </Box>
      )}

      {state.step === 'done' && state.choice && (
        <Paper variant="outlined" sx={card}>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1.5,
              alignItems: 'flex-start',
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary">
                Client choisi
              </Typography>
              {describeChoice(state.choice)}
            </Box>
            <Button size="small" onClick={controller.back}>
              Changer de client
            </Button>
          </Box>
          {state.choice.kind === 'existing' && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              La location reprend les coordonnées de la fiche client.
            </Typography>
          )}
        </Paper>
      )}
    </Box>
  );
};

export default ClientPicker;
