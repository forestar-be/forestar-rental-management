import { isRentalDay } from '../utils/rentalDates.util';
import '../styles/Home.css';
import {
  MachineRentalToCreate,
  MachineRentedSimpleWithImage,
} from '../utils/types';
import { createMachineRental } from '../utils/api';
import React, { useMemo, useState } from 'react';
import { useAuth } from '../hooks/AuthProvider';
import {
  Box,
  CircularProgress,
  useMediaQuery,
  ImageList,
  Typography,
  TextField,
  IconButton,
} from '@mui/material';
import { useFormik } from 'formik';
import * as yup from 'yup';
import CreateRentalDialog from '../components/CreateRentalDialog';
import MachineRentedImageItem from '../components/MachineRentedImageItem';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchMachineRental } from '../store/slices/machineRentalSlice';
import { fetchMachineRented } from '../store/slices/machineRentedSlice';
import {
  getMachineRentedList,
  getMachineRentedLoading,
} from '../store/selectors';
import SearchIcon from '@mui/icons-material/Search';
import { ClearIcon } from '@mui/x-date-pickers/icons';
import ConfirmDialog from '../components/ConfirmDialog';
import { notifyError } from '../utils/notifications';
import { clientChoiceForDocument, type ClientChoice } from '@forestar-be/core';
import { useRentalClientApi } from '../clients/useClientsApi';
import { rentalColumnsFromClient } from '../clients/rentalClientModel';
import { clientProblemMessage } from '../clients/clientProblemMessage';

// Validation schema. Les coordonnées du client se valident dans le choix du
// client (`ClientPicker`, FORESTAR-248) : le formulaire n'en garde que le choix.
const validationSchema = yup.object({
  rentalDate: yup
    .string()
    .nullable()
    .required('Date de location est requise')
    .test('day', 'Date invalide', isRentalDay),
  returnDate: yup
    .string()
    .nullable()
    .required('Date de retour est requise')
    .test('day', 'Date invalide', isRentalDay)
    .test(
      'order',
      'Date de retour doit être après la date de location',
      function (value) {
        return (
          !value || !this.parent.rentalDate || value >= this.parent.rentalDate
        );
      },
    ),
  guests: yup.array().of(yup.string().email('Email invalide')),
});

