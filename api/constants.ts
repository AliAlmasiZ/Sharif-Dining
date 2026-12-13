export const API_BASE_URL = "https://setad.dining.sharif.edu/rest";
export const API_ORIGIN = "https://setad.dining.sharif.edu";

// Public mobile-client client_id:client_secret from the official app
export const BASIC_AUTH = "Basic c2FtYWQtbW9iaWxlOnNhbWFkLW1vYmlsZS1zZWNyZXQ=";

export const STORAGE_KEYS = {
  TOKEN: "dining_token",
  USER: "dining_user",
  HIDDEN_SELFS: "dining_hidden_selfs",
  MATRIX_ORIENTATION: "dining_matrix_orientation",
  THEME: "dining_theme",
} as const;
