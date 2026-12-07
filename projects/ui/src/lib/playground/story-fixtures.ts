/*
 * FAKE data only for Storybook and the component tests.
 * ⚠ Only for stories and tests: components never import from here.
 */

export interface Country {
  code: string;
  name: string;
  flag: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  role: 'admin' | 'editor' | 'viewer';
  blocked?: boolean;
}

// 20 countries: enough to see the dropdown scroll
export const COUNTRIES: Country[] = [
  { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { code: 'CL', name: 'Chile', flag: '🇨🇱' },
  { code: 'CO', name: 'Colombia', flag: '🇨🇴' },
  { code: 'CR', name: 'Costa Rica', flag: '🇨🇷' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'EC', name: 'Ecuador', flag: '🇪🇨' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'IE', name: 'Ireland', flag: '🇮🇪' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱' },
  { code: 'PE', name: 'Peru', flag: '🇵🇪' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹' },
  { code: 'SE', name: 'Sweden', flag: '🇸🇪' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'UY', name: 'Uruguay', flag: '🇺🇾' },
];

export const LANGUAGES = ['English', 'Español', 'Français', 'Deutsch', 'Português', 'Italiano'];

const USERS: User[] = [
  { id: 1, name: 'Pepe Pérez', email: 'pepe@example.com', avatar: null, role: 'admin' },
  { id: 2, name: 'María José Gómez', email: 'mjose@example.com', avatar: null, role: 'editor' },
  { id: 3, name: 'Álvaro Martín', email: 'alvaro@example.com', avatar: null, role: 'editor' },
  { id: 4, name: 'Lucía Fernández', email: 'lucia@example.com', avatar: null, role: 'viewer' },
  {
    id: 5,
    name: 'Jorge Ruiz',
    email: 'jorge@example.com',
    avatar: null,
    role: 'viewer',
    blocked: true,
  },
  { id: 6, name: 'Carmen López', email: 'carmen@example.com', avatar: null, role: 'admin' },
  { id: 7, name: 'John Doe', email: 'john@example.com', avatar: null, role: 'admin' },
  { id: 8, name: 'Elena Sánchez', email: 'elena@example.com', avatar: null, role: 'viewer' },
];

/**
 * Fake "API": takes 500 ms and filters on the "server". It honours abortSignal,
 * as fetch would: if the user keeps typing, the previous request is cancelled.
 */
export function fakeSearchUsers(query: string, abortSignal: AbortSignal): Promise<User[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const needle = query.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      resolve(
        USERS.filter((user) =>
          `${user.name} ${user.email}`
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .toLowerCase()
            .includes(needle),
        ),
      );
    }, 500);
    abortSignal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(abortSignal.reason);
    });
  });
}

/** What GET /assignments/current would return when editing: the id and, separately, the full user. */
export const SAVED_ASSIGNMENT = {
  countryCode: 'ES',
  language: 'Español',
  ownerId: 7,
  owner: USERS[6]!,
};
