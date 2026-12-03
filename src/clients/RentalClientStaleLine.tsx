/**
 * Signal d'une location pas à jour avec sa fiche client (écran 1 de la
 * maquette) : une seule ligne orange et « Vérifier ». Rien n'est à choisir ici.
 */
import React from 'react';
import { Alert, Box, Button, Typography } from '@mui/material';
import {
  describeClientOutOfDate,
  type ClientDiffGroup,
} from '@forestar-be/core';

interface Props {
  groups: readonly ClientDiffGroup[] | undefined;
  onVerify: () => void;
  disabled?: boolean;
  /** Contrat signé : une ligne rappelle qu'il garde ses coordonnées (écran 2). */
  signedContract?: boolean;
  onOpenContract?: () => void;
  openingContract?: boolean;
}

const RentalClientStaleLine = ({
  groups,
  onVerify,
  disabled,
  signedContract,
  onOpenContract,
  openingContract,
}: Props) => {
  const signal = describeClientOutOfDate(groups ?? []);
  if (!signal) return null;
  return (
    <Box data-testid="rental-client-stale" sx={{ mb: 2 }}>
      <Alert
        severity="warning"
        icon={false}
        sx={{ alignItems: 'center' }}
        action={
          <Button
            color="warning"
            variant="outlined"
            size="small"
            onClick={onVerify}
            disabled={disabled}
          >
            Vérifier
          </Button>
        }
      >
        <strong>{signal.title}</strong>
        <Typography component="span" sx={{ ml: 0.5 }}>
          · {signal.fields}
        </Typography>
      </Alert>
      {signedContract && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1,
            mt: 1,
          }}
        >
          <Typography variant="body2" color="text.secondary">
            Le contrat signé garde ses coordonnées, même après mise à jour.
          </Typography>
          {onOpenContract && (
            <Button
              size="small"
              onClick={onOpenContract}
              disabled={openingContract}
            >
              Ouvrir le contrat
            </Button>
          )}
        </Box>
      )}
    </Box>
  );
};

export default RentalClientStaleLine;
