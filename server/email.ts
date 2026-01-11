import { Resend } from 'resend';

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key)) {
    throw new Error('Resend not connected');
  }
  return { apiKey: connectionSettings.settings.api_key, fromEmail: connectionSettings.settings.from_email };
}

export async function getResendClient() {
  const { apiKey, fromEmail } = await getCredentials();
  return {
    client: new Resend(apiKey),
    fromEmail
  };
}

export async function sendStoryEmail(
  toEmail: string,
  storyTitle: string,
  protagonistName: string,
  pdfBuffer: Buffer
): Promise<void> {
  const { client, fromEmail } = await getResendClient();
  
  await client.emails.send({
    from: fromEmail || 'Story Generator <onboarding@resend.dev>',
    to: toEmail,
    subject: `Your Story: ${storyTitle}`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #6366f1; text-align: center;">Your Story is Ready!</h1>
        <p style="font-size: 16px; color: #374151; text-align: center;">
          We've attached your personalized story featuring <strong>${protagonistName}</strong>.
        </p>
        <div style="background: linear-gradient(135deg, #fef3c7 0%, #fce7f3 100%); padding: 20px; border-radius: 12px; margin: 20px 0;">
          <h2 style="color: #7c3aed; margin: 0; text-align: center;">${storyTitle}</h2>
        </div>
        <p style="font-size: 14px; color: #6b7280; text-align: center;">
          Open the attached PDF to enjoy your illustrated story!
        </p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
        <p style="font-size: 12px; color: #9ca3af; text-align: center;">
          Created with Kids Story Generator
        </p>
      </div>
    `,
    attachments: [
      {
        filename: `${storyTitle.replace(/[^a-z0-9]/gi, '_')}.pdf`,
        content: pdfBuffer.toString('base64'),
      }
    ]
  });
}
