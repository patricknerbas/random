/* Giro: storage for the dealer's store, cars and photos, kept on this device (IndexedDB).
   Shared by the dealer panel (painel.html) and the showroom preview (index.html?minha). */
(function () {
  const DB_NAME = 'giro', DB_VERSION = 1;
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');            // dealer profile
        if (!d.objectStoreNames.contains('cars')) d.createObjectStore('cars', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos');    // id -> Blob
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const t = d.transaction(store, mode), s = t.objectStore(store);
      let out;
      Promise.resolve(fn(s)).then(v => { out = v; });
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('Não foi possível salvar. O armazenamento do aparelho pode estar cheio.'));
    });
  }
  const req2p = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- dealer ----------
  const getDealer = () => tx('kv', 'readonly', s => req2p(s.get('dealer')));
  const saveDealer = dealer => tx('kv', 'readwrite', s => { s.put(dealer, 'dealer'); });

  // ---------- cars ----------
  async function listCars() {
    const cars = await tx('cars', 'readonly', s => req2p(s.getAll()));
    return (cars || []).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  }
  const getCar = id => tx('cars', 'readonly', s => req2p(s.get(id)));
  const saveCar = car => tx('cars', 'readwrite', s => { car.updated = Date.now(); s.put(car); });
  async function deleteCar(id) {
    const car = await getCar(id);
    await tx('cars', 'readwrite', s => { s.delete(id); });
    if (car) for (const p of car.photos || []) await deletePhoto(p);
  }

  // ---------- photos ----------
  // shrink in the browser: phone photos are 3-12 MB, a showroom needs ~1600 px
  async function shrink(file, max = 1600, quality = 0.82) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
    const img = bmp || await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Foto inválida')); i.src = URL.createObjectURL(file); });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Foto inválida')), 'image/jpeg', quality));
  }
  async function addPhoto(file) {
    const blob = await shrink(file), id = 'p_' + uid();
    await tx('photos', 'readwrite', s => { s.put(blob, id); });
    return id;
  }
  const deletePhoto = id => tx('photos', 'readwrite', s => { s.delete(id); });
  const urlCache = new Map();
  async function photoUrl(id) {
    if (urlCache.has(id)) return urlCache.get(id);
    const blob = await tx('photos', 'readonly', s => req2p(s.get(id)));
    const url = blob ? URL.createObjectURL(blob) : '';
    urlCache.set(id, url);
    return url;
  }

  window.GiroStore = { getDealer, saveDealer, listCars, getCar, saveCar, deleteCar, addPhoto, deletePhoto, photoUrl, uid };
})();
