export const keyLabel = (fifths: number): string =>
  fifths === 0 ? "調号なし" : fifths > 0 ? `シャープ ${fifths} つ` : `フラット ${-fifths} つ`;
