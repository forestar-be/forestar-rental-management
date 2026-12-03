/**
 * « Vérifier » : la location et sa fiche client ne portent plus les mêmes
 * coordonnées (écrans 1b et 1c). Deux colonnes, seulement les groupes qui
 * diffèrent, la fiche client présélectionnée. Garder une valeur de la location
 * écrit sur la fiche client commune : un avertissement le dit avant d'appliquer.
 * L'application est un seul appel serveur (`client-check`), tout ou rien.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Radio,
  RadioGroup,
  Typography,
} from '@mui/material';
import type { ClientCheckChoice, ClientDiffGroup } from '@forestar-be/core';
import dayjs from 'dayjs';
import { useRentalClientApi } from './useClientsApi';
import { clientProblemMessage } from './clientProblemMessage';
import {
  buildVerifyRows,
  summarizeVerify,
  verifyChoices,
  pickOf,
  type RentalWithClientState,
  type VerifyPicks,
} from './rentalClientModel';

export type VerifyMode = 'verify' | 'beforeEdit';

interface Props<R extends RentalWithClientState & { id: number | string }> {
  open: boolean;
  mode: VerifyMode;
  rental: R & { createdAt?: Date | string | null; origin?: string };
  onClose: () => void;
  /** Location à jour renvoyée par le serveur, et le message de confirmation. */
  onApplied: (updated: R, message: string) => void;
}

const formatDay = (value: Date | string | null | undefined) =>
  value ? dayjs(value).format('DD/MM') : '';

function RentalClientVerifyDialog<
  R extends RentalWithClientState & { id: number | string },
>({ open, mode, rental, onClose, onApplied }: Props<R>) {
  const { clients, verifyRental } = useRentalClientApi();
  const rows = useMemo(() => buildVerifyRows(rental), [rental]);
  const [picks, setPicks] = useState<VerifyPicks>({});
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientUpdatedAt, setClientUpdatedAt] = useState<string | null>(null);

  // La fiche client « modifiée le … » : seule la fiche elle-même le dit.
  useEffect(() => {
    if (!open || !rental.clientId) return;
    setPicks({});
    setError(null);
    let cancelled = false;
    clients
      .get(rental.clientId)
      .then((detail) => {
        if (!cancelled) setClientUpdatedAt(detail.updatedAt);
      })
      .catch(() => {
        if (!cancelled) setClientUpdatedAt(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, rental.clientId, clients]);

  const summary = useMemo(() => summarizeVerify(rows, picks), [rows, picks]);

  const choose = (group: ClientDiffGroup, choice: ClientCheckChoice) =>
    setPicks((previous) => ({ ...previous, [group]: choice }));

  const apply = async () => {
    setApplying(true);
    setError(null);
    try {
      const updated = await verifyRental<R>(
        rental.id,
        verifyChoices(rows, picks),
      );
      onApplied(updated, summary.doneMessage);
    } catch (caught) {
      setError(
        clientProblemMessage(caught) ??
          `Impossible de mettre à jour : ${(caught as Error).message}`,
      );
    } finally {
      setApplying(false);
    }
  };

  const rentalDate = formatDay(rental.createdAt);
  const clientDate = formatDay(clientUpdatedAt);

  return (
    <Dialog
      open={open}
      onClose={applying ? undefined : onClose}
      fullWidth
      maxWidth="md"
    >
      <DialogTitle>
        {mode === 'beforeEdit'
          ? 'Avant de modifier, choisissez les coordonnées à garder'
          : 'Vérifier les coordonnées du client'}
      </DialogTitle>
      <DialogContent>
        {mode === 'verify' && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            La location et la fiche client ne portent plus les mêmes
            coordonnées. Choisissez celles à garder.
          </Typography>
        )}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '140px 1fr 1fr' },
            columnGap: 2,
            rowGap: 1,
            alignItems: 'start',
          }}
        >
          <Box sx={{ display: { xs: 'none', sm: 'block' } }} />
          <Box>
            <Typography variant="subtitle2">Sur la location</Typography>
            {rentalDate && (
              <Typography variant="caption" color="text.secondary">
                {rental.origin === 'PUBLIC_SITE' ? 'demande du' : 'créée le'}{' '}
                {rentalDate}
              </Typography>
            )}
          </Box>
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <Typography variant="subtitle2">Fiche client</Typography>
            {clientDate && (
              <Typography variant="caption" color="text.secondary">
                modifiée le {clientDate}
              </Typography>
            )}
          </Box>
          {rows.map((row) => (
            <RadioGroup
              key={row.group}
              value={pickOf(picks, row.group)}
              onChange={(_event, value) =>
                choose(row.group, value as ClientCheckChoice)
              }
              sx={{ display: 'contents' }}
              aria-label={row.label}
            >
              <Typography
                sx={{ fontWeight: 500, pt: { sm: 1 }, mt: { xs: 1, sm: 0 } }}
              >
                {row.label}
              </Typography>
              <FormControlLabel
                value="rental"
                control={<Radio size="small" />}
                label={
                  <Typography sx={{ overflowWrap: 'anywhere' }}>
                    <Box
                      component="span"
                      sx={{
                        display: { xs: 'inline', sm: 'none' },
                        color: 'text.secondary',
                      }}
                    >
                      Sur la location :{' '}
                    </Box>
                    {row.rentalValue}
                  </Typography>
                }
              />
              <FormControlLabel
                value="client"
                control={<Radio size="small" />}
                label={
                  <Typography sx={{ overflowWrap: 'anywhere' }}>
                    <Box
                      component="span"
                      sx={{
                        display: { xs: 'inline', sm: 'none' },
                        color: 'text.secondary',
                      }}
                    >
                      Fiche client :{' '}
                    </Box>
                    {row.clientValue}
                  </Typography>
                }
              />
            </RadioGroup>
          ))}
        </Box>
        {summary.warning && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {summary.warning.text}
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={applying} color="secondary">
          Annuler
        </Button>
        <Button
          variant="contained"
          onClick={apply}
          disabled={applying || rows.length === 0}
        >
          {summary.applyLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default RentalClientVerifyDialog;
