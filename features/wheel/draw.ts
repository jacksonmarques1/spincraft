const UINT32_RANGE = 0x1_0000_0000;

function secureUint32(): number {
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
}

export function drawIndex(count: number, nextUint32: () => number = secureUint32): number {
  if (!Number.isInteger(count) || count < 2 || count > 16) {
    throw new RangeError('A roleta precisa de 2 a 16 opções.');
  }

  const limit = Math.floor(UINT32_RANGE / count) * count;
  let value: number;
  do {
    value = nextUint32();
  } while (value >= limit);

  return value % count;
}