const Home = (): JSX.Element => {
  const auth = useAuth();

  const dispatch = useAppDispatch();
  const machineRentedList = useAppSelector(getMachineRentedList);
  const loadingMachineRentedList = useAppSelector(getMachineRentedLoading);

  const refreshMachineRentalList = () => {
    if (auth.token) {
      dispatch(fetchMachineRental(auth.token));
    }
  };

  const refreshMachineRentedList = () => {
    if (auth.token) {
      dispatch(fetchMachineRented(auth.token));
    }
  };

  const { clients: clientsApi } = useRentalClientApi();
  const [clientChoice, setClientChoice] = useState<ClientChoice | null>(null);
  // Téléphone : deux machines par ligne ; la grille de six colonnes débordait de l'écran.
  const isNarrow = useMediaQuery('(max-width:600px)');
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedMachine, setSelectedMachine] =
    useState<MachineRentedSimpleWithImage | null>(null);
  const [filterText, setFilterText] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleClickOpen = (machine: MachineRentedSimpleWithImage) => {
    const machineCopy = {
      ...machine,
      forbiddenRentalDays: machine.forbiddenRentalDays,
    };
    setSelectedMachine(machineCopy);
    setOpen(true);
  };

  const formik = useFormik<MachineRentalToCreate>({
    initialValues: {
      clientFirstName: '',
      clientLastName: '',
      clientPhone: '',
      clientEmail: '',
      clientCompany: '',
      clientMessage: '',
      clientAddress: '',
      clientCity: '',
      clientPostal: '',
      rentalDate: null,
      returnDate: null,
      guests: [],
      with_shipping: false,
      depositToPay: false,
      paid: false,
      addons: [],
    },
    validationSchema: validationSchema,
    onSubmit: async (values: MachineRentalToCreate) => {
      if (!selectedMachine) {
        console.warn('No machine selected, cannot create rental');
        return;
      }

      try {
        if (!values.rentalDate || !values.returnDate) {
          throw new Error('Invalid dates');
        }
        // remove empty guests
        values.guests = values.guests.filter((guest) => !!guest);
        if (!clientChoice) {
          notifyError('Choisissez ou créez un client avant de créer la location');
          return;
        }
        const { control, fields } = clientChoiceForDocument(clientChoice);
        const columns = rentalColumnsFromClient(fields);
        setLoadingCreate(true);
        const { addons, ...rentalData } = values;
        const payload = {
          ...rentalData,
          ...columns,
          ...control,
          rentalAddons: (addons || []).map((a) => ({
            addonName: a.addonName,
            quantity: 1,
            price_type: a.price_type,
          })),
        };
        // Appel à l'API pour créer une machine louée
        await createMachineRental(selectedMachine.id, payload, auth.token);
        refreshMachineRentalList();
        refreshMachineRentedList();
        handleClose(true);
      } catch (error) {
        const clientMessage = clientProblemMessage(error);
        if (String((error as Error)?.message).includes('overlapping_rental')) {
          notifyError('Les dates de location sont déjà prises');
        } else if (clientMessage) {
          notifyError(clientMessage);
        } else {
          notifyError(
            `Une erreur s'est produite lors de la création de la location: ${error}`,
          );
        }
        console.error('Failed to create machine rental:', error);
      } finally {
        setLoadingCreate(false);
      }
    },
  });

  const formEdited = useMemo(() => {
    return (
      clientChoice !== null ||
      JSON.stringify(formik.values) !== JSON.stringify(formik.initialValues)
    );
  }, [clientChoice, formik.values, formik.initialValues]);

  const handleClose = (doNotConfirm?: boolean) => {
    if (formEdited && !doNotConfirm) {
      setConfirmOpen(true);
    } else {
      setOpen(false);
      setSelectedMachine(null);
      setClientChoice(null);
      formik.resetForm();
    }
  };

  const handleConfirmClose = () => {
    setConfirmOpen(false);
    setOpen(false);
    setSelectedMachine(null);
    setClientChoice(null);
    formik.resetForm();
  };

  // Filter the machine rented list based on the filterText and item.name using useMemo
  const filteredMachines = useMemo(() => {
    return machineRentedList.filter((item) =>
      item.name.toLowerCase().includes(filterText.toLowerCase()),
    );
  }, [machineRentedList, filterText]);

  return (
    <div id="home">
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={1}
        sx={{ paddingTop: 1, marginBottom: 2 }}
      >
        <Typography variant="h6">Ajout d'une location</Typography>
        <TextField
          label="Rechercher une machine"
          variant="outlined"
          value={filterText}
          size="small"
          sx={{ minWidth: { xs: 0, sm: 450 }, width: { xs: '100%', sm: 'auto' } }}
          onChange={(e) => setFilterText(e.target.value)}
          InputProps={{
            endAdornment: (
              <>
                {filterText ? (
                  <IconButton
                    aria-label="clear search"
                    onClick={() => setFilterText('')}
                    edge="end"
                    size="small"
                  >
                    <ClearIcon fontSize="small" />
                  </IconButton>
                ) : (
                  <SearchIcon />
                )}
              </>
            ),
          }}
        />
      </Box>
      {loadingMachineRentedList ? (
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          height="100%"
        >
          <CircularProgress size={48} color="primary" />
        </Box>
      ) : (
        <ImageList
          rowHeight={250}
          variant="quilted"
          cols={isNarrow ? 2 : 6}
          gap={8}
        >
          {filteredMachines.map((item) => (
            <MachineRentedImageItem
              key={item.id}
              item={item}
              onClick={handleClickOpen}
            />
          ))}
        </ImageList>
      )}
      <CreateRentalDialog
        selectedMachine={selectedMachine}
        open={open}
        onClose={handleClose}
        loadingCreate={loadingCreate}
        clientApi={clientsApi}
        clientChoice={clientChoice}
        onClientChange={setClientChoice}
        formik={formik}
        onChangeRentalDate={(date) =>
          formik.setFieldValue(
            'rentalDate',
            date?.isValid() ? date.format('YYYY-MM-DD') : null,
          )
        }
        onChangeReturnDate={(date) =>
          formik.setFieldValue(
            'returnDate',
            date?.isValid() ? date.format('YYYY-MM-DD') : null,
          )
        }
      />
      <ConfirmDialog
        open={confirmOpen}
        title="Confirmer la fermeture"
        content="Vous avez des modifications non enregistrées. Êtes-vous sûr de fermer le formulaire?"
        onConfirm={handleConfirmClose}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default Home;
