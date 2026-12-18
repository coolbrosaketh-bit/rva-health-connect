/**
 * Public settings for the care navigator backend (Supabase).
 *
 * The anon key is meant to be public: it is the same for every visitor, and the database
 * only lets it READ the directory (row-level security blocks every write). The AI key the
 * navigator uses never reaches the browser; it lives in the Edge Function's secrets.
 */
export const NAVIGATOR = {
  endpoint: 'https://rqlcvvpwkelilzkjzedh.supabase.co/functions/v1/navigator',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJxbGN2dnB3a2VsaWx6a2p6ZWRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1NjQxMzQsImV4cCI6MjExMzE0MDEzNH0.ED2I33gSBz1quCdldQO24_wLrtT10Z70qFUQ-2s0Uks',
  timeoutMs: 25000,
};
