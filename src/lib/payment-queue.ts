// Private browser-local drafts; credentials are supplied only by the verified session at send time.
export type PaymentDraft = { id: string; profileId: string; file: File; amount: number; month: string; createdAt: string };
const STORE = 'drafts';

async function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('ssvm-payment-drafts-v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Could not save screenshot on this phone. Keep this page open and retry.'));
  });
}

async function transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await database();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = action(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(request.result); };
    tx.onerror = tx.onabort = () => { db.close(); reject(new Error('Could not save payment draft. Please retry.')); };
  });
}

export async function savePaymentDraft(draft: PaymentDraft) {
  await transaction('readwrite', store => store.put(draft));
  window.dispatchEvent(new Event('ssvm-payment-queue'));
}
export async function paymentDrafts(profileId: string) {
  const rows = await transaction<PaymentDraft[]>('readonly', store => store.getAll());
  return rows.filter(row => row.profileId === profileId);
}
export async function removePaymentDraft(id: string) {
  await transaction('readwrite', store => store.delete(id));
  window.dispatchEvent(new Event('ssvm-payment-queue'));
}