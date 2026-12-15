import { Db, Document } from 'mongodb';
import { AdvertiserContact, AdvertiserDTO, AdvertiserPhone } from '../types/index';

const WRITE_COLLECTION = 'affito';

const AGENCY_FIELDS = ['displayName', 'label', 'type', 'phones', 'agencyUrl'];
const SUPERVISOR_FIELDS = ['displayName', 'label', 'type', 'phones'];

function buildProjection(): Record<string, 1> {
  const projection: Record<string, 1> = {};
  for (const root of ['realEstatePage', 'realEstate']) {
    for (const f of AGENCY_FIELDS) projection[`${root}.advertiser.agency.${f}`] = 1;
    for (const f of SUPERVISOR_FIELDS) projection[`${root}.advertiser.supervisor.${f}`] = 1;
  }
  return projection;
}

/** Only the advertiser subfields we expose (no timetable, images, etc.). */
export const ADVERTISER_PROJECTION = buildProjection();

function toPhones(raw: unknown): AdvertiserPhone[] {
  if (!Array.isArray(raw)) return [];
  const out: AdvertiserPhone[] = [];
  for (const p of raw) {
    const value = typeof p?.value === 'string' ? p.value.trim() : '';
    // Skip placeholders like "n/d" that would produce a dead tel: link.
    if (/\d/.test(value)) out.push({ type: String(p?.type ?? ''), value });
  }
  return out;
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.length > 0 ? v : undefined;
}

function toContact(block: Document): AdvertiserContact {
  const contact: AdvertiserContact = { phones: toPhones(block.phones) };
  const name = str(block.displayName);
  const label = str(block.label);
  if (name) contact.name = name;
  if (label) contact.label = label;
  return contact;
}

function isObject(v: unknown): v is Document {
  return typeof v === 'object' && v !== null;
}

/** Pure, never-throwing mapper from a raw listing document to AdvertiserDTO. */
export function toAdvertiser(doc: Document | null | undefined): AdvertiserDTO {
  try {
    const src = [doc?.realEstatePage?.advertiser, doc?.realEstate?.advertiser].find(
      (a) => isObject(a) && Object.keys(a).length > 0
    );
    if (!isObject(src)) return { kind: 'unknown' };

    const result: AdvertiserDTO = { kind: 'unknown' };
    if (isObject(src.agency)) {
      const url = str(src.agency.agencyUrl);
      result.agency = { ...toContact(src.agency), ...(url ? { url } : {}) };
      result.kind = 'agency';
    }
    if (isObject(src.supervisor)) {
      result.agent = toContact(src.supervisor);
      if (result.kind !== 'agency' && (src.supervisor.type === 'user' || src.supervisor.label === 'privato')) {
        result.kind = 'private';
      }
    }
    return result;
  } catch {
    return { kind: 'unknown' };
  }
}

/**
 * Reads from the write collection `affito` on purpose: the `affitto_data` view
 * projects away `realEstatePage.advertiser`, so contacts are only available here.
 */
export async function fetchAdvertisers(db: Db, ids: number[]): Promise<Map<number, AdvertiserDTO>> {
  const map = new Map<number, AdvertiserDTO>();
  if (ids.length === 0) return map;
  const docs = await db
    .collection(WRITE_COLLECTION)
    .find({ _id: { $in: ids as unknown as Document['_id'][] } })
    .project(ADVERTISER_PROJECTION)
    .toArray();
  for (const d of docs) map.set(Number(d._id), toAdvertiser(d));
  return map;
}
