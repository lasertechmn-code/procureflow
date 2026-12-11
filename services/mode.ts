/** True in the shareable single-file build (`npm run build:html`): read-only, no sign-in, data from the bundle. */
export const IS_VIEWER = import.meta.env.MODE === 'viewer';
