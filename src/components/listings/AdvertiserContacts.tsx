import type { AdvertiserDTO } from '../../types';
import { contactLines, telHref, type ContactLine } from '../../utils/advertiser';
import {
  ContactList,
  ContactCard,
  ContactHead,
  ContactName,
  ContactLabel,
  PhoneRow,
  PhoneLink,
  PhoneType,
  Muted,
  SiteLink,
} from './AdvertiserContacts.styled';

const ROLE_LABELS: Record<ContactLine['role'], string> = {
  agency: 'agenzia',
  agent: 'agente immobiliare',
  private: 'privato',
};

interface Props {
  advertiser?: AdvertiserDTO | null;
}

export default function AdvertiserContacts({ advertiser }: Props) {
  const lines = contactLines(advertiser);
  if (lines.length === 0) return null;
  const agencyUrl = advertiser?.agency?.url;

  return (
    <ContactList>
      {lines.map((line) => (
        <ContactCard key={`${line.role}-${line.name}`}>
          <ContactHead>
            <ContactName>{line.name}</ContactName>
            <ContactLabel>{line.label || ROLE_LABELS[line.role]}</ContactLabel>
          </ContactHead>
          {line.phones.length > 0 ? (
            <PhoneRow>
              {line.phones.map((p, i) => (
                <PhoneLink key={`${p.type}-${p.value}-${i}`} href={telHref(p.value)}>
                  {p.value}
                  {p.type && <PhoneType>{p.type}</PhoneType>}
                </PhoneLink>
              ))}
            </PhoneRow>
          ) : (
            <Muted>Telefono non disponibile</Muted>
          )}
          {line.role === 'agency' && agencyUrl && (
            <SiteLink href={agencyUrl} target="_blank" rel="noopener noreferrer">
              Sito agenzia ↗
            </SiteLink>
          )}
        </ContactCard>
      ))}
    </ContactList>
  );
}
