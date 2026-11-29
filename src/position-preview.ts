export interface PositionPreview {
  readonly sfen: string;
  readonly boards: readonly string[];
}

export type PositionPreviewQuery = (
  base: string,
  moves: readonly string[],
  rules: string,
) => Promise<PositionPreview>;
