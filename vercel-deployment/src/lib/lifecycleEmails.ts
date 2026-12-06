import { sendEmail } from "@/lib/email";
import { welcomeEmail } from "@/lib/emailTemplates";
import { tryClaimLifecycleEmail, releaseLifecycleEmailClaim } from "@/lib/supabase/services";

// Claims the slot, then sends -- if the send itself throws (missing Resend
// config, Resend outage, etc.), releases the claim so a later attempt isn't
// permanently blocked by a send that never actually happened. Rethrows so
// each call site's existing catch/log behavior is unchanged.
async function sendClaimedEmail(
  userId: string,
  emailType: string,
  periodKey: string,
  build: () => { subject: string; text: string },
  to: string
): Promise<void> {
  const claimed = await tryClaimLifecycleEmail(userId, emailType, periodKey);
  if (!claimed) return;
  try {
    const { subject, text } = build();
    await sendEmail({ to, subject, text });
  } catch (err) {
    await releaseLifecycleEmailClaim(userId, emailType, periodKey);
    throw err;
  }
}

interface ProfileLike {
  id: string;
  email: string;
  name: string | null;
  plan: string;
}

export async function sendWelcomeEmailOnce(profile: ProfileLike): Promise<void> {
  await sendClaimedEmail(profile.id, "welcome", "once", () => welcomeEmail({ name: profile.name }), profile.email);
}
