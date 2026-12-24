// Helpers shared by the site and the admin for an account's WhatsApp-style text.

/** Older accounts kept separate fields; turn them into one text block. */
export function textOf(m) {
  if (m.text) return m.text
  return [
    m.details,
    m.min && `💰 أقل مبلغ: *${m.min}*`,
    m.duration && `⏱️ التشييك والتسليم: *${m.duration}*`,
    m.notes,
  ].filter(Boolean).join('\n\n')
}

// Account numbers, IBANs, card numbers, phone numbers, emails and links worth a copy button.
export const COPYABLE = /(https?:\/\/\S+|[\w.+-]+@[\w-]+\.[\w.]+|\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]){10,}|\+?\d[\d ]{5,}\d)/
