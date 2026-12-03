#!/usr/bin/env node
/**
 * Lists admin accounts or resets an existing admin's password via Supabase Auth.
 *
 *   npm run admin:reset
 *     -> lists all profiles with role = 'admin' and their Auth email addresses
 *
 *   npm run admin:reset -- admin@example.com "new-strong-password"
 *     -> resets the password for that admin user (min 12 chars)
 */
import { createClient } from "@supabase/supabase-js";

const [email, newPassword] = process.argv.slice(2);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error(
    "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be set.\n" +
      "Make sure .env.local exists in the project root.",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: usersData, error: usersError } = await supabase.auth.admin.listUsers({
  page: 1,
  perPage: 1000,
});
if (usersError) {
  console.error(`Failed to list auth users: ${usersError.message}`);
  process.exit(1);
}

const users = usersData?.users ?? [];

if (!email) {
  const { data: admins, error: profilesError } = await supabase
    .from("profiles")
    .select("id, full_name, created_at")
    .eq("role", "admin")
    .order("created_at", { ascending: true });

  if (profilesError) {
    console.error(`Failed to read admin profiles: ${profilesError.message}`);
    process.exit(1);
  }

  const emailById = new Map(users.map((user) => [user.id, user.email ?? "(no email)"]));

  if (!admins || admins.length === 0) {
    console.log("No admin accounts found in profiles.");
    process.exit(0);
  }

  console.log("Admin accounts:");
  for (const admin of admins) {
    console.log(`- ${emailById.get(admin.id) ?? "(missing auth user)"} | ${admin.full_name ?? "Unnamed"} | ${admin.id}`);
  }
  console.log('\nTo reset a password, run:\n  npm run admin:reset -- <email> "<new-password-min-12-chars>"');
  process.exit(0);
}

if (!newPassword || newPassword.length < 12) {
  console.error("Usage: npm run admin:reset -- <email> <new-password>\nPassword must be at least 12 characters.");
  process.exit(1);
}

const match = users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
if (!match) {
  console.error(`No Supabase Auth user found for ${email}. Run npm run admin:create to create a new admin.`);
  process.exit(1);
}

const { error: updateError } = await supabase.auth.admin.updateUserById(match.id, {
  password: newPassword,
  email_confirm: true,
});
if (updateError) {
  console.error(`Failed to update password: ${updateError.message}`);
  process.exit(1);
}

const { error: roleError } = await supabase
  .from("profiles")
  .update({ role: "admin" })
  .eq("id", match.id);
if (roleError) {
  console.error(`Password updated, but failed to ensure role='admin': ${roleError.message}`);
  process.exit(1);
}

console.log(`Password updated and admin role verified for ${match.email}.`);
