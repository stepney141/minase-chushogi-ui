/** The start position preview: the extended SFEN after the moves, and the board field after each move. */
export interface PositionPreview {
  readonly sfen: string;
  readonly boards: readonly string[];
}

/**
 * Applies `moves` to the extended SFEN `base` under the rule code `rules` and returns the preview.
 * Each app supplies its own implementation; the start position editor calls it before applying a start position.
 */
export type PositionPreviewQuery = (
  base: string,
  moves: readonly string[],
  rules: string,
) => Promise<PositionPreview>;
