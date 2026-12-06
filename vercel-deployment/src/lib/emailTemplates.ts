// Plain, short, text-first templates -- no HTML, no marketing styling. Each
// returns {subject, text} for src/lib/email.ts's sendEmail().

export function welcomeEmail(params: { name: string | null }): { subject: string; text: string } {
  const greeting = params.name ? `Hi ${params.name},` : "Hi,";
  const onboardingUrl = process.env.ONBOARDING_GUIDE_URL || "";
  return {
    subject: "Welcome to MultiLLM",
    text: [
      greeting,
      "",
      "Thanks for signing up for MultiLLM -- one prompt, run across several LLMs using your own provider keys, with the answers compared side by side. Add at least one provider key under Dashboard, Provider Keys to run your first query.",
      onboardingUrl ? `Get started here: ${onboardingUrl}` : "",
      "",
      "If you have any questions, just reply to this email.",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export function teamInviteEmail(params: { inviterName: string | null; role: "admin" | "member"; inviteUrl: string }): {
  subject: string;
  text: string;
} {
  const inviter = params.inviterName || "Someone";
  return {
    subject: `${inviter} invited you to their MultiLLM team`,
    text: [
      `${inviter} has invited you to join their MultiLLM team as a${params.role === "admin" ? "n admin" : " member"}.`,
      "Accepting shares their plan and client projects -- sign in (or create a free account with this same email) and open the link below to join:",
      "",
      params.inviteUrl,
      "",
      "This link expires in 7 days. If you weren't expecting this, you can ignore this email.",
    ].join("\n"),
  };
}
