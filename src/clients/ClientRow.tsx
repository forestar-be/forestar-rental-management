/**
 * Une fiche client dans une liste (recherche, « est-ce lui ? », client à
 * confirmer) : nom et numéro, coordonnées, historique, puis l'action.
 */
import React from 'react';
import { Box, Typography } from '@mui/material';
import {
  clientContactParts,
  clientReferenceParts,
  clientTitle,
  type ClientSummary,
  type PublicClient,
} from '@forestar-be/core';
import ClientLabelParts from './ClientLabelParts';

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
  const match = 'match' in client ? client.match : null;
  const contact = clientContactParts({ ...client, match });
  const code = 'code' in client ? client.code : null;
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
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ overflowWrap: 'anywhere' }}
        >
          <ClientLabelParts
            parts={clientReferenceParts({ id: client.id, code, match })}
          />
        </Typography>
        {reasons}
        {(contact.length > 0 || history) && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ overflowWrap: 'anywhere' }}
          >
            <ClientLabelParts
              parts={[
                ...contact,
                ...(history ? [{ value: history, strong: false }] : []),
              ]}
            />
          </Typography>
        )}
      </Box>
      {action}
    </Box>
  );
};

export default ClientRow;
