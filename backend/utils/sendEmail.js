// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
/*
let nodemailer = null;
try {
  nodemailer = require("nodemailer");
} catch {
  nodemailer = null;
}

const sendEmail = async (to, subject, html) => {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  const from = process.env.EMAIL_FROM || user;
  ...
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
  return await transporter.sendMail({ from, to, subject, html });
};
*/

// NEW IMPLEMENTATION
/**
 * Safe email dispatcher supporting SMTP_* or EMAIL_* environment variables.
 * Never hardcodes or exposes credentials and gracefully handles missing dependency/config.
 */
let nodemailer = null;
try {
  nodemailer = require("nodemailer");
} catch {
  nodemailer = null;
}

function getEmailConfigStatus() {
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
  const host = process.env.SMTP_HOST || "";
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const from = process.env.EMAIL_FROM || user;

  return {
    hasLibrary: Boolean(nodemailer),
    hasCredentials: Boolean(user && pass),
    user,
    pass,
    host,
    port,
    secure,
    from,
  };
}

const sendEmail = async (to, subject, html) => {
  const cfg = getEmailConfigStatus();

  if (!cfg.hasLibrary) {
    console.warn("sendEmail warning: 'nodemailer' package is not installed. Email was not sent.");
    return { success: false, message: "Email service not configured: transport library unavailable" };
  }

  if (!cfg.hasCredentials) {
    console.warn("sendEmail warning: SMTP/EMAIL credentials are missing in environment configuration.");
    return { success: false, message: "Email service not configured: SMTP credentials missing" };
  }

  const transportOptions = cfg.host
    ? {
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        auth: { user: cfg.user, pass: cfg.pass },
      }
    : {
        service: "gmail",
        auth: { user: cfg.user, pass: cfg.pass },
      };

  const transporter = nodemailer.createTransport(transportOptions);

  const info = await transporter.sendMail({
    from: cfg.from,
    to,
    subject,
    html,
  });

  return { success: true, messageId: info?.messageId || null };
};

module.exports = sendEmail;
module.exports.getEmailConfigStatus = getEmailConfigStatus;
