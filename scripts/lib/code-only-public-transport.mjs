import { isDeepStrictEqual } from 'node:util';
import { publicDeliveryTransportEntries } from '../../js/services/public-delivery-transport-binding.js';
import { publicBulkArchiveEntry } from './public-bulk-details-archive.mjs';

function describePackedDelivery(manifest) {
  const packedHours = publicDeliveryTransportEntries(manifest).filter(entry => entry.rawSha256 !== undefined);
  const archive = publicBulkArchiveEntry(manifest);
  if (!archive || packedHours.length === 0) throw new Error('CODE_ONLY_PACKED_PUBLIC_DELIVERY_REQUIRED');

  const hours = { ...manifest.detailDelivery.hours };
  for (const { key, rawSha256, rawBytes } of packedHours) hours[key] = { rawSha256, rawBytes };
  const logicalManifest = {
    ...manifest,
    publicConditionDetailsArchive: { kind: archive.kind },
    detailDelivery: { ...manifest.detailDelivery, hours },
  };
  return { logicalManifest, physicalPaths: new Set([...packedHours.map(entry => entry.path), archive.path]) };
}

// Exact byte identities for the decoded weather, geometry and normal startup
// stay anchored to the source manifest. Only the packed delivery addresses
// may change. The normal artifact gate still reads and verifies the new bytes.
export function assertRepackedPublicDelivery(source, target) {
  const before = describePackedDelivery(source);
  const after = describePackedDelivery(target);
  if (!isDeepStrictEqual(before.logicalManifest, after.logicalManifest)) {
    throw new Error('CODE_ONLY_REPACK_CHANGED_PUBLIC_DATA');
  }
  for (const filename of after.physicalPaths) {
    if (before.physicalPaths.has(filename)) throw new Error('CODE_ONLY_REPACK_REUSED_PUBLIC_ADDRESS');
  }
}
