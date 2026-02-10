/**
 * Phase 2: Create test user for authentication testing
 * Run: node scripts/create-test-user.js <username> <password> <role>
 * Example: node scripts/create-test-user.js admin password123 ACCOUNTANT
 */

const bcrypt = require('bcrypt');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './api/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: SUPABASE_URL and SUPABASE_ANON_KEY must be set in api/.env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const [username, password, role] = process.argv.slice(2);

if (!username || !password || !role) {
  console.error('Usage: node scripts/create-test-user.js <username> <password> <role>');
  console.error('Roles: RECEPTIONIST, MANAGER, STOREKEEPER, ACCOUNTANT');
  process.exit(1);
}

const validRoles = ['RECEPTIONIST', 'MANAGER', 'STOREKEEPER', 'ACCOUNTANT'];
if (!validRoles.includes(role)) {
  console.error(`Error: Invalid role. Must be one of: ${validRoles.join(', ')}`);
  process.exit(1);
}

async function createUser() {
  try {
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Insert user
    const { data, error } = await supabase
      .from('users')
      .insert({
        username: username.trim(),
        password_hash: passwordHash,
        role: role,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        console.error(`Error: Username "${username}" already exists`);
      } else {
        console.error('Error creating user:', error.message);
      }
      process.exit(1);
    }

    console.log('✅ User created successfully!');
    console.log(`   Username: ${data.username}`);
    console.log(`   Role: ${data.role}`);
    console.log(`   ID: ${data.id}`);
  } catch (err) {
    console.error('Unexpected error:', err);
    process.exit(1);
  }
}

createUser();
