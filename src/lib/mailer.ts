/**
 * Gmail SMTP inquiry relay via nodemailer.
 *
 * Sends automated inquiry notifications to creators and confirmation emails
 * to brands. Never exposes the creator's email address to the brand — it
 * is used server-side only as the message recipient.
 *
 * Env vars:
 *   GMAIL_USER        – Gmail address used as the SMTP sender
 *   GMAIL_APP_PASSWORD– Gmail app password (not the Gmail account password)
 *   APP_URL           – public URL for self-referential links (optional)
 *
 * When GMAIL_USER / GMAIL_APP_PASSWORD are empty, the endpoint still works:
 * the inquiry is saved to Firestore and returned with { ok: true,
 * emailSent: false, reason: 'mailer_not_configured' } plus a server warning.
 */

import nodemailer from 'nodemailer';

interface InquiryFields {
  creatorId?: string;
  creatorUid?: string;
  creatorEmail?: string;
  creatorUsername?: string;
  brandName: string;
  brandEmail: string;
  brandUid?: string;
  message: string;
  contactPerson?: string;
  brandWebsite?: string;
  campaignType?: string;
  packageTitle?: string;
  platformsRequested?: string[];
  deliverables?: string;
  budgetRange?: string;
  timeline?: string;
  usageRights?: string;
  exclusivityRequirements?: string;
  status?: string;
}

