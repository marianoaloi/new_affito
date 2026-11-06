import styled from '@emotion/styled';

export const ContactList = styled.div`
  display: flex; flex-direction: column; gap: 8px;
`;

export const ContactCard = styled.div`
  background: #F7F7F4; border-radius: 10px; padding: 10px 12px;
`;

export const ContactHead = styled.div`
  display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;
`;

export const ContactName = styled.span`
  font-size: 14px; font-weight: 700; color: #181B22;
`;

export const ContactLabel = styled.span`
  font-size: 12px; color: #9097A2;
`;

export const PhoneRow = styled.div`
  display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 6px;
`;

export const PhoneLink = styled.a`
  font-size: 13px; font-weight: 600; color: #28528C; text-decoration: none;
  &:hover { text-decoration: underline; }
`;

export const PhoneType = styled.span`
  font-size: 11px; color: #9097A2; margin-left: 4px; font-weight: 400;
`;

export const Muted = styled.div`
  margin-top: 6px; font-size: 13px; color: #9097A2; font-style: italic;
`;

export const SiteLink = styled.a`
  display: inline-block; margin-top: 6px; font-size: 12px; font-weight: 600;
  color: #28528C; text-decoration: none; &:hover { text-decoration: underline; }
`;
