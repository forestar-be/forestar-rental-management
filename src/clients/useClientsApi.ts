/**
 * Appels de l'API clients (`/rental-mngt/clients`) et de « Vérifier », par les
 * briques de `@forestar-be/core` : le routeur serveur est le même que celui des
 * autres applications, seul le préfixe change.
 *
 * Le transport suit le mode d'authentification de l'application : cookie de
 * session et jeton CSRF en SSO, `Authorization` avec le jeton de l'ancien login
 * sinon. Les erreurs gardent leur corps (`HttpError.data`), que
 * `decodeClientProblem` lit (409 `client_conflict`, `client_out_of_date`…).
 */
import { useMemo } from 'react';
import {
  checkRentalClient,
  createApiClient,
  createClientsApi,
  type ApiClient,
  type ClientCheckChoices,
  type ClientsApi,
  type RequestOptions,
} from '@forestar-be/core';
import { useAuth } from '../hooks/AuthProvider';
import { API_URL, getSessionClient, SSO_ENABLED } from '../hooks/session';

export const CLIENTS_PREFIX = '/rental-mngt/clients';

const baseClient = createApiClient({
  baseUrl: API_URL,
  session: SSO_ENABLED
    ? {
        csrfToken: () => getSessionClient().getState().csrfToken,
        onUnauthorized: () => getSessionClient().login(),
      }
    : undefined,
});

/** Même redirection que `apiRequest` quand la connexion Google est à refaire. */
function redirectWhenGoogleReauthNeeded(error: unknown) {
  if (error instanceof Error && error.message === 're_auth_gg_required') {
    window.location.href = `/connection-google?redirect=${window.location.pathname}`;
  }
}

export function createRentalClientApi(token: string): ApiClient {
  return {
    request: async <T>(endpoint: string, options: RequestOptions = {}) => {
      try {
        return await baseClient.request<T>(endpoint, {
          ...options,
          // En SSO, `token` n'est qu'une sentinelle : aucun en-tête `Authorization`.
          token: SSO_ENABLED ? undefined : (options.token ?? token),
        });
      } catch (error) {
        redirectWhenGoogleReauthNeeded(error);
        throw error;
      }
    },
  };
}

export interface RentalClientApi {
  clients: ClientsApi;
  /** « Vérifier » : répond la location à jour. */
  verifyRental: <T = unknown>(
    rentalId: number | string,
    choices: ClientCheckChoices,
  ) => Promise<T>;
}

export function useRentalClientApi(): RentalClientApi {
  const { token } = useAuth();
  return useMemo(() => {
    const apiClient = createRentalClientApi(token);
    return {
      clients: createClientsApi(apiClient, CLIENTS_PREFIX),
      verifyRental: (rentalId, choices) =>
        checkRentalClient(apiClient, Number(rentalId), choices),
    };
  }, [token]);
}