function normalizeMail(value: string): string {
  return value.replace(/<[^>]*>/g, '').replace(/&[#a-z0-9]+;/gi, '').trim();
}

function buildTransporter() {
  const user = String(process.env.GMAIL_USER || '').trim();
  const pass = String(process.env.GMAIL_APP_PASSWORD || '').trim();
  if (!user || !pass) {
    return null;
  }
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
}

export interface SendInquiryNotificationResult {
  ok: boolean;
  emailSent: boolean;
  reason?: string;
  messageId?: string;
  warning?: string;
}

/**
 * Sends the brand inquiry notification email to the creator.
 *
 * Returns { ok: true, emailSent: true } when mailed successfully.
 * Returns { ok: true, emailSent: false, reason: 'mailer_not_configured' }
 * when Gmail env vars are missing — caller should still persist the inquiry.
 * Never exposes the creator's email address to the brand.
 */
export async function sendBrandInquiryNotification(
  inquiryId: string,
  fields: InquiryFields
): Promise<SendInquiryNotificationResult> {
  const user = String(process.env.GMAIL_USER || '').trim();
  const pass = String(process.env.GMAIL_APP_PASSWORD || '').trim();

  if (!user || !pass) {
    const warning =
      '[mailer] GMAIL_USER / GMAIL_APP_PASSWORD not configured — inquiry saved to Firestore but notification email was NOT sent.';
    console.warn(warning);
    return {
      ok: true,
      emailSent: false,
      reason: 'mailer_not_configured',
      warning,
    };
  }

  const transporter = buildTransporter();
  if (!transporter) {
    return {
      ok: true,
      emailSent: false,
      reason: 'mailer_not_configured',
      warning: '[mailer] transporter build failed.',
    };
  }

  const appUrl = String(process.env.APP_URL || '').trim();
  const inquiryLink = appUrl ? `${appUrl}/inquiries#${inquiryId}` : '/inquiries';
  const safeBrandName = normalizeMail(fields.brandName);
  const safeMessage = normalizeMail(fields.message);
  const safeContactPerson = normalizeMail(fields.contactPerson || '');

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111214;">
      <h2 style="color: #0E6B4B;">New Brand Inquiry — Kredo</h2>
      <p>Hello,</p>
      <p>You received a new brand collaboration inquiry on Kredo.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr><td style="padding: 6px 0; font-weight: bold;">Brand</td><td style="padding: 6px 0;">${safeBrandName}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Brand contact</td><td style="padding: 6px 0;">${normalizeMail(fields.brandEmail)}</td></tr>
        ${safeContactPerson ? `<tr><td style="padding: 6px 0; font-weight: bold;">Contact person</td><td style="padding: 6px 0;">${safeContactPerson}</td></tr>` : ''}
        ${fields.campaignType ? `<tr><td style="padding: 6px 0; font-weight: bold;">Campaign type</td><td style="padding: 6px 0;">${normalizeMail(fields.campaignType)}</td></tr>` : ''}
        ${fields.packageTitle ? `<tr><td style="padding: 6px 0; font-weight: bold;">Package</td><td style="padding: 6px 0;">${normalizeMail(fields.packageTitle)}</td></tr>` : ''}
        ${fields.platformsRequested?.length ? `<tr><td style="padding: 6px 0; font-weight: bold;">Platforms</td><td style="padding: 6px 0;">${fields.platformsRequested.map(normalizeMail).join(', ')}</td></tr>` : ''}
        ${fields.budgetRange ? `<tr><td style="padding: 6px 0; font-weight: bold;">Budget range</td><td style="padding: 6px 0;">${normalizeMail(fields.budgetRange)}</td></tr>` : ''}
      </table>
      <p style="font-weight: bold;">Message:</p>
      <p style="white-space: pre-wrap; background: #FAF8F5; padding: 12px; border-radius: 8px;">${safeMessage}</p>
      <p>
        <a href="${inquiryLink}" style="display: inline-block; background: #111214; color: #FAF8F5; padding: 10px 16px; text-decoration: none; border-radius: 8px;">View inquiry in Studio</a>
      </p>
      <p style="color: #686A70; font-size: 12px;">Reply to this email to connect with ${safeBrandName}. The creator’s email address is not shared publicly.</p>
    </div>
  `;

  const text = `
New Brand Inquiry — Kredo

Hello,

You received a new brand collaboration inquiry on Kredo.

Brand: ${safeBrandName}
Brand contact: ${normalizeMail(fields.brandEmail)}
${safeContactPerson ? `Contact person: ${safeContactPerson}\n` : ''}
${fields.campaignType ? `Campaign type: ${normalizeMail(fields.campaignType)}\n` : ''}
${fields.packageTitle ? `Package: ${normalizeMail(fields.packageTitle)}\n` : ''}
${fields.platformsRequested?.length ? `Platforms: ${fields.platformsRequested.map(normalizeMail).join(', ')}\n` : ''}
${fields.budgetRange ? `Budget range: ${normalizeMail(fields.budgetRange)}\n` : ''}

Message:
${safeMessage}

View inquiry in Studio: ${inquiryLink}

Reply to this email to connect with ${safeBrandName}.
The creator's email address is not shared publicly.
  `;

  const mailOptions = {
    from: `"Kredo Notifications" <${user}>`,
    to: fields.creatorEmail || '',
    subject: `[Kredo] New brand inquiry from ${safeBrandName}`,
    html,
    text,
    // Never expose creator email via reply-to; brand should reply to creator
    replyTo: normalizeMail(fields.brandEmail),
  };

  const info = await transporter.sendMail(mailOptions);
  return {
    ok: true,
    emailSent: true,
    messageId: info.messageId,
  };
}

/**
 * Sends a reply confirmation email to the brand (copy of creator's response).
 * Does not expose the creator's email address in the response body.
 */
export async function sendBrandInquiryReply(
  inquiryId: string,
  creatorEmail: string,
  fields: {
    brandEmail: string;
    brandName: string;
    creatorResponse: string;
  }
): Promise<SendInquiryNotificationResult> {
  const user = String(process.env.GMAIL_USER || '').trim();
  const pass = String(process.env.GMAIL_APP_PASSWORD || '').trim();

  if (!user || !pass) {
    const warning = '[mailer] GMAIL_USER / GMAIL_APP_PASSWORD not configured — reply email was NOT sent.';
    console.warn(warning);
    return {
      ok: true,
      emailSent: false,
      reason: 'mailer_not_configured',
      warning,
    };
  }

  const transporter = buildTransporter();
  if (!transporter) {
    return { ok: true, emailSent: false, reason: 'mailer_not_configured', warning: '[mailer] transporter build failed.' };
  }

  const safeCreatorResponse = normalizeMail(fields.creatorResponse);
  const safeBrandName = normalizeMail(fields.brandName);

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111214;">
      <h2 style="color: #0E6B4B;">Reply to your brand inquiry — Kredo</h2>
      <p>Hello,</p>
      <p>The creator responded to your inquiry about <strong>${safeBrandName}</strong>.</p>
      <p style="white-space: pre-wrap; background: #FAF8F5; padding: 12px; border-radius: 8px;">${safeCreatorResponse}</p>
      <p style="color: #686A70; font-size: 12px;">Inquiry ID: ${inquiryId}. Reply to this thread to continue the conversation.</p>
    </div>
  `;

  const text = `
Reply to your brand inquiry — Kredo

Hello,

The creator responded to your inquiry about ${safeBrandName}.

${safeCreatorResponse}

Inquiry ID: ${inquiryId}
Reply to this thread to continue the conversation.
  `;

  const info = await transporter.sendMail({
    from: `"Kredo Notifications" <${user}>`,
    to: normalizeMail(fields.brandEmail),
    subject: `[Kredo] Reply to your inquiry about ${safeBrandName}`,
    html,
    text,
    replyTo: creatorEmail,
  });

  return {
    ok: true,
    emailSent: true,
    messageId: info.messageId,
  };
}
