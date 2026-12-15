import { useMemo, useState } from 'react';
import { useAppSelector } from '../app/hooks';
import { useGetFollowedListingsQuery } from '../features/listings/listingsApi';
import ListingDetailModal from '../components/listings/ListingDetailModal';
import DescriptionModal from '../components/listings/DescriptionModal';
import { advertiserGroup, contactLines, telHref, type AdvertiserGroup } from '../utils/advertiser';
import { timeAgo } from '../utils/timeAgo';
import type { FollowedListingDTO } from '../types';
import {
  PageContent,
  PageTitle,
  PageSubtitle,
  HeaderRow,
  HeaderActions,
  GroupTh,
  GroupCount,
  Star,
  TableWrap,
  Table,
  Th,
  SortBtn,
  Tr,
  Td,
  TitleButton,
  Meta,
  Muted,
  ContactStack,
  ContactItem,
  PhoneLink,
  DateTd,
  NoteText,
  NoteButton,
  EmptyState,
  EmptyHint,
  SkeletonRow,
  ErrorState,
  RetryButton,
} from './BuonoPlusPage.styled';

/** Immobiliare date (unix seconds) as dd/mm/yyyy with its age underneath. */
function DateCell({ ts }: { ts?: number }) {
  if (!ts) return <DateTd><Muted>—</Muted></DateTd>;
  const date = new Date(ts * 1000);
  return (
    <DateTd>
      {date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' })}
      <Meta>{timeAgo(date)} fa</Meta>
    </DateTd>
  );
}

type SortKey = 'createdAt' | 'updatedAt';
interface SortState {
  key: SortKey;
  dir: 'asc' | 'desc';
}

/** Column header that sorts by a date: first click newest first, then toggles. */
function SortableTh({
  label,
  sortKey,
  sort,
  onToggle,
}: {
  label: string;
  sortKey: SortKey;
  sort: SortState | null;
  onToggle: (key: SortKey) => void;
}) {
  const active = sort?.key === sortKey;
  const dir = active ? sort.dir : null;
  return (
    <Th scope="col" aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none'}>
      <SortBtn
        type="button"
        $active={active}
        onClick={() => onToggle(sortKey)}
        title={dir === 'desc' ? 'Dal più vecchio' : 'Dal più recente'}
      >
        {label}
        <span aria-hidden="true">{dir === 'desc' ? '▼' : dir === 'asc' ? '▲' : '↕'}</span>
      </SortBtn>
    </Th>
  );
}

interface FollowedEntry {
  listing: FollowedListingDTO;
  note: string;
}

type EntryGroup = AdvertiserGroup & { entries: FollowedEntry[] };

/** Number of table columns, for the group header's colSpan. */
const COLUMN_COUNT = 6;

interface RowProps {
  listing: FollowedListingDTO;
  note: string;
  onOpen: (id: number) => void;
  onEditNote: (id: number, note: string) => void;
}

function FollowedRow({ listing, note, onOpen, onEditNote }: RowProps) {
  const lines = contactLines(listing.advertiser);
  const deal = listing.type === 'Compra' ? 'Vendita' : 'Affitto';
  return (
    <Tr>
      <Td>
        <TitleButton type="button" onClick={() => onOpen(listing.id)}>
          {listing.title}
          <Star aria-hidden="true">★</Star>
        </TitleButton>
        <Meta>{[listing.province, listing.priceFormatted, deal].filter(Boolean).join(' · ')}</Meta>
      </Td>
      <Td>
        <ContactStack>
          {lines.length === 0 && <Muted>—</Muted>}
          {lines.map((l, i) => (
            <ContactItem key={i}>
              {l.name}
              {l.role !== 'agency' && l.label && <Muted> ({l.label})</Muted>}
            </ContactItem>
          ))}
        </ContactStack>
      </Td>
      <Td>
        <ContactStack>
          {lines.length === 0 && <Muted>non disponibile</Muted>}
          {lines.map((l, i) => (
            <ContactItem key={i}>
              {l.phones.length === 0 ? (
                <Muted>non disponibile</Muted>
              ) : (
                // Phones stay on one line so each contact keeps the height of its
                // name in the Agenzia / Agente column and the rows line up.
                l.phones.map((p, j) => (
                  <span key={`${p.type}-${p.value}-${j}`}>
                    {j > 0 && <Muted> · </Muted>}
                    <PhoneLink href={telHref(p.value)}>{p.value}</PhoneLink>
                  </span>
                ))
              )}
            </ContactItem>
          ))}
        </ContactStack>
      </Td>
      <DateCell ts={listing.createdAt} />
      <DateCell ts={listing.updatedAt} />
      <Td>
        <NoteButton type="button" onClick={() => onEditNote(listing.id, note)} title="Modifica nota">
          {note ? <NoteText>{note}</NoteText> : <Muted>Aggiungi nota…</Muted>}
        </NoteButton>
      </Td>
    </Tr>
  );
}

export default function BuonoPlusPage() {
  const { data, isLoading, isError, refetch, isFetching } = useGetFollowedListingsQuery();
  const decisions = useAppSelector((s) => s.decisions);
  const [openId, setOpenId] = useState<number | null>(null);
  const [noteEdit, setNoteEdit] = useState<{ id: number; note: string } | null>(null);

  // null = server order (most recently changed by you first)
  const [sort, setSort] = useState<SortState | null>(null);
  const toggleSort = (key: SortKey) =>
    setSort((s) => (s?.key === key ? { key, dir: s.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }));

  const [grouped, setGrouped] = useState(false);

  const rows = useMemo<FollowedEntry[]>(() => {
    const out = (data ?? [])
      .filter((l) => {
        const d = decisions[l.id];
        return d?.followed !== false && (d?.stateMaloi === undefined || d.stateMaloi === 1);
      })
      .map((l) => ({ listing: l, note: decisions[l.id]?.description ?? l.description ?? '' }));
    if (!sort) return out;
    const sign = sort.dir === 'asc' ? 1 : -1;
    return out.sort((a, b) => {
      const va = a.listing[sort.key];
      const vb = b.listing[sort.key];
      // Listings without the date always go last, whatever the direction.
      if (!va) return vb ? 1 : 0;
      if (!vb) return -1;
      return (va - vb) * sign;
    });
  }, [data, decisions, sort]);

  // Groups keep the current sort: each lands where its first listing does, and
  // its listings keep their relative order. Privati / senza contatti go last.
  const groups = useMemo<EntryGroup[] | null>(() => {
    if (!grouped) return null;
    const byKey = new Map<string, EntryGroup>();
    for (const entry of rows) {
      const g = advertiserGroup(entry.listing.advertiser);
      const group = byKey.get(g.key) ?? { ...g, entries: [] };
      group.entries.push(entry);
      byKey.set(g.key, group);
    }
    return [...byKey.values()].sort((a, b) => a.rank - b.rank);
  }, [rows, grouped]);

  const renderRow = ({ listing, note }: FollowedEntry) => (
    <FollowedRow
      key={listing.id}
      listing={listing}
      note={note}
      onOpen={setOpenId}
      onEditNote={(id, n) => setNoteEdit({ id, note: n })}
    />
  );

  return (
    <PageContent>
      <HeaderRow>
        <div>
          <PageTitle>
            Buono++ <Star aria-hidden="true">★</Star>
          </PageTitle>
          <PageSubtitle>{rows.length} annunci seguiti</PageSubtitle>
        </div>
        <HeaderActions>
          <button
            type="button"
            className={`btn ${grouped ? 'btn-primary' : 'btn-secondary'}`}
            aria-pressed={grouped}
            onClick={() => setGrouped((g) => !g)}
          >
            Raggruppa per Agenzia / Agente
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            Aggiorna
          </button>
        </HeaderActions>
      </HeaderRow>

      {isError ? (
        <ErrorState role="alert">
          <span>Impossibile caricare gli annunci.</span>
          <RetryButton type="button" onClick={() => void refetch()}>
            Riprova
          </RetryButton>
        </ErrorState>
      ) : isLoading ? (
        <TableWrap aria-busy="true">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </TableWrap>
      ) : rows.length === 0 ? (
        <TableWrap>
          <EmptyState>
            Nessun annuncio buono++
            <EmptyHint>Segna un annuncio con ★ Buono++ dalla Tabella o dalla Mappa</EmptyHint>
          </EmptyState>
        </TableWrap>
      ) : (
        <TableWrap>
          <Table>
            <thead>
              <tr>
                <Th scope="col">Titolo</Th>
                <Th scope="col">Agenzia / Agente</Th>
                <Th scope="col">Telefono</Th>
                <SortableTh label="Inserito" sortKey="createdAt" sort={sort} onToggle={toggleSort} />
                <SortableTh label="Aggiornato" sortKey="updatedAt" sort={sort} onToggle={toggleSort} />
                <Th scope="col">Note</Th>
              </tr>
            </thead>
            {groups ? (
              groups.map((g) => (
                <tbody key={g.key}>
                  <tr>
                    <GroupTh scope="rowgroup" colSpan={COLUMN_COUNT}>
                      {g.name}
                      <GroupCount>
                        {g.entries.length} {g.entries.length === 1 ? 'annuncio' : 'annunci'}
                      </GroupCount>
                    </GroupTh>
                  </tr>
                  {g.entries.map(renderRow)}
                </tbody>
              ))
            ) : (
              <tbody>{rows.map(renderRow)}</tbody>
            )}
          </Table>
        </TableWrap>
      )}

      {openId !== null && (
        <ListingDetailModal listingId={openId} onClose={() => setOpenId(null)} />
      )}

      {noteEdit && (
        <DescriptionModal
          listingId={noteEdit.id}
          currentDescription={noteEdit.note}
          onClose={() => setNoteEdit(null)}
        />
      )}
    </PageContent>
  );
}
