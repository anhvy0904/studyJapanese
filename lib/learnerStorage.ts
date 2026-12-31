// One identity per document. Sign-in/out reloads the app so pending effects
// from the old learner can only write to that learner's namespace.
const namespace = 'jlpt:user:';
let prefix = '';
let onWrite: ((key:string) => void) | undefined;
export function observeLearnerWrites(listener?: (key:string) => void) {
  onWrite = listener;
}
export function hasLearner() { return !!prefix; }
export function currentLearner(id: string) {
  return prefix === namespace + id + ':';
}
export function changedLearnerKey(key: string | null) {
  return prefix && key?.startsWith(prefix) ? key.slice(prefix.length) : null;
}

export function selectLearner(id?: string) {
  prefix = id ? namespace + id + ':' : '';
}

export const learnerStorage = {
  getItem(key: string) {
    return localStorage.getItem(prefix + key);
  },
  setItem(key: string, value: string) {
    if (onWrite && localStorage.getItem(prefix + key) === value) return;
    localStorage.setItem(prefix + key, value);
    onWrite?.(key);
  },
  removeItem(key: string) {
    localStorage.removeItem(prefix + key);
    onWrite?.(key);
  },
  keys() {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (prefix ? key.startsWith(prefix) : !key.startsWith(namespace))) {
        keys.push(key.slice(prefix.length));
      }
    }
    return keys;
  },
};
