import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client';
import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';
import { LOGIN_USER } from '@/utils/gql/GQL_MUTATIONS';

const GRAPHQL_ERROR_MESSAGES: Record<string, string> = {
  invalid_username:
    'Ugyldig brukernavn eller e-postadresse. Vennligst sjekk og prøv igjen.',
  incorrect_password:
    'Feil passord. Vennligst sjekk passordet ditt og prøv igjen.',
  invalid_email:
    'Ugyldig e-postadresse. Vennligst skriv inn en gyldig e-postadresse.',
  empty_username: 'Vennligst skriv inn brukernavn eller e-postadresse.',
  empty_password: 'Vennligst skriv inn passord.',
  too_many_retries:
    'For mange mislykkede forsøk. Vennligst vent litt før du prøver igjen.',
};

const DEFAULT_GRAPHQL_ERROR =
  'Innlogging mislyktes. Vennligst sjekk dine opplysninger og prøv igjen.';
const NETWORK_ERROR =
  'Nettverksfeil. Vennligst sjekk internetttilkoblingen din og prøv igjen.';
const GENERIC_LOGIN_ERROR =
  'Det oppstod en feil under innlogging. Vennligst prøv igjen.';
const UNKNOWN_ERROR =
  'En ukjent feil oppstod. Vennligst prøv igjen senere.';

/**
 * Apollo Client 4 throws the error itself instead of wrapping it in ApolloError:
 * GraphQL errors arrive as CombinedGraphQLErrors, HTTP failures as ServerError,
 * and fetch failures (offline, DNS, CORS) as the raw TypeError.
 */
function getErrorMessage(error: unknown): string {
  if (CombinedGraphQLErrors.is(error)) {
    const message = error.errors[0]?.message ?? '';
    return GRAPHQL_ERROR_MESSAGES[message] ?? DEFAULT_GRAPHQL_ERROR;
  }

  if (ServerError.is(error) || error instanceof TypeError) {
    return NETWORK_ERROR;
  }

  if (error instanceof Error && error.message) {
    return GENERIC_LOGIN_ERROR;
  }

  return UNKNOWN_ERROR;
}

export async function login(username: string, password: string) {
  try {
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: new HttpLink({
        uri: process.env.NEXT_PUBLIC_GRAPHQL_URL,
        credentials: 'include', // Include cookies in requests
      }),
    });

    const { data } = await client.mutate<{
      loginWithCookies: { status: string };
    }>({
      mutation: LOGIN_USER,
      variables: { username, password },
    });

    const loginResult = data!.loginWithCookies;

    if (loginResult.status !== 'SUCCESS') {
      throw new Error(
        'Innlogging mislyktes. Vennligst sjekk dine opplysninger og prøv igjen.',
      );
    }

    // On successful login, cookies are automatically set by the server
    return { success: true, status: loginResult.status };
  } catch (error: unknown) {
    const userFriendlyMessage = getErrorMessage(error);
    throw new Error(userFriendlyMessage);
  }
}

/*
export async function logout() {
  // For cookie-based auth, we might need a logout mutation
  // For now, we can clear any client-side state
  if (typeof window !== 'undefined') {
    // Redirect to login or home page after logout
    window.location.href = '/';
  }
}
*/

