export type Gender = 'boy' | 'girl';

const MARKER = /\{([^{}|]*)\|([^{}|]*)\}/g;

/**
 * Hebrew text can contain `{boy form|girl form}` markers, e.g. "אני {אוהב|אוהבת} פיצה".
 * Unknown gender falls back to the boy form (the Hebrew default).
 */
export function gendered(text: string, gender?: Gender | null): string {
  return text.replace(MARKER, (_, m: string, f: string) => (gender === 'girl' ? f : m));
}

export const hasGenderMarkers = (text: string) => new RegExp(MARKER.source).test(text);
