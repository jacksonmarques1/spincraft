type Item = { term: string; prompt: string; explanation: string; source: string; hint?: string; questionType?: 'objetiva' | 'interpretativa' };

const ignored = new Set('ainda antes após assim cada como desse desta deste dessa durante entre esse essa esta este isso mais muito muita para pela pelo pelas pelos pode podem porque quando sobre sendo seus suas também uma umas são através forma parte exemplo onde'.split(' '));

export function prepare(text: string): Item[] {
  const rows = text.match(/[^.!?\n]+[.!?]*/gu) ?? [];
  const items: Item[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const source = row.trim();
    const pair = /^([^:]{2,70}):\s*(.{1,})$/u.exec(source);
    const words = Array.from(source.matchAll(/[\p{L}][\p{L}-]*/gu));
    const word = words.find(match => match[0].length >= 3 && !ignored.has(match[0].toLocaleLowerCase('pt-BR')) && !seen.has(match[0].toLocaleLowerCase('pt-BR')));
    if (!pair && (!word || words.length < 3)) continue;
    const term = pair ? pair[1].trim() : word![0];
    const key = term.toLocaleLowerCase('pt-BR');
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({
      term, source, explanation: pair ? pair[2] : source,
      prompt: pair ? 'Qual conceito corresponde a esta descrição? ' + pair[2] :
        'Complete o trecho: ' + source.slice(0, word!.index) + '_____' + source.slice(word!.index + term.length),
    });
    if (items.length === 30) break;
  }
  return items;
}

export function choicesFor(items: Item[], index: number) {
  const choices = items.filter((_, i) => i !== index).map(item => item.term);
  function shuffle(list: string[]) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  return shuffle([items[index].term, ...shuffle(choices).slice(0, 3)]);
}
