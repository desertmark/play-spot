// Script: get-supabase-token.js
// Usage: node scripts/get-supabase-token.js <email> <password>

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const TEST_USER_EMAIL = process.env.TEST_USER_EMAIL || 'test@example.com';
const TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD || 'Test1234!';

const [,, email = TEST_USER_EMAIL, password = TEST_USER_PASSWORD] = process.argv;

if (!email || !password) {
  console.error('Usage: node scripts/get-supabase-token.js <email> <password>');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function main() {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
  if (!data.session) {
    console.error('No session returned.');
    process.exit(1);
  }
  console.log('Access token:', data.session.access_token);
}

main();
