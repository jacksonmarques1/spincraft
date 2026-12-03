export const signs = ['+', '−', '×', '÷'] as const;
export type Sign = typeof signs[number];
export const signNames = { '+': 'Somar', '−': 'Subtrair', '×': 'Multiplicar', '÷': 'Dividir' };

function shuffled<T>(values: readonly T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function calculate(a: number, b: number, sign: Sign) {
  switch (sign) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return a / b;
  }
}

export function mathDeck() {
  const rounds = signs.flatMap(sign => {
    const pool = [];
    for (let x = 2; x <= 12; x++) {
      for (let b = 2; b <= 9; b++) {
        const a = sign === '÷' ? x * b : x;
        const target = calculate(a, b, sign);
        if (target < 0 || signs.some(other => other !== sign && calculate(a, b, other) === target)) continue;
        pool.push({ a, b, target, sign });
      }
    }
    return shuffled(pool).slice(0, 2);
  });
  return shuffled(rounds);
}

export const tokens = [
  { mark: '●', name: 'Círculo' }, { mark: '▲', name: 'Triângulo' },
  { mark: '★', name: 'Estrela' }, { mark: '◆', name: 'Losango' }, { mark: '✚', name: 'Cruz' },
];
export function secretCode() { return shuffled(tokens.map((_, i) => i)).slice(0, 3); }
export function clues(secret: number[], guess: number[]) {
  const exact = guess.filter((token, i) => token === secret[i]).length;
  return { exact, misplaced: guess.filter(token => secret.includes(token)).length - exact };
}
