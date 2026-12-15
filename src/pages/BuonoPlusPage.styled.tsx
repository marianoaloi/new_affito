import styled from '@emotion/styled';

export {
  PageContent,
  PageHeader,
  PageTitle,
  PageSubtitle,
  LoadingState,
  ErrorState,
  RetryButton,
} from './StatsPage.styled';

export const HeaderRow = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
`;

export const HeaderActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
`;

/** Section header of one advertiser group, spanning the whole table. */
export const GroupTh = styled.th`
  padding: 10px 16px;
  text-align: left;
  font-size: 13px;
  font-weight: 700;
  color: #181b22;
  background: #f7f9fb;
  border-top: 1px solid #e7e7e2;
  border-bottom: 1px solid #f0f0ec;
`;

export const GroupCount = styled.span`
  margin-left: 8px;
  font-size: 12px;
  font-weight: 400;
  color: #7a808c;
`;

export const Star = styled.span`
  color: #3182ce;
`;

export const TableWrap = styled.div`
  background: #fff;
  border: 1px solid #e7e7e2;
  border-radius: 16px;
  overflow-x: auto;
`;

export const Table = styled.table`
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  font-size: 13px;
  color: #181b22;
`;

export const Th = styled.th`
  text-align: left;
  padding: 12px 16px;
  font-size: 12px;
  font-weight: 600;
  color: #7a808c;
  border-bottom: 1px solid #e7e7e2;
  white-space: nowrap;
`;

export const SortBtn = styled.button<{ $active: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: ${({ $active }) => ($active ? '#3182ce' : 'inherit')};
  cursor: pointer;

  &:hover {
    color: #3182ce;
  }
`;

export const Tr = styled.tr`
  &:not(:last-of-type) td {
    border-bottom: 1px solid #f0f0ec;
  }
`;

export const Td = styled.td`
  padding: 12px 16px;
  vertical-align: top;
`;

export const TitleButton = styled.button`
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-weight: 700;
  color: #181b22;
  text-align: left;
  cursor: pointer;

  &:hover {
    color: #3182ce;
    text-decoration: underline;
  }

  &:focus-visible {
    outline: 2px solid #3182ce;
    outline-offset: 2px;
    border-radius: 3px;
  }
`;

export const Meta = styled.div`
  margin-top: 2px;
  font-size: 12px;
  color: #9097a2;
`;

export const DateTd = styled(Td)`
  white-space: nowrap;
`;

export const Muted = styled.span`
  color: #9097a2;
`;

export const ContactStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const ContactItem = styled.div`
  min-height: 20px;
  line-height: 20px;
  white-space: nowrap;
`;

export const PhoneLink = styled.a`
  display: inline;
  color: #181b22;
  text-decoration: none;

  &:hover {
    color: #3182ce;
    text-decoration: underline;
  }
`;

export const NoteText = styled.div`
  white-space: pre-wrap;
  word-break: break-word;
`;

/** Whole note cell is clickable to open the edit modal. */
export const NoteButton = styled.button`
  display: block;
  width: calc(100% + 16px);
  min-height: 28px;
  margin: -4px -8px;
  padding: 4px 8px;
  border: 1px dashed transparent;
  border-radius: 8px;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    border-color: #cbd5e0;
    background: #f7f9fb;
  }
`;

export const EmptyState = styled.div`
  padding: 48px 16px;
  text-align: center;
  color: #7a808c;
  font-size: 14px;
`;

export const EmptyHint = styled.div`
  margin-top: 4px;
  font-size: 12px;
  color: #9097a2;
`;

export const SkeletonRow = styled.div`
  height: 44px;
  margin: 12px 16px;
  border-radius: 8px;
  background: #f0f0ec;
`;
