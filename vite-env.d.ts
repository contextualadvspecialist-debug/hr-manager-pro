interface ImportMetaEnv {
  readonly VITE_GOOGLE_SCRIPT_URL?: string;
  readonly VITE_CONTACTS_SHEET_URL?: string;
  readonly VITE_CONTACTS_SPREADSHEET_ID?: string;
  readonly VITE_INCOME_SHEET_URL?: string;
  readonly VITE_TARIFFS_SHEET_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
