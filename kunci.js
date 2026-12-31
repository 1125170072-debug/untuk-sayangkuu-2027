/* Bagian bersama untuk web dan editor. Semua operasi dilakukan secara lokal. */
(function (root) {
  'use strict';
  const te = new TextEncoder();
  const td = new TextDecoder();
  const put64 = bytes => {
    let out = '';
    for (let i=0; i<bytes.length; i+=8192) out += String.fromCharCode(...bytes.subarray(i, i+8192));
    return btoa(out);
  };
  const get64 = str => {
    const raw = atob(str);
    const bytes = new Uint8Array(raw.length);
    for (let i=0; i<raw.length; i++) bytes[i]=raw.charCodeAt(i);
    return bytes;
  };
  async function key(pin, salt) {
    const material = await crypto.subtle.importKey('raw',te.encode(pin),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},
      material,{name:'AES-GCM',length:256}, false, ['encrypt','decrypt']);
  }
  function check(d) {
    if (!d || typeof d.surat !== 'string' || !d.surat.trim() ||
      !/^628[0-9]{7,12}$/.test(d.nomor) || typeof d.pengirim !== 'string' || !d.pengirim.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal) || !Number.isFinite(Date.parse(d.tanggal+'T00:00:00+07:00')) ||
      !Array.isArray(d.foto) || d.foto.length !== 3 || d.foto.some(p => typeof p.teks!=='string' ||
      (p.gambar && !/^data:image\/(jpeg|png|webp);base64,/.test(p.gambar)))) throw new Error('Isi data belum lengkap.');
    return d;
  }
  async function seal(pin,publicData,data) {
    if (!/^\d{6}$/.test(pin)) throw new Error('Gunakan enam angka untuk PIN.');
    const salt = crypto.getRandomValues(new Uint8Array(16)),iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(pin,salt),te.encode(JSON.stringify(check(data))));
    return {versi:1,nama:publicData.nama,petunjuk:publicData.petunjuk,garam:put64(salt),iv:put64(iv),isi:put64(new Uint8Array(ciphertext))};
  }
  async function open(pin,bag) {
    if (!bag || bag.versi !== 1) throw new Error('File data.js tidak cocok.');
    const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:get64(bag.iv)},await key(pin,get64(bag.garam)),get64(bag.isi));
    return check(JSON.parse(td.decode(raw)));
  }
  root.Kado={seal,open,serialize:data => 'window.KEJUTAN = '+JSON.stringify(data)+';\n'};
})(globalThis);
