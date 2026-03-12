/**
 * Resend email utility.
 * All transactional emails go through this module.
 * Import and call these functions from server actions only.
 */

import { Resend } from "resend";

// Resend client is lazily initialised to avoid crashing at import time
// when RESEND_API_KEY is not yet set (e.g. during build).
function getResendClient(): Resend {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    throw new Error("RESEND_API_KEY environment variable is not set");
  }
  return new Resend(key);
}

const FROM_ADDRESS =
  process.env.EMAIL_FROM ?? "BrandBridge <noreply@brandbridge.io>";

// ─── Email send helper ────────────────────────────────────────────────────────

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

async function sendEmail(opts: SendEmailOptions): Promise<void> {
  const resend = getResendClient();
  const { error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
  });
  if (error) {
    console.error("Resend send error:", error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
}

// ─── Transactional templates ──────────────────────────────────────────────────

export async function sendWelcomeEmail(opts: {
  to: string;
  display_name: string;
}): Promise<void> {
  await sendEmail({
    to: opts.to,
    subject: "Welcome to BrandBridge",
    html: `
      <p>Hi ${opts.display_name},</p>
      <p>Welcome to BrandBridge — the marketplace for creator brands, digital audience assets, and media businesses.</p>
      <p>You can now browse listings, save favorites, and make offers.</p>
      <p>The BrandBridge Team</p>
    `,
  });
}

export async function sendListingApprovedEmail(opts: {
  to: string;
  display_name: string;
  listing_title: string;
  listing_url: string;
}): Promise<void> {
  await sendEmail({
    to: opts.to,
    subject: "Your listing is now live on BrandBridge",
    html: `
      <p>Hi ${opts.display_name},</p>
      <p>Great news — your listing <strong>${opts.listing_title}</strong> has been approved and is now live on BrandBridge.</p>
      <p><a href="${opts.listing_url}">View your listing</a></p>
      <p>The BrandBridge Team</p>
    `,
  });
}

export async function sendListingRejectedEmail(opts: {
  to: string;
  display_name: string;
  listing_title: string;
  rejection_reason: string;
}): Promise<void> {
  await sendEmail({
    to: opts.to,
    subject: "Your BrandBridge listing needs changes",
    html: `
      <p>Hi ${opts.display_name},</p>
      <p>Your listing <strong>${opts.listing_title}</strong> was not approved for the following reason:</p>
      <blockquote>${opts.rejection_reason}</blockquote>
      <p>Please update your listing and resubmit for review.</p>
      <p>The BrandBridge Team</p>
    `,
  });
}

export async function sendNewOfferEmail(opts: {
  to: string;
  display_name: string;
  listing_title: string;
  offer_amount_formatted: string;
  offer_url: string;
}): Promise<void> {
  await sendEmail({
    to: opts.to,
    subject: `New offer on "${opts.listing_title}"`,
    html: `
      <p>Hi ${opts.display_name},</p>
      <p>You have received a new offer of <strong>${opts.offer_amount_formatted}</strong> on your listing <strong>${opts.listing_title}</strong>.</p>
      <p><a href="${opts.offer_url}">Review the offer</a></p>
      <p>The BrandBridge Team</p>
    `,
  });
}

export async function sendOfferAcceptedEmail(opts: {
  to: string;
  display_name: string;
  listing_title: string;
  transaction_url: string;
}): Promise<void> {
  await sendEmail({
    to: opts.to,
    subject: `Your offer on "${opts.listing_title}" was accepted`,
    html: `
      <p>Hi ${opts.display_name},</p>
      <p>Your offer on <strong>${opts.listing_title}</strong> has been accepted.</p>
      <p>You can now proceed with the transfer process.</p>
      <p><a href="${opts.transaction_url}">View transaction</a></p>
      <p>The BrandBridge Team</p>
    `,
  });
}

export async function sendNewMessageEmail(opts: {
  to: string;
  display_name: string;
  sender_name: string;
  preview: string;
  conversation_url: string;
}): Promise<void> {
  await sendEmail({
    to: opts.to,
    subject: `New message from ${opts.sender_name}`,
    html: `
      <p>Hi ${opts.display_name},</p>
      <p><strong>${opts.sender_name}</strong> sent you a message:</p>
      <blockquote>${opts.preview}</blockquote>
      <p><a href="${opts.conversation_url}">Reply</a></p>
      <p>The BrandBridge Team</p>
    `,
  });
}

export async function sendDisputeOpenedEmail(opts: {
  to: string;
  display_name: string;
  transaction_id: string;
  dispute_url: string;
}): Promise<void> {
  await sendEmail({
    to: opts.to,
    subject: "A dispute has been opened on your transaction",
    html: `
      <p>Hi ${opts.display_name},</p>
      <p>A dispute has been opened on transaction <strong>${opts.transaction_id}</strong>.</p>
      <p>Our team will review it shortly. You may also add additional context.</p>
      <p><a href="${opts.dispute_url}">View dispute</a></p>
      <p>The BrandBridge Team</p>
    `,
  });
}
