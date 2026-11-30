import nodemailer from 'nodemailer'

export function smtpConfigured() {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim())
}

function gmailTransport() {
  if (!smtpConfigured()) throw new Error('Gmail SMTP is not configured.')
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: process.env.SMTP_USER.trim(),
      pass: process.env.SMTP_PASS.replace(/\s/g, ''),
    },
    connectionTimeout: 7_000,
    greetingTimeout: 7_000,
    socketTimeout: 10_000,
  })
}

export async function sendAdminPasswordReset(email, url) {
  await gmailTransport().sendMail({
    from: { name: 'Crazy Tours Travel', address: process.env.SMTP_USER.trim() },
    to: email,
    subject: 'Reset your Crazy Tours Travel admin password',
    text: [
      'A password reset was requested for your Crazy Tours Travel admin account.',
      'Use this one-time link to choose a new password. It expires in 20 minutes.',
      url,
      'If you did not request a password reset, you can ignore this email.',
    ].join('\n\n'),
  })
}

export function verifyGmailTransport() {
  return gmailTransport().verify()
}
