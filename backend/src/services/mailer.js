const nodemailer = require("nodemailer");
const config = require("../config");

const hasSmtpConfig =
  config.smtp.host && config.smtp.port && config.smtp.user && config.smtp.pass && config.smtp.from;

const transporter = hasSmtpConfig
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: false,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    })
  : null;

async function sendResumeEmail({ to, resumeId, password, pdfPath }) {
  if (!transporter) {
    return {
      delivered: false,
      mocked: true,
      message: "SMTP not configured. Email send mocked.",
    };
  }

  await transporter.sendMail({
    from: config.smtp.from,
    to,
    subject: `Resume ${resumeId}`,
    text: `Please find attached resume ${resumeId}.\nPDF Password: ${password}`,
    attachments: [
      {
        filename: `${resumeId}.pdf`,
        path: pdfPath,
      },
    ],
  });

  return {
    delivered: true,
    mocked: false,
    message: "Email sent successfully.",
  };
}

module.exports = {
  sendResumeEmail,
};

