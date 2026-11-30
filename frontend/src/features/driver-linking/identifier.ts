import { formatarCpf } from "../../components/ui/formInputFormat.ts";

// Mesmo formato aceito por um input de e-mail, sem restringir o primeiro caractere a letras.
const emailPattern = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

export function normalizeDriverIdentifier(identifier: string): string | null {
  const value = identifier.trim();
  if (/^(?:[0-9]{11}|[0-9]{3}\.[0-9]{3}\.[0-9]{3}-[0-9]{2})$/.test(value)) {
    return formatarCpf(value);
  }
  return emailPattern.test(value) ? value : null;
}
