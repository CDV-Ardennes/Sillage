/**
 * Fakes of `expo-document-picker` and `expo-file-system`, and the FIT files of the tests. Usage:
 *
 *   jest.mock('expo-document-picker', () => jest.requireActual('@/imports/__tests__/files-mock').mockDocumentPicker);
 *   jest.mock('expo-file-system', () => jest.requireActual('@/imports/__tests__/files-mock').mockFileSystem);
 */
import { FitBaseType, FitEncoder, type FitEncoderField } from 'fit-file-parser';

import type { SpeedPoint } from '@/speed/best';
import { readFitFixes } from '@/speed/__tests__/fit';

type FakeFile = { name: string; bytes: Uint8Array };

const COPIES = 'file:///cache/DocumentPicker';

/** The temporary copies that are on the phone, by URI. */
export const copies = new Map<string, Uint8Array>();
let picked: FakeFile[] | null = null;
let hasPickerError = false;

export const mockDocumentPicker = {
  getDocumentAsync: jest.fn(async () => {
    if (hasPickerError) {
      throw new Error('No activity can open the picker');
    }
    if (picked === null) {
      return { canceled: true, assets: null };
    }

    return {
      canceled: false,
      assets: picked.map(({ name, bytes }, index) => {
        const uri = `${COPIES}/${index}`;
        copies.set(uri, bytes);

        return { name, uri, size: bytes.length, lastModified: 0 };
      }),
    };
  }),
};

export const mockFileSystem = {
  Paths: { cache: 'file:///cache' },
  File: class {
    constructor(private readonly uri: string) {}

    async bytes(): Promise<Uint8Array> {
      const bytes = copies.get(this.uri);
      if (bytes === undefined) {
        throw new Error('The file does not exist');
      }

      return bytes;
    }

    delete(): void {
      copies.delete(this.uri);
    }
  },
  Directory: class {
    get exists(): boolean {
      return copies.size > 0;
    }

    delete(): void {
      copies.clear();
    }
  },
};

/** What the sailor picks next. Null: they cancel. */
export function pick(...files: FakeFile[] | [null]): void {
  picked = files[0] === null ? null : (files as FakeFile[]);
}

export function resetFiles(): void {
  copies.clear();
  picked = null;
  hasPickerError = false;
}

export function breakPicker(): void {
  hasPickerError = true;
}

/** Codes of the FIT format. */
export const SPORTS = { generic: 0, running: 1, sailing: 32, windsurfing: 43 };
const FILE_ID = 0;
const SESSION = 18;
const RECORD = 20;
const ACTIVITY = 4;

/** In every point and in the summary: nothing of the app must have it. */
export const HEART_RATE = 173;

export type FitOptions = {
  sport?: number | null;
  serialNumber?: number | null;
  /** Milliseconds since epoch. The time of the first point by default. */
  createdAt?: number | null;
  /** 6 is a planned route. */
  type?: number;
  accuracy?: number | null;
  hasPosition?: boolean;
  hasSpeed?: boolean;
  /** The recent watches write the enhanced speed only. */
  isEnhanced?: boolean;
  /** Meters. */
  distance?: number | null;
};

const toFitTime = (time: number) => FitEncoder.toFitTimestamp(new Date(time));
const toSemicircles = (degrees: number) => Math.round((degrees * 2 ** 31) / 180);

function field(
  number: number,
  size: number,
  baseType: FitBaseType,
  value: number,
): FitEncoderField {
  return { number, size, baseType, value };
}

/** A file as a watch writes it, with a made-up track to the north. */
export function makeFit(
  points: readonly SpeedPoint[],
  {
    sport = SPORTS.sailing,
    serialNumber = 3_912_345_678,
    createdAt = points[0]?.timestamp ?? null,
    type = ACTIVITY,
    accuracy = 3,
    hasPosition = true,
    hasSpeed = true,
    isEnhanced = false,
    distance = 12_345,
  }: FitOptions = {},
): Uint8Array {
  const { Enum, Uint8, Uint16, Uint32, Uint32z, Sint32 } = FitBaseType;
  const encoder = new FitEncoder();
  encoder.writeMessage(FILE_ID, [
    field(0, 1, Enum, type),
    field(1, 2, Uint16, 1),
    ...(serialNumber === null ? [] : [field(3, 4, Uint32z, serialNumber)]),
    ...(createdAt === null ? [] : [field(4, 4, Uint32, toFitTime(createdAt))]),
  ]);
  points.forEach(({ timestamp, speed }, index) => {
    encoder.writeMessage(RECORD, [
      field(253, 4, Uint32, toFitTime(timestamp)),
      field(3, 1, Uint8, HEART_RATE),
      ...(hasPosition
        ? [
            field(0, 4, Sint32, toSemicircles(49.86 + index * 1e-5)),
            field(1, 4, Sint32, toSemicircles(4.6)),
          ]
        : []),
      ...(!hasSpeed
        ? []
        : isEnhanced
          ? [field(73, 4, Uint32, Math.round(speed * 1000))]
          : [field(6, 2, Uint16, Math.round(speed * 1000))]),
      ...(accuracy === null ? [] : [field(31, 1, Uint8, accuracy)]),
    ]);
  });
  if (sport !== null) {
    encoder.writeMessage(SESSION, [
      field(5, 1, Enum, sport),
      field(16, 1, Uint8, HEART_RATE),
      ...(distance === null ? [] : [field(9, 4, Uint32, distance * 100)]),
    ]);
  }

  return encoder.close();
}

/** One point per second at 5 m/s. */
export function cruise(startedAt: number, seconds = 60): SpeedPoint[] {
  return Array.from({ length: seconds }, (_, index) => ({
    timestamp: startedAt + index * 1000,
    speed: 5,
  }));
}

/** A real session of the quatix 5, with the made-up positions of `makeFit`. */
export function quatix(name: string, options?: FitOptions): FakeFile {
  return { name: `${name}.fit`, bytes: makeFit(readFitFixes(name), options) };
}
