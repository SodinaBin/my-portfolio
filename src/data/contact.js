// Contact: the direct links shown beside the form. Only email, GitHub and
// LinkedIn belong on the site (never phone, address or references).
// Leave `href` empty to hide a link.
export const CHANNELS = [
  { id: 'email', label: 'Email', value: 'sodinabin1@gmail.com', href: 'mailto:sodinabin1@gmail.com' },
  { id: 'github', label: 'GitHub', value: 'github.com/SodinaBin', href: 'https://github.com/SodinaBin' },
  // TODO: the owner's LinkedIn profile URL
  { id: 'linkedin', label: 'LinkedIn', value: 'LinkedIn', href: '' },
]

// The form sends through EmailJS (https://www.emailjs.com). Put the three ids in
// a `.env.local` file (not committed):
//   VITE_EMAILJS_SERVICE_ID=...
//   VITE_EMAILJS_TEMPLATE_ID=...
//   VITE_EMAILJS_PUBLIC_KEY=...
// The template can use {{from_name}} / {{name}}, {{reply_to}} / {{email}},
// {{message}}, {{title}} and {{time}} (the default "Contact Us" template works).
// Without them, sending opens the visitor's mail app with the message filled in.
export const EMAILJS = {
  serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID,
  templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
  publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
}
