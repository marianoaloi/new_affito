import type { AdvertiserDTO, AdvertiserPhone } from '../types';

/** Click-to-call href: keeps digits and a leading +, drops spaces, dots and dashes. */
export function telHref(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/[^\d]/g, '');
  return `tel:${trimmed.startsWith('+') ? '+' : ''}${digits}`;
}

export interface ContactLine {
  role: 'agency' | 'agent' | 'private';
  name: string;
  label?: string;
  phones: AdvertiserPhone[];
}

/**
 * Flattens an advertiser into display lines: the agency first, then its agent.
 * A private seller ("privato") is a single line; immobiliare usually exposes
 * neither name nor phone for them, so `phones` is often empty.
 */
export function contactLines(adv?: AdvertiserDTO | null): ContactLine[] {
  if (!adv) return [];
  if (adv.kind === 'private') {
    return [
      {
        role: 'private',
        name: adv.agent?.name || 'Privato',
        label: adv.agent?.label,
        phones: adv.agent?.phones ?? [],
      },
    ];
  }
  const out: ContactLine[] = [];
  if (adv.agency) {
    out.push({
      role: 'agency',
      name: adv.agency.name || 'Agenzia',
      label: adv.agency.label,
      phones: adv.agency.phones,
    });
  }
  if (adv.agent && (adv.agent.name || adv.agent.phones.length > 0)) {
    out.push({
      role: 'agent',
      name: adv.agent.name || 'Agente',
      label: adv.agent.label,
      phones: adv.agent.phones,
    });
  }
  return out;
}

export interface AdvertiserGroup {
  key: string;
  name: string;
  /** Agencies / agents first, then private sellers, then listings without contacts. */
  rank: 0 | 1 | 2;
}

const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Who a listing is grouped under in "Agenzia / Agente" view: its agency, or its
 * agent when there is no agency. Private sellers rarely expose a name, so they
 * share one "Privati" group.
 */
export function advertiserGroup(adv?: AdvertiserDTO | null): AdvertiserGroup {
  if (adv?.agency) {
    const name = adv.agency.name?.trim();
    if (name) return { key: `agency:${normalize(name)}`, name, rank: 0 };
    return { key: `agency-url:${adv.agency.url ?? ''}`, name: 'Agenzia senza nome', rank: 0 };
  }
  if (adv?.kind === 'private') return { key: 'private', name: 'Privati', rank: 1 };
  const agent = adv?.agent?.name?.trim();
  if (agent) return { key: `agent:${normalize(agent)}`, name: agent, rank: 0 };
  return { key: 'none', name: 'Senza contatti', rank: 2 };
}
