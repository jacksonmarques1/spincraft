export type SavedStudy = {
  version: 1;
  title: string;
  kind: 'study' | 'flashcards';
  updatedAt: string;
  data: unknown;
};
export const studyPrefix = 'spincraft:study:v1:';

export function readStudy(id: string): SavedStudy | null {
  const raw = localStorage.getItem(studyPrefix + id);
  if (!raw) return null;
  const value = JSON.parse(raw);
  if (value?.version !== 1 || typeof value.title !== 'string' ||
    !['study', 'flashcards'].includes(value.kind) || typeof value.updatedAt !== 'string') return null;
  return value;
}

export function listStudies() {
  const studies: (SavedStudy & { id: string })[] = [];
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index);
    if (!key?.startsWith(studyPrefix)) continue;
    const id = key.slice(studyPrefix.length);
    try {
      const study = readStudy(id);
      if (study) studies.push({ ...study, id });
    } catch { /* A damaged entry must not hide the other studies. */ }
  }
  return studies.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
