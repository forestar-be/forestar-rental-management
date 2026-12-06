import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import { useLocation } from 'react-router-dom';
import {
  clientsToReviewBadge,
  type ClientsToReviewBadge as Badge,
} from '@forestar-be/core/clients';
import { useRentalClientApi } from './useClientsApi';

/**
 * Pastille du bouton « Clients » (FORESTAR-248) : le nombre de clients à
 * vérifier, relu à chaque changement de page. Texte et nom lu viennent de
 * `clientsToReviewBadge` (`@forestar-be/core`), comme `ClientsToReviewBadge`
 * de `@forestar-be/ui` dans l'Atelier et le back-office. Le traitement se fait
 * dans l'Atelier.
 */
export function useClientsToReviewBadge(): Badge | null {
  const { clients } = useRentalClientApi();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    clients
      .countOpenReviews({ signal: controller.signal })
      .then((count) => {
        if (!controller.signal.aborted) setOpen(count);
      })
      .catch(() => {
        if (!controller.signal.aborted) setOpen(0);
      });
    return () => controller.abort();
  }, [clients, pathname]);
  return clientsToReviewBadge(open);
}

/** Pastille juste après le libellé ; `contrast` quand le bouton est déjà orange. */
export function ClientsToReviewPill({
  badge,
  contrast = false,
}: {
  badge: Badge;
  contrast?: boolean;
}) {
  return (
    <Box
      component="span"
      aria-hidden
      title={badge.label}
      sx={{
        ml: 1,
        minWidth: 20,
        height: 20,
        px: 0.75,
        borderRadius: 10,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 12,
        fontWeight: 700,
        lineHeight: 1,
        bgcolor: contrast ? 'error.main' : 'warning.main',
        color: contrast ? 'error.contrastText' : 'warning.contrastText',
      }}
    >
      {badge.text}
    </Box>
  );
}
