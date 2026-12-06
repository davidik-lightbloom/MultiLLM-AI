#!/usr/bin/env node
// One-off script for browser-testing the teams feature UI live. See git
// history / memory for context. NOT meant to be committed -- delete after.
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SITE_URL = "https://www.multillm.link";

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const STAMP = Date.now();
const OWNER_EMAIL = `david.i.k+teamuiowner${STAMP}@lightbloom.ai`;
const MEMBER_EMAIL = `david.i.k+teamuimember${STAMP}@lightbloom.ai`;

async function createConfirmedUser(email) {
  const { data, error } = await supabase.auth.admin.createUser({
    email, email_confirm: true, user_metadata: { name: email.split("@")[0] },
  });
  if (error || !data.user) { console.error(error?.message); process.exit(1); }
  return data.user.id;
}

async function signInLink(email) {
  const { data, error } = await supabase.auth.admin.generateLink({
    type: "magiclink", email, options: { redirectTo: `${SITE_URL}/dashboard` },
  });
  if (error || !data) { console.error(error?.message); process.exit(1); }
  return `${SITE_URL}/auth/confirm?token_hash=${data.properties.hashed_token}&type=magiclink&next=/dashboard`;
}

const ownerId = await createConfirmedUser(OWNER_EMAIL);
const memberId = await createConfirmedUser(MEMBER_EMAIL);
await supabase.from("profiles").update({ plan: "pro" }).eq("id", ownerId);

console.log(JSON.stringify({
  ownerId, memberId, ownerEmail: OWNER_EMAIL, memberEmail: MEMBER_EMAIL,
  ownerLink: await signInLink(OWNER_EMAIL),
  memberLink: await signInLink(MEMBER_EMAIL),
}, null, 2));
