import { isApiError } from './api-error';

/*
 * Texts for the common wx-api errors, by their stable `code`. They have the shape of the
 * `provideI18n` messages of `@wernyx/ui`, but do not depend on it: the app merges them with its own.
 *
 *   provideI18n({ en: { ...API_EN, ...APP_EN }, es: { ...API_ES, ...APP_ES } })
 *   i18n.t(apiErrorKey(error))
 *
 * Conflicts (`409`) have codes specific to each application (`email_taken`…): they are added to the
 * app's `api.errors` with the same format.
 */
export const API_EN = {
  api: {
    errors: {
      generic: 'Something went wrong. Please try again.',
      network_error: 'Could not reach the server. Check your connection.',
      unexpected_response: 'The server sent an unexpected response.',
      unauthorized: 'Your session has expired. Please sign in again.',
      forbidden: 'You do not have permission to do this.',
      account_not_linked:
        'Your sign-in is valid, but it is not linked to an account in this application.',
      not_found: 'It does not exist or you do not have access to it.',
      validation_error: 'Some fields are not valid.',
      invalid_json: 'The request could not be read.',
      invalid_query: 'The request has invalid parameters.',
      invalid_path: 'The address is not valid.',
      invalid_cursor: 'The list has changed. Reload it to continue.',
      payload_too_large: 'The data you sent is too large.',
      unsupported_media_type: 'The data format is not supported.',
      request_timeout: 'The server took too long to respond.',
      internal_error: 'The server failed. Please try again later.',
      service_unavailable: 'The service is temporarily unavailable. Please try again shortly.',
      authentication_unavailable: 'Sign-in is temporarily unavailable. Please try again shortly.',
    },
    issues: {
      length: 'Invalid length.',
      range: 'Value out of the allowed range.',
      email: 'Invalid email address.',
      url: 'Invalid URL.',
      required: 'Required.',
      invalid_type: 'Invalid value type.',
      invalid_value: 'Invalid value.',
      unknown_field: 'Unknown field.',
      non_control_character: 'Contains characters that are not allowed, such as tabs.',
    },
    /**
     * Texts with the limit: for the browser's own checks (`bodyRules`) and for the server's `length` and
     * `range` issues, whose `params` carry it. `{n, plural, other {#}}` formats the number per language.
     */
    limits: {
      minLength: '{min, plural, one {At least # character.} other {At least # characters.}}',
      maxLength: '{max, plural, one {At most # character.} other {At most # characters.}}',
      lengthBetween:
        '{max, plural, one {Between {min} and # character.} other {Between {min} and # characters.}}',
      lengthEqual: '{equal, plural, one {Exactly # character.} other {Exactly # characters.}}',
      min: 'Minimum {min, plural, other {#}}.',
      max: 'Maximum {max, plural, other {#}}.',
      between: 'Between {min, plural, other {#}} and {max, plural, other {#}}.',
      greaterThan: 'Greater than {min, plural, other {#}}.',
      lessThan: 'Less than {max, plural, other {#}}.',
    },
  },
};

export const API_ES: typeof API_EN = {
  api: {
    errors: {
      generic: 'Algo ha fallado. Inténtalo de nuevo.',
      network_error: 'No se pudo conectar con el servidor. Revisa la conexión.',
      unexpected_response: 'El servidor ha enviado una respuesta inesperada.',
      unauthorized: 'La sesión ha caducado. Vuelve a entrar.',
      forbidden: 'No tienes permiso para hacer esto.',
      account_not_linked:
        'Tu acceso es válido, pero no está vinculado a ninguna cuenta de esta aplicación.',
      not_found: 'No existe o no tienes acceso.',
      validation_error: 'Hay campos que no son válidos.',
      invalid_json: 'No se pudo leer la petición.',
      invalid_query: 'La petición tiene parámetros no válidos.',
      invalid_path: 'La dirección no es válida.',
      invalid_cursor: 'El listado ha cambiado. Recárgalo para continuar.',
      payload_too_large: 'Los datos enviados son demasiado grandes.',
      unsupported_media_type: 'El formato de los datos no es compatible.',
      request_timeout: 'El servidor ha tardado demasiado en responder.',
      internal_error: 'El servidor ha fallado. Inténtalo más tarde.',
      service_unavailable: 'El servicio no está disponible ahora. Inténtalo en un momento.',
      authentication_unavailable: 'El acceso no está disponible ahora. Inténtalo en un momento.',
    },
    issues: {
      length: 'Longitud no válida.',
      range: 'Valor fuera del rango permitido.',
      email: 'Correo electrónico no válido.',
      url: 'URL no válida.',
      required: 'Obligatorio.',
      invalid_type: 'Tipo de valor no válido.',
      invalid_value: 'Valor no válido.',
      unknown_field: 'Campo desconocido.',
      non_control_character: 'Contiene caracteres no permitidos, como tabuladores.',
    },
    limits: {
      minLength: '{min, plural, one {Al menos # carácter.} other {Al menos # caracteres.}}',
      maxLength: '{max, plural, one {Como máximo # carácter.} other {Como máximo # caracteres.}}',
      lengthBetween:
        '{max, plural, one {Entre {min} y # carácter.} other {Entre {min} y # caracteres.}}',
      lengthEqual:
        '{equal, plural, one {Exactamente # carácter.} other {Exactamente # caracteres.}}',
      min: 'Mínimo {min, plural, other {#}}.',
      max: 'Máximo {max, plural, other {#}}.',
      between: 'Entre {min, plural, other {#}} y {max, plural, other {#}}.',
      greaterThan: 'Mayor que {min, plural, other {#}}.',
      lessThan: 'Menor que {max, plural, other {#}}.',
    },
  },
};

export type ApiErrorCode = keyof typeof API_EN.api.errors;
export type ApiIssueCode = keyof typeof API_EN.api.issues;
export type ApiLimitKind = keyof typeof API_EN.api.limits;

/**
 * Text key for an error. `known` adds the app's conflict codes
 * (`apiErrorKey(error, ['email_taken'])` → `api.errors.email_taken`).
 */
export function apiErrorKey<const Extra extends string = never>(
  error: unknown,
  known: readonly Extra[] = [],
): `api.errors.${ApiErrorCode | Extra}` {
  const code = isApiError(error) ? error.code : 'generic';
  if (code in API_EN.api.errors) return `api.errors.${code as ApiErrorCode}`;
  const extra = known.find((candidate) => candidate === code);
  return extra === undefined ? 'api.errors.generic' : `api.errors.${extra}`;
}

/**
 * Text key for a field problem, or null if the code has no text. `known` adds the app's own issue codes
 * (a custom validator in the API), with their texts in the app's `api.issues`:
 * `apiIssueKey('dates', ['dates'])` → `api.issues.dates`.
 */
export function apiIssueKey<const Extra extends string = never>(
  code: string,
  known: readonly Extra[] = [],
): `api.issues.${ApiIssueCode | Extra}` | null {
  if (code in API_EN.api.issues) return `api.issues.${code as ApiIssueCode}`;
  const extra = known.find((candidate) => candidate === code);
  return extra === undefined ? null : `api.issues.${extra}`;
}
