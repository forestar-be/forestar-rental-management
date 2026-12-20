/**
 * Fiche client commune (FORESTAR-248, D-20), vue de la gestion des locations :
 * les coordonnées (modifiables), le tableau détaillé des locations du client, et
 * les autres domaines en cartes courtes avec un lien vers l'application qui les
 * porte. Pas de fusion ici : elle se fait au back-office.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  CircularProgress,
  Link,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  buildClientRecap,
  clientOriginLabel,
  clientTitle,
  type ClientDetail,
  type ClientInput,
} from '@forestar-be/core';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import { useRentalClientApi } from '../clients/useClientsApi';
import ClientCoordinatesFields, {
  type ClientFieldErrors,
} from '../clients/ClientCoordinatesFields';
import { validateClientEdit } from '../clients/clientDraftValidation';
import { clientProblemMessage } from '../clients/clientProblemMessage';
import {
  CLIENT_SHARED_NOTICE,
  describeGroupValue,
} from '../clients/rentalClientModel';
import { RENTAL_STATUS_LABELS } from '../utils/rentalStatus.util';

const day = (value: string | null | undefined) =>
  value ? dayjs(value).format('DD/MM/YYYY') : '—';

const inputOf = (client: ClientDetail): ClientInput => ({
  firstName: client.firstName,
  lastName: client.lastName,
  company: client.company,
  phone: client.phone,
  email: client.email,
  address: client.address,
  postalCode: client.postalCode,
  city: client.city,
});

/** Lu par les lecteurs d'écran seulement : le bouton sort de l'application. */
const SR_ONLY = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const;

