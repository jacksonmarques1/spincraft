export class DomainError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export function text(value, limit = 300) {
  if (typeof value !== 'string') throw new DomainError('Preencha todos os campos obrigatórios.');
  const result = value.trim();
  if (!result || result.length > limit) throw new DomainError(`Use entre 1 e ${limit} caracteres.`);
  return result;
}

export function optionalText(value, limit = 500) {
  if (value == null || value === '') return '';
  return text(value, limit);
}

export function imageUrl(value) {
  if (!value) return '';
  let url;
  try { url = new URL(text(value, 1000)); }
  catch { throw new DomainError('Informe uma URL de imagem válida.'); }
  if (url.protocol !== 'https:') throw new DomainError('A imagem precisa usar HTTPS.');
  return url.toString();
}
