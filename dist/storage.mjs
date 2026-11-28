import {firebaseConfig} from './firebase-config.mjs';

const appPath = new URL('.',location.href).pathname;
const databaseName = `rewear:${appPath}:v1`;

export function openLocal() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open(databaseName,1);
    request.onupgradeneeded = () => {
      for (const collection of ['items','looks','settings']) request.result.createObjectStore(collection);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const run = (collection,mode,operation) => new Promise((done,fail) => {
        const transaction = db.transaction(collection,mode);
        const result = operation(transaction.objectStore(collection));
        transaction.oncomplete = () => done(result.result);
        transaction.onerror = () => fail(transaction.error);
        transaction.onabort = () => fail(transaction.error);
      });
      resolve({
        all: collection => run(collection,'readonly',store => store.getAll()),
        get: (collection,id) => run(collection,'readonly',store => store.get(id)),
        put: (collection,id,data) => run(collection,'readwrite',store => store.put(data,id)),
        drop: (collection,id) => run(collection,'readwrite',store => store.delete(id))
      });
    };
  });
}

export const cloudEnabled = Boolean(firebaseConfig?.apiKey && firebaseConfig?.projectId && firebaseConfig?.authDomain);

export async function openCloud() {
  const sdk = 'https://www.gstatic.com/firebasejs/12.12.0/';
  const [base,auth,fire] = await Promise.all([
    import(`${sdk}firebase-app.js`), import(`${sdk}firebase-auth.js`), import(`${sdk}firebase-firestore.js`)
  ]);
  const app = base.initializeApp(firebaseConfig,'rewear');
  const session = auth.getAuth(app);
  await auth.setPersistence(session,auth.browserSessionPersistence);
  const db = fire.initializeFirestore(app,{localCache:fire.memoryLocalCache()});
  const provider = new auth.GoogleAuthProvider();
  return {
    watch: listener => auth.onAuthStateChanged(session,listener),
    signIn: () => auth.signInWithPopup(session,provider),
    signOut: () => auth.signOut(session),
    store(uid) {
      const group = collection => fire.collection(db,'users',uid,collection);
      const record = (collection,id) => fire.doc(group(collection),id);
      return {
        all: async collection => (await fire.getDocsFromServer(group(collection))).docs.map(doc => doc.data()),
        get: async (collection,id) => (await fire.getDocFromServer(record(collection,id))).data(),
        put: (collection,id,data) => fire.setDoc(record(collection,id),data),
        drop: (collection,id) => fire.deleteDoc(record(collection,id))
      };
    }
  };
}
