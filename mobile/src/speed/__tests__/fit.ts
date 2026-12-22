/// <reference types="node" />
/** Minimal reader of Garmin FIT files for the tests: the speed records, and nothing else. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { SpeedPoint } from '@/speed/best';

/** FIT times start on 1989-12-31T00:00:00Z. */
const FIT_EPOCH_S = 631_065_600;
const RECORD_MESSAGE = 20;
const TIMESTAMP_FIELD = 253;
const SPEED_FIELD = 6;
const UNKNOWN_SPEED = 0xffff;

type Definition = {
  message: number;
  littleEndian: boolean;
  fields: { id: number; size: number }[];
  /** Size of the developer fields, in bytes. */
  extraSize: number;
};

/**
 * The files of `fixtures/` come from real sessions. Only the times and the speeds were kept: the dates are
 * not the real ones, and the positions, the heart rate, the profile and the device were removed.
 */

/** The speeds recorded by the watch in `fixtures/<name>.fit`, in m/s. Points without a speed are left out. */
export function readFitFixes(name: string): SpeedPoint[] {
  const bytes = readFileSync(join(__dirname, 'fixtures', `${name}.fit`));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const definitions = new Map<number, Definition>();
  const fixes: SpeedPoint[] = [];
  let offset = view.getUint8(0);
  const end = offset + view.getUint32(4, true);

  while (offset < end) {
    const header = view.getUint8(offset++);
    if ((header & 0x80) !== 0) {
      throw new Error(`${name}: compressed timestamps are not supported`);
    }
    const localType = header & 0x0f;

    if ((header & 0x40) !== 0) {
      const littleEndian = view.getUint8(offset + 1) === 0;
      const message = view.getUint16(offset + 2, littleEndian);
      const readFields = () => {
        const count = view.getUint8(offset++);
        return Array.from({ length: count }, () => {
          const field = { id: view.getUint8(offset), size: view.getUint8(offset + 1) };
          offset += 3;
          return field;
        });
      };
      offset += 4;
      const fields = readFields();
      const extra = (header & 0x20) !== 0 ? readFields() : [];
      const extraSize = extra.reduce((sum, { size }) => sum + size, 0);
      definitions.set(localType, { message, littleEndian, fields, extraSize });
      continue;
    }

    const definition = definitions.get(localType);
    if (definition === undefined) {
      throw new Error(`${name}: data without a definition`);
    }
    let seconds: number | null = null;
    let millimetersPerSecond = UNKNOWN_SPEED;
    for (const { id, size } of definition.fields) {
      if (definition.message === RECORD_MESSAGE && id === TIMESTAMP_FIELD) {
        seconds = view.getUint32(offset, definition.littleEndian);
      } else if (definition.message === RECORD_MESSAGE && id === SPEED_FIELD) {
        millimetersPerSecond = view.getUint16(offset, definition.littleEndian);
      }
      offset += size;
    }
    offset += definition.extraSize;
    if (seconds !== null && millimetersPerSecond !== UNKNOWN_SPEED) {
      fixes.push({
        speed: millimetersPerSecond / 1000,
        timestamp: (FIT_EPOCH_S + seconds) * 1000,
      });
    }
  }

  return fixes;
}
