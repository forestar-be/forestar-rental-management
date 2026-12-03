import React, { useEffect } from 'react';
import {
  Grid,
  TextField,
  Box,
  Typography,
  Chip,
  FormControlLabel,
  Checkbox,
  Tooltip,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import 'dayjs/locale/fr';
import EditEmailsGuestFields from '../EditEmailsGuestFields';
import { ReadOnlyGuest } from '../../utils/rentalGuests.util';

dayjs.extend(utc);
dayjs.extend(timezone);

interface Props {
  label: string;
  name: string;
  value: string | Date | number | boolean | null;
  valueType: 'text' | 'date' | 'number' | 'guest_email_list' | 'boolean';
  isMultiline?: boolean;
  isEditing: boolean;
  handleChange: (
    value: string | Date | number | boolean | null,
    name: string,
  ) => void;
  xs?: 6 | 12 | 3;
  required?: boolean;
  emails?: string[];
  errorsEmails?: string[];
  touchedEmails?: boolean[];
  lastIndexEmail?: number;
  handleEditEmailGuestByIndex?: (value: string, index: number) => void;
  handleAddEmailGuest?: (value: string) => void;
  handleRemoveEmailGuest?: (value: string) => void;
  readOnlyGuests?: ReadOnlyGuest[];
  guestWarning?: string;
  size?: 'small' | 'medium';
  showLabelWhenNotEditing?: boolean;
  noValueDisplay?: string;
  shouldDisableDate?: (date: dayjs.Dayjs) => boolean;
  caption?: React.ReactNode | string;
  /** Pastille orange : la valeur n'est pas à jour avec la fiche client (FORESTAR-248). */
  outOfDate?: boolean;
  /** Pleine largeur sur téléphone : une valeur longue (e-mail) ne déborde plus. */
  fullWidthOnMobile?: boolean;
}

const DatePickerField: React.FC<Props> = ({
  label,
  name,
  value,
  handleChange,
  required,
  size,
  isEditing,
  valueType,
  xs,
  emails,
  errorsEmails,
  touchedEmails,
  lastIndexEmail,
  handleEditEmailGuestByIndex,
  handleAddEmailGuest,
  handleRemoveEmailGuest,
  shouldDisableDate,
}) => (
  <DatePicker
    shouldDisableDate={shouldDisableDate}
    timezone={
      name === 'rentalDate' || name === 'returnDate'
        ? undefined
        : 'Europe/Paris'
    }
    sx={{ margin: size === 'small' ? '8px 0' : '5px 0' }}
    label={label}
    format={'DD/MM/YYYY'}
    value={
      typeof value === 'object' || typeof value === 'string'
        ? dayjs(value as Date | string)
        : null
    }
    onChange={(date) =>
      handleChange(
        name === 'rentalDate' || name === 'returnDate'
          ? date?.isValid()
            ? date.format('YYYY-MM-DD')
            : null
          : (date?.toDate() ?? null),
        name,
      )
    }
    slotProps={{
      textField: {
        id: `field-${label}`,
        name: label,
        required: required,
        fullWidth: true,
        size: size,
        inputProps: {
          'aria-describedby': `${label}-error`,
          'aria-required': required,
        },
      },
    }}
  />
);

const TextFieldComponent: React.FC<Props> = ({
  label,
  name,
  value,
  handleChange,
  isMultiline,
  valueType,
  required,
  size,
  isEditing,
  xs,
  emails,
  errorsEmails,
  touchedEmails,
  lastIndexEmail,
  handleEditEmailGuestByIndex,
  handleAddEmailGuest,
  handleRemoveEmailGuest,
}) => (
  <TextField
    sx={{ margin: size === 'small' ? '8px 0' : '5px 0' }}
    fullWidth
    label={label}
    required={required}
    name={name}
    value={value || ''}
    onChange={(e) =>
      handleChange(
        valueType === 'number' ? Number(e.target.value) : e.target.value,
        name,
      )
    }
    multiline={isMultiline}
    size={size}
    slotProps={{
      htmlInput: {
        min: valueType === 'number' ? 0 : undefined,
      },
    }}
    rows={isMultiline ? 4 : 1}
    type={valueType === 'number' ? 'number' : 'text'}
  />
);

const SingleField: React.FC<Props> = ({
  label,
  name,
  value,
  isMultiline = false,
  isEditing,
  handleChange,
  xs,
  valueType,
  required,
  emails,
  errorsEmails,
  touchedEmails,
  lastIndexEmail,
  handleEditEmailGuestByIndex,
  handleAddEmailGuest,
  handleRemoveEmailGuest,
  readOnlyGuests = [],
  guestWarning,
  size,
  showLabelWhenNotEditing = true,
  noValueDisplay = '-',
  shouldDisableDate,
  caption,
  outOfDate = false,
  fullWidthOnMobile = false,
}) => {
  const readOnlyEmailSet = new Set(
    readOnlyGuests.map(({ email }) => email.trim().toLowerCase()),
  );
  const visibleManualEmails = (emails || []).filter(
    (email) => !readOnlyEmailSet.has(email.trim().toLowerCase()),
  );
  useEffect(() => {
    if (
      valueType === 'guest_email_list' &&
      (!emails || !handleEditEmailGuestByIndex || !handleRemoveEmailGuest)
    ) {
      throw new Error(
        'Emails fields are required for guest_email_list valueType',
      );
    }
  }, [emails, handleEditEmailGuestByIndex, handleRemoveEmailGuest, valueType]);

  return (
    <Grid
      item
      xs={fullWidthOnMobile ? 12 : (xs ?? (isMultiline ? 12 : 6))}
      sm={xs ?? (isMultiline ? 12 : 6)}
    >
      {isEditing ? (
        valueType === 'date' ? (
          <DatePickerField
            shouldDisableDate={shouldDisableDate}
            label={label}
            name={name}
            value={value}
            handleChange={handleChange}
            required={required}
            size={size}
            isEditing={isEditing}
            valueType={valueType}
            xs={xs}
            emails={emails}
            errorsEmails={errorsEmails}
            touchedEmails={touchedEmails}
            lastIndexEmail={lastIndexEmail}
            handleEditEmailGuestByIndex={handleEditEmailGuestByIndex}
            handleAddEmailGuest={handleAddEmailGuest}
            handleRemoveEmailGuest={handleRemoveEmailGuest}
          />
        ) : valueType === 'guest_email_list' ? (
          <EditEmailsGuestFields
            size={size}
            values={emails!}
            errors={errorsEmails}
            touched={touchedEmails}
            handleEditGuestByIndex={handleEditEmailGuestByIndex!}
            handleRemoveGuest={handleRemoveEmailGuest!}
            readOnlyGuests={readOnlyGuests}
            warning={guestWarning}
          />
        ) : valueType === 'boolean' ? (
          <FormControlLabel
            control={
              <Checkbox
                checked={value as boolean}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  handleChange(e.target.checked, name);
                }}
                name={name}
              />
            }
            label={label}
          />
        ) : (
          <TextFieldComponent
            label={label}
            name={name}
            value={value}
            handleChange={handleChange}
            isMultiline={isMultiline}
            valueType={valueType}
            required={required}
            size={size}
            isEditing={isEditing}
            xs={xs}
            emails={emails}
            errorsEmails={errorsEmails}
            touchedEmails={touchedEmails}
            lastIndexEmail={lastIndexEmail}
            handleEditEmailGuestByIndex={handleEditEmailGuestByIndex}
            handleAddEmailGuest={handleAddEmailGuest}
            handleRemoveEmailGuest={handleRemoveEmailGuest}
          />
        )
      ) : (
        <Box
          display={'flex'}
          flexDirection={isMultiline ? 'column' : 'row'}
          gap={isMultiline ? '0' : '10px'}
          margin={'5px 0'}
        >
          {showLabelWhenNotEditing && (
            <Typography variant="subtitle1" noWrap>
              {label} :
            </Typography>
          )}
          {outOfDate && (
            <Tooltip title="Pas à jour avec la fiche client" arrow>
              <Box
                component="span"
                role="img"
                aria-label="Pas à jour avec la fiche client"
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: 'warning.main',
                  alignSelf: 'center',
                  flexShrink: 0,
                }}
              />
            </Tooltip>
          )}
          {valueType === 'boolean' ? (
            <Chip
              sx={{ marginLeft: '10px' }}
              label={value ? 'Oui' : 'Non'}
              color={value ? 'success' : 'default'}
              size="small"
            />
          ) : valueType === 'guest_email_list' ? (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {visibleManualEmails.map((email) => (
                <Chip key={email.toLowerCase()} label={email} size="small" />
              ))}
              {readOnlyGuests.map(({ email, tooltip }) => (
                <Tooltip key={email.toLowerCase()} title={tooltip} arrow>
                  <Chip
                    icon={<LockOutlinedIcon />}
                    label={email}
                    size="small"
                    variant="outlined"
                  />
                </Tooltip>
              ))}
              {visibleManualEmails.length === 0 &&
                readOnlyGuests.length === 0 &&
                !guestWarning && (
                  <Typography variant="subtitle1">{noValueDisplay}</Typography>
                )}
              {guestWarning && (
                <Typography color="warning.main" variant="body2">
                  {guestWarning}
                </Typography>
              )}
            </Box>
          ) : (
            <Typography variant="subtitle1" sx={{ overflowWrap: 'break-word' }}>
              {valueType === 'date' && value
                ? new Date(String(value)).toLocaleDateString('fr-Fr')
                : value
                  ? String(value)
                  : noValueDisplay}
            </Typography>
          )}
        </Box>
      )}
      {caption && (
        <Typography variant="caption" color="text.secondary">
          {caption}
        </Typography>
      )}
    </Grid>
  );
};

export default SingleField;
