const twilio = require("twilio");
const config = require("../config");

const hasTwilioConfig = config.twilio.sid && config.twilio.token && config.twilio.from;
const client = hasTwilioConfig ? twilio(config.twilio.sid, config.twilio.token) : null;

function normalizePhone(number) {
  const cleaned = String(number || "").replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+")) {
    return cleaned;
  }
  return `+${cleaned}`;
}

async function sendWhatsAppMessage({ to, message }) {
  const normalizedTo = normalizePhone(to);

  if (!client) {
    return {
      delivered: false,
      mocked: true,
      message: "Twilio not configured. WhatsApp send mocked.",
      shareUrl: `https://wa.me/${normalizedTo.replace("+", "")}?text=${encodeURIComponent(message)}`,
    };
  }

  const response = await client.messages.create({
    from: config.twilio.from,
    to: `whatsapp:${normalizedTo}`,
    body: message,
  });

  return {
    delivered: true,
    mocked: false,
    sid: response.sid,
  };
}

module.exports = {
  sendWhatsAppMessage,
};

