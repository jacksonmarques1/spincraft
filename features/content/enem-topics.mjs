// Question numbers refer to the three annual booklets distributed by Maritaca.
const topics = {
  geografia: {
    2022: [47, 51, 55, 59, 60, 65, 69, 70, 72, 74, 81, 83, 84, 85, 90],
    2023: [47, 48, 56, 57, 62, 64, 66, 69, 72, 78, 81, 86],
    2024: [47, 48, 53, 59, 69, 72, 77, 82, 85, 87],
  },
  agua: {
    2022: [60, 81, 90, 96, 132],
    2023: [95, 133, 149, 166, 168],
    2024: [69, 82, 102, 159],
  },
  palavras: {
    2022: [10, 11, 12, 13, 14, 15, 17, 21, 22, 25, 32, 35, 38, 42, 45],
    2023: [6, 9, 20, 22, 23, 25, 26, 27, 30, 31, 32, 33, 34, 36, 39, 40, 42],
    2024: [6, 7, 8, 11, 15, 19, 21, 22, 24, 25, 26, 33, 37, 38, 39, 40, 45],
  },
};

export function matchesEnemTopic(id, year, topic) {
  if (!topic) return true;
  const number = Number(/^questao_(\d+)$/.exec(id)?.[1]);
  if (topic === 'matematica') return number >= 136 && number <= 180;
  return Object.hasOwn(topics, topic) && topics[topic][year]?.includes(number);
}
