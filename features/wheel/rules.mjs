import { randomUUID } from 'node:crypto';
import { DomainError, text } from '../../lib/domain.mjs';

export function validateOptions(options) {
  if (!Array.isArray(options) || options.length < 2 || options.length > 16) throw new DomainError('Cadastre de 2 a 16 opções.');
  return options.map((option) => {
    const color = option?.color;
    if (typeof color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(color)) throw new DomainError('Escolha uma cor válida para cada opção.');
    return { id: randomUUID(), label: text(option.label, 70), color };
  });
}
