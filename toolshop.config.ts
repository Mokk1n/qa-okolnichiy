// The only place where the addresses of the versions are set.
// The same test suite runs on both versions; the project name (v5 | with-bugs) selects the version.
export type VersionName = 'v5' | 'with-bugs';
 
export const VERSIONS: Record<VersionName, { ui: string; api: string }> = {
  'v5': {
    ui: 'https://practicesoftwaretesting.com',
    api: 'https://api.practicesoftwaretesting.com',
  },
  'with-bugs': {
    ui: 'https://with-bugs.practicesoftwaretesting.com',
    api: 'https://api-with-bugs.practicesoftwaretesting.com',
  },
};
