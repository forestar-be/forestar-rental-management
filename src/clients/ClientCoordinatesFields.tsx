/**
 * Champs des coordonnées d'une fiche client : le seul formulaire de la gestion
 * des locations (nouveau client d'une location, modification de la fiche).
 */
import React from 'react';
import { Box, TextField } from '@mui/material';
import type { ClientField, ClientInput } from '@forestar-be/core';

export type ClientFieldErrors = Partial<Record<ClientField, string>>;

const FIELDS: {
  field: ClientField;
  label: string;
  type?: string;
  inputMode?: 'numeric' | 'tel' | 'email';
  wide?: boolean;
}[] = [
  { field: 'firstName', label: 'Prénom' },
  { field: 'lastName', label: 'Nom' },
  { field: 'phone', label: 'Téléphone', type: 'tel', inputMode: 'tel' },
  { field: 'email', label: 'E-mail', type: 'email', inputMode: 'email' },
  { field: 'address', label: 'Adresse', wide: true },
  { field: 'postalCode', label: 'Code postal', inputMode: 'numeric' },
  { field: 'city', label: 'Ville' },
  { field: 'company', label: 'Entreprise (facultatif)', wide: true },
];

interface Props {
  value: ClientInput;
  onChange: (patch: ClientInput) => void;
  errors?: ClientFieldErrors;
  disabled?: boolean;
  autoFocus?: boolean;
}

const ClientCoordinatesFields = ({
  value,
  onChange,
  errors = {},
  disabled,
  autoFocus,
}: Props) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
      columnGap: 2,
    }}
  >
    {FIELDS.map(({ field, label, type, inputMode, wide }, index) => (
      <TextField
        key={field}
        margin="dense"
        size="small"
        fullWidth
        name={field}
        label={label}
        type={type ?? 'text'}
        value={value[field] ?? ''}
        disabled={disabled}
        autoFocus={autoFocus && index === 0}
        onChange={(event) => onChange({ [field]: event.target.value })}
        error={Boolean(errors[field])}
        helperText={errors[field]}
        inputProps={inputMode ? { inputMode } : undefined}
        sx={wide ? { gridColumn: { md: 'span 2' } } : undefined}
      />
    ))}
  </Box>
);

export default ClientCoordinatesFields;
