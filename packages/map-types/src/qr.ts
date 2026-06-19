/**
 * Shared QR deep-link format. A physical QR sticker encodes a URL of the form
 *   indoornav://q/<buildingId>/<floorId>/<nodeId>
 * The mobile app registers this scheme so scanning opens the app at that node.
 * The editor and the mobile resolver both go through these helpers so the two
 * sides can never disagree on the format.
 */

export const QR_URL_SCHEME = "indoornav";

const QR_URL_PREFIX = `${QR_URL_SCHEME}://q/`;

export interface QrUrlParts {
  buildingId: string;
  floorId: string;
  nodeId: string;
}

/** Build the deep-link URL encoded into a QR sticker for a given node. */
export function buildQrUrl(
  buildingId: string,
  floorId: string,
  nodeId: string,
): string {
  const segments = [buildingId, floorId, nodeId].map((value) =>
    encodeURIComponent(value),
  );
  return `${QR_URL_PREFIX}${segments.join("/")}`;
}

/**
 * Parse a scanned string back into its parts. Tolerant: returns null for
 * anything that is not a well-formed indoornav QR URL, which the caller turns
 * into an "unknown/invalid QR" message.
 */
export function parseQrUrl(raw: string): QrUrlParts | null {
  if (typeof raw !== "string") {
    return null;
  }

  const trimmed = raw.trim();
  if (!trimmed.startsWith(QR_URL_PREFIX)) {
    return null;
  }

  const segments = trimmed
    .slice(QR_URL_PREFIX.length)
    .split("/")
    .filter((segment) => segment.length > 0);

  if (segments.length !== 3) {
    return null;
  }

  let decoded: string[];
  try {
    decoded = segments.map((segment) => decodeURIComponent(segment));
  } catch {
    return null;
  }

  const [buildingId, floorId, nodeId] = decoded;
  if (!buildingId || !floorId || !nodeId) {
    return null;
  }

  return { buildingId, floorId, nodeId };
}