const ClientPage = () => {
  const { id } = useParams<{ id: string }>();
  const { clients } = useRentalClientApi();
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ClientInput>({});
  const [errors, setErrors] = useState<ClientFieldErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setClient(await clients.get(Number(id)));
      setError(null);
    } catch (caught) {
      setError(
        clientProblemMessage(caught) ??
          `Impossible de charger la fiche client : ${(caught as Error).message}`,
      );
    }
  }, [id, clients]);

  useEffect(() => {
    void load();
  }, [load]);

  // Les cartes des autres domaines ; « Dolibarr » n'est pas un mot des écrans de location.
  const cards = useMemo(
    () =>
      client
        ? buildClientRecap(client, { currentApp: 'rental-management' }).filter(
            (card) => card.id !== 'dolibarr',
          )
        : [],
    [client],
  );

  const startEdit = () => {
    if (!client) return;
    setDraft(inputOf(client));
    setErrors({});
    setSaveError(null);
    setEditing(true);
  };

  const save = async () => {
    if (!client) return;
    const found = validateClientEdit(draft, client.phone);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    setSaveError(null);
    try {
      await clients.update(client.id, draft);
      toast.success('Fiche client mise à jour.');
      setEditing(false);
      await load();
    } catch (caught) {
      setSaveError(
        clientProblemMessage(caught) ??
          `Impossible d'enregistrer : ${(caught as Error).message}`,
      );
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 } }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }
  if (!client) {
    return (
      <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  const coordinates: { label: string; value: string }[] = [
    { label: 'Prénom', value: client.firstName },
    { label: 'Nom', value: client.lastName },
    { label: 'Entreprise', value: client.company },
    { label: 'Téléphone', value: client.phone },
    { label: 'E-mail', value: client.email },
    {
      label: 'Adresse',
      value: describeGroupValue('address', inputOf(client)),
    },
  ].map((row) => ({
    ...row,
    value: row.value && row.value !== 'vide' ? row.value : '—',
  }));

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, display: 'grid', gap: 3 }}>
      <Box>
        <Link component={RouterLink} to="/clients" underline="hover">
          ← Clients
        </Link>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1.5,
            mt: 1,
          }}
        >
          <Typography variant="h5" component="h1">
            {clientTitle(client)}
          </Typography>
          <Typography color="text.secondary">fiche n° {client.id}</Typography>
          <Chip size="small" label={clientOriginLabel(client.origin)} />
        </Box>
      </Box>

      <Card elevation={3} sx={{ borderRadius: 2 }}>
        <CardHeader
          title="Coordonnées"
          action={
            !editing && (
              <Button onClick={startEdit} size="small">
                Modifier
              </Button>
            )
          }
        />
        <CardContent>
          {editing ? (
            <>
              <Alert severity="warning" sx={{ mb: 2 }}>
                La fiche client sera modifiée. {CLIENT_SHARED_NOTICE}
              </Alert>
              <ClientCoordinatesFields
                value={draft}
                onChange={(patch) =>
                  setDraft((previous) => ({ ...previous, ...patch }))
                }
                errors={errors}
                disabled={saving}
              />
              {saveError && (
                <Alert severity="error" sx={{ mt: 1 }}>
                  {saveError}
                </Alert>
              )}
              <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                <Button variant="contained" onClick={save} disabled={saving}>
                  Enregistrer
                </Button>
                <Button onClick={() => setEditing(false)} disabled={saving}>
                  Annuler
                </Button>
              </Box>
            </>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                columnGap: 4,
                rowGap: 0.5,
              }}
            >
              {coordinates.map((row) => (
                <Typography key={row.label}>
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    {row.label} :{' '}
                  </Box>
                  {row.value}
                </Typography>
              ))}
            </Box>
          )}
        </CardContent>
      </Card>

      <Card elevation={3} sx={{ borderRadius: 2 }}>
        <CardHeader title={`Locations · ${client.machineRentals.length}`} />
        <CardContent>
          {client.machineRentals.length === 0 ? (
            <Typography color="text.secondary">Aucune location.</Typography>
          ) : (
            <TableContainer>
              <Table
                size="small"
                aria-label="Locations du client"
                sx={{ '& .MuiTableCell-root': { px: { xs: 0.5, sm: 2 } } }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell>N°</TableCell>
                    <TableCell>Machine</TableCell>
                    <TableCell>Période</TableCell>
                    <TableCell>État</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {client.machineRentals.map((rental) => (
                    <TableRow key={rental.id} hover>
                      <TableCell>
                        <Link
                          component={RouterLink}
                          to={`/locations/${rental.id}`}
                          underline="hover"
                        >
                          #{rental.id}
                        </Link>
                      </TableCell>
                      <TableCell>{rental.machineRented?.name ?? '—'}</TableCell>
                      <TableCell>
                        {day(rental.rentalDate)} → {day(rental.returnDate)}
                      </TableCell>
                      <TableCell>
                        <Box
                          sx={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: 0.5,
                          }}
                        >
                          {RENTAL_STATUS_LABELS[rental.status]}
                          {rental.clientOutOfDate?.length ? (
                            <Chip
                              size="small"
                              color="warning"
                              variant="outlined"
                              label="Pas à jour"
                            />
                          ) : null}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {cards.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(3, 1fr)',
            },
            gap: 2,
          }}
        >
          {cards.map((card) => (
            <Card key={card.id} variant="outlined" sx={{ borderRadius: 2 }}>
              <CardContent>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: 1,
                  }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
                    {card.title}
                  </Typography>
                  <Link
                    href={card.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    underline="hover"
                    variant="body2"
                  >
                    {card.appLabel} ↗
                  </Link>
                </Box>
                <Typography color="text.secondary">{card.line}</Typography>
                {card.alert && (
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'warning.main',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.75,
                    }}
                  >
                    <Box
                      component="span"
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        bgcolor: 'warning.main',
                      }}
                    />
                    {card.alert}
                  </Typography>
                )}
                {card.action && card.href && (
                  <Button
                    component="a"
                    href={card.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="contained"
                    color="warning"
                    size="small"
                    disableElevation
                    sx={{ mt: 1.5, textTransform: 'none' }}
                  >
                    {card.action}&nbsp;<span aria-hidden>↗</span>
                    <Box component="span" sx={SR_ONLY}>
                      (nouvel onglet)
                    </Box>
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  );
};

export default ClientPage;
