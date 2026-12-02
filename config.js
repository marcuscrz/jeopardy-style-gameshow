// Editable game constants. Shared by the server and the React app.
// Restart `npm start` after changing these.

export const APP_NAME = 'APU GDGoC Gameshow';

// Points added per row: row 1 = 100, row 2 = 200, ...
export const POINT_STEP = 100;

// Increment used by the +/- buttons next to each team.
export const SCORE_STEP = 100;

export const MIN_TEAMS = 2;
export const MAX_TEAMS = 6;

export const MIN_CATEGORIES = 1;
export const MAX_CATEGORIES = 7;

export const MIN_ROWS = 1;
export const MAX_ROWS = 7;

export const MAX_IMAGE_MB = 10;
export const ALLOWED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

export const SERVER_PORT = 3001;
export const WEB_PORT = 5173;
