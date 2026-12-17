/**
 * Une fiche client dans une liste (recherche, « est-ce lui ? », client à
 * confirmer) : nom et numéro, coordonnées, historique, puis l'action.
 */
import React from 'react';
import { Box, Chip, Typography } from '@mui/material';
import {
  CLIENT_SEARCH_MATCH_LABELS,
  clientContactLine,
  clientTitle,
  type ClientSummary,
  type PublicClient,
} from '@forestar-be/core';

const plural = (count: number, one: string) =>
  `${count} ${one}${count > 1 ? 's' : ''}`;

/** « 2 réparations » ; vide quand le serveur ne dit rien de la fiche. */
export function clientHistoryLine(
  client: PublicClient | ClientSummary,
): string {
  const repairs = 'repairCount' in client ? client.repairCount : 0;
  return repairs ? plural(repairs, 'réparation') : '';
}

interface Props {
  client: PublicClient | ClientSummary;
  /** Chips de raisons, sous le nom. */
  reasons?: React.ReactNode;
  action?: React.ReactNode;
}

const ClientRow = ({ client, reasons, action }: Props) => {
  const history = clientHistoryLine(client);
  const contact = clientContactLine(client);
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        width: '100%',
      }}
    >
      <Box sx={{ minWidth: 0, flex: '1 1 260px', textAlign: 'left' }}>
        <Typography
          component="div"
          sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}
        >
          {clientTitle(client)}
          <Typography component="span" variant="body2" color="text.secondary">
            {' · '}
            n° {client.id}
            {'code' in client && client.code ? ` · ${client.code}` : ''}
          </Typography>
          {'match' in client && client.match && (
            // FORESTAR-249 : ce qui a retrouvé la fiche exactement.
            <Chip
              size="small"
              label={CLIENT_SEARCH_MATCH_LABELS[client.match]}
              sx={{ ml: 1 }}
            />
          )}
        </Typography>
        {reasons}
        {(contact || history) && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ overflowWrap: 'anywhere' }}
          >
            {[contact, history].filter(Boolean).join(' · ')}
          </Typography>
        )}
      </Box>
      {action}
    </Box>
  );
};

export default ClientRow;
