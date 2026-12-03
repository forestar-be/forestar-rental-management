/**
 * Clients : la liste des fiches clients (FORESTAR-248, D-20). Recherche par nom,
 * téléphone ou e-mail ; une ligne ouvre la fiche client.
 */
import React, { useMemo } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  CircularProgress,
  InputAdornment,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import {
  clientContactLine,
  clientOriginLabel,
  clientTitle,
  useClientSearch,
} from '@forestar-be/core';
import { useRentalClientApi } from '../clients/useClientsApi';

const Clients = () => {
  const { clients } = useRentalClientApi();
  // Sans requête, toutes les fiches : la liste est utile avant toute frappe.
  const search = useClientSearch({ api: clients, minQueryLength: 0 });
  const rows = useMemo(() => search.results.slice(0, 200), [search.results]);

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
          mb: 2,
        }}
      >
        <Typography variant="h6">Clients</Typography>
        <TextField
          size="small"
          type="search"
          label="Rechercher un client"
          placeholder="Nom, téléphone ou e-mail"
          autoComplete="off"
          value={search.query}
          onChange={(event) => search.setQuery(event.target.value)}
          sx={{ minWidth: { sm: 360 }, width: { xs: '100%', sm: 'auto' } }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                {search.searching ? (
                  <CircularProgress size={18} />
                ) : (
                  <SearchIcon fontSize="small" />
                )}
              </InputAdornment>
            ),
          }}
        />
      </Box>
      {search.error && <Alert severity="error">{search.error}</Alert>}
      <TableContainer component={Paper} variant="outlined">
        <Table size="small" aria-label="Fiches clients">
          <TableHead>
            <TableRow>
              <TableCell>Client</TableCell>
              <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                Coordonnées
              </TableCell>
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                Créée par
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((client) => (
              <TableRow key={client.id} hover>
                <TableCell>
                  <Link
                    component={RouterLink}
                    to={`/clients/${client.id}`}
                    underline="hover"
                    sx={{ fontWeight: 500 }}
                  >
                    {clientTitle(client)}
                  </Link>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ display: { xs: 'block', md: 'none' } }}
                  >
                    {clientContactLine(client)}
                  </Typography>
                </TableCell>
                <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                  {clientContactLine(client)}
                </TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                  {clientOriginLabel(client.origin)}
                </TableCell>
              </TableRow>
            ))}
            {!search.searching && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={3}>
                  <Typography color="text.secondary">
                    Aucune fiche client trouvée.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default Clients;
