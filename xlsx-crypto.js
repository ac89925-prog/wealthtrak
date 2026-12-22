// xlsx-crypto-v1: Excel's own password protection ("Agile Encryption", ECMA-376 / MS-OFFCRYPTO),
// the same format Excel uses for "Encrypt with Password": AES-256-CBC, password hashed 100,000 times
// with SHA-512, plus an HMAC-SHA512 integrity check. Uses the browser's Web Crypto and SheetJS's CFB writer.
(function (root) {
  'use strict';
  const S = root.crypto.subtle, te = new TextEncoder(), td = new TextDecoder();
  const BLK = {
    verIn: [0xfe, 0xa7, 0xd2, 0x76, 0x3b, 0x4b, 0x9e, 0x79], verVal: [0xd7, 0xaa, 0x0f, 0x6d, 0x30, 0x61, 0x34, 0x4e],
    key: [0x14, 0x6e, 0x0b, 0xe7, 0xab, 0xac, 0xd0, 0xd6], hmacKey: [0x5f, 0xb2, 0xad, 0x01, 0x0c, 0xb9, 0xe1, 0xf6],
    hmacVal: [0xa0, 0x67, 0x7f, 0x02, 0xb2, 0x2c, 0x84, 0x33],
  };
  const SPIN = 100000, SEG = 4096;
  const u8 = x => x instanceof Uint8Array ? x : new Uint8Array(x);
  const cat = (...a) => { let n = 0; a.forEach(x => { n += x.length; }); const o = new Uint8Array(n); let p = 0; a.forEach(x => { o.set(x, p); p += x.length; }); return o; };
  const rnd = n => root.crypto.getRandomValues(new Uint8Array(n));
  const le32 = i => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, i, true); return b; };
  const utf16 = s => { const b = new Uint8Array(s.length * 2); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); b[2 * i] = c & 255; b[2 * i + 1] = c >> 8; } return b; };
  const fit = (d, n) => d.length >= n ? d.slice(0, n) : cat(d, new Uint8Array(n - d.length).fill(0x36));
  const pad16 = d => d.length % 16 ? cat(d, new Uint8Array(16 - d.length % 16)) : d;
  const b64 = buf => { const u = u8(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const HASH = { SHA1: ['SHA-1', 20], SHA256: ['SHA-256', 32], SHA384: ['SHA-384', 48], SHA512: ['SHA-512', 64] };
  const digest = async (alg, d) => u8(await S.digest(alg, d));
  const aes = raw => S.importKey('raw', raw, 'AES-CBC', false, ['encrypt', 'decrypt']);
  async function cbcEnc(raw, iv, data) { const d = pad16(u8(data)); const c = u8(await S.encrypt({ name: 'AES-CBC', iv }, await aes(raw), d)); return c.slice(0, d.length); }
  async function cbcDec(raw, iv, data) {          // no padding: add one block that decrypts to valid PKCS#7 padding
    const k = await aes(raw); data = u8(data);
    const extra = u8(await S.encrypt({ name: 'AES-CBC', iv: data.slice(data.length - 16) }, k, new Uint8Array(0)));
    return u8(await S.decrypt({ name: 'AES-CBC', iv }, k, cat(data, extra)));
  }
  async function pwHash(alg, pw, salt, spin) {
    let h = await digest(alg, cat(salt, utf16(pw)));
    for (let i = 0; i < spin; i++) h = await digest(alg, cat(le32(i), h));
    return h;
  }
  const blockKey = async (alg, h, blk, n) => fit(await digest(alg, cat(h, new Uint8Array(blk))), n);
  const ivFor = async (alg, salt, blk) => fit(await digest(alg, cat(salt, u8(blk))), 16);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  // A keyset: the password-protected key block plus the secret file key. Made once from the password;
  // later backups reuse it (with fresh random data salts), so they need no password.
  async function makeKeyset(pw) {
    const pwSalt = rnd(16), h = await pwHash('SHA-512', pw, pwSalt, SPIN), secret = rnd(32), verIn = rnd(16);
    return {
      v: 1, spin: SPIN, pwSalt: b64(pwSalt), secret: b64(secret),
      encVerIn: b64(await cbcEnc(await blockKey('SHA-512', h, BLK.verIn, 32), pwSalt, verIn)),
      encVerVal: b64(await cbcEnc(await blockKey('SHA-512', h, BLK.verVal, 32), pwSalt, await digest('SHA-512', verIn))),
      encKey: b64(await cbcEnc(await blockKey('SHA-512', h, BLK.key, 32), pwSalt, secret)),
    };
  }

  async function encrypt(pkg, ks) {
    pkg = u8(pkg);
    const secret = ub64(ks.secret), kdSalt = rnd(16), size = new Uint8Array(8);
    new DataView(size.buffer).setUint32(0, pkg.length, true);
    const parts = [size];
    for (let i = 0, s = 0; s < pkg.length; i++, s += SEG) parts.push(await cbcEnc(secret, await ivFor('SHA-512', kdSalt, le32(i)), pkg.subarray(s, s + SEG)));
    const encPkg = cat(...parts), hmacKey = rnd(64);
    const hk = await S.importKey('raw', hmacKey, { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
    const hmacVal = u8(await S.sign('HMAC', hk, encPkg));
    const encHmacKey = await cbcEnc(secret, await ivFor('SHA-512', kdSalt, BLK.hmacKey), hmacKey);
    const encHmacVal = await cbcEnc(secret, await ivFor('SHA-512', kdSalt, BLK.hmacVal), hmacVal);
    const common = 'blockSize="16" keyBits="256" hashSize="64" cipherAlgorithm="AES" cipherChaining="ChainingModeCBC" hashAlgorithm="SHA512"';
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n'
      + '<encryption xmlns="http://schemas.microsoft.com/office/2006/encryption" xmlns:p="http://schemas.microsoft.com/office/2006/keyEncryptor/password" xmlns:c="http://schemas.microsoft.com/office/2006/keyEncryptor/certificate">'
      + `<keyData saltSize="16" ${common} saltValue="${b64(kdSalt)}"/>`
      + `<dataIntegrity encryptedHmacKey="${b64(encHmacKey)}" encryptedHmacValue="${b64(encHmacVal)}"/>`
      + '<keyEncryptors><keyEncryptor uri="http://schemas.microsoft.com/office/2006/keyEncryptor/password">'
      + `<p:encryptedKey spinCount="${ks.spin}" saltSize="16" ${common} saltValue="${ks.pwSalt}" encryptedVerifierHashInput="${ks.encVerIn}" encryptedVerifierHashValue="${ks.encVerVal}" encryptedKeyValue="${ks.encKey}"/>`
      + '</keyEncryptor></keyEncryptors></encryption>';
    const info = cat(new Uint8Array([4, 0, 4, 0, 0x40, 0, 0, 0]), te.encode(xml));
    const CFB = root.XLSX.CFB, cfb = CFB.utils.cfb_new();
    CFB.utils.cfb_add(cfb, 'EncryptionInfo', info);
    CFB.utils.cfb_add(cfb, 'EncryptedPackage', encPkg);
    CFB.utils.cfb_del(cfb, '\u0001Sh33tJ5');
    return u8(CFB.write(cfb, { type: 'array' }));
  }

  const isProtected = b => { b = u8(b); return b.length > 8 && b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0; };
  class WrongPassword extends Error { constructor() { super('That password doesn’t open this file.'); this.wrongPassword = true; } }

  function info(bytes) {
    const CFB = root.XLSX.CFB, cfb = CFB.read(u8(bytes), { type: 'array' });
    const ei = CFB.find(cfb, 'EncryptionInfo'), ep = CFB.find(cfb, 'EncryptedPackage');
    if (!ei || !ep) throw new Error('This isn’t a password-protected Excel file.');
    const ib = u8(ei.content);
    if (!(ib[0] === 4 && ib[2] === 4)) throw new Error('This file uses an older kind of Excel password that WealthTrak can’t open. Save it again from a recent Excel.');
    const xml = td.decode(ib.subarray(8));
    const tag = name => { const m = new RegExp('<(?:\\w+:)?' + name + '\\b([^>]*)>').exec(xml); if (!m) throw new Error('Unreadable Excel protection details.'); const o = {}; m[1].replace(/(\w+)="([^"]*)"/g, (_, k, v) => { o[k] = v; }); return o; };
    return { kd: tag('keyData'), di: tag('dataIntegrity'), ek: tag('encryptedKey'), pkg: u8(ep.content) };
  }

  // Decrypt with the password, or with a saved keyset when the file was made with it. Returns the plain .xlsx bytes
  // and the keyset (so a restored iPhone can keep making backups with the same password).
  async function decrypt(bytes, { password, keyset } = {}) {
    const { kd, di, ek, pkg } = info(bytes);
    const [kAlg] = HASH[ek.hashAlgorithm] || [], [dAlg, dLen] = HASH[kd.hashAlgorithm] || [];
    if (!kAlg || !dAlg || ek.cipherAlgorithm !== 'AES' || kd.cipherAlgorithm !== 'AES') throw new Error('This Excel file uses protection WealthTrak doesn’t support.');
    const kBytes = (+ek.keyBits) / 8, dBytes = (+kd.keyBits) / 8;
    let secret, ks = null;
    if (keyset && keyset.encKey === ek.encryptedKeyValue) { secret = ub64(keyset.secret); ks = keyset; }
    else {
      if (password == null) throw new WrongPassword();
      const salt = ub64(ek.saltValue), h = await pwHash(kAlg, password, salt, +ek.spinCount);
      const verIn = (await cbcDec(await blockKey(kAlg, h, BLK.verIn, kBytes), salt, ub64(ek.encryptedVerifierHashInput))).slice(0, +ek.saltSize);
      const verVal = (await cbcDec(await blockKey(kAlg, h, BLK.verVal, kBytes), salt, ub64(ek.encryptedVerifierHashValue))).slice(0, +ek.hashSize);
      if (!same(await digest(kAlg, verIn), verVal)) throw new WrongPassword();
      secret = (await cbcDec(await blockKey(kAlg, h, BLK.key, kBytes), salt, ub64(ek.encryptedKeyValue))).slice(0, dBytes);
      if (kAlg === 'SHA-512' && kBytes === 32 && dBytes === 32)
        ks = { v: 1, spin: +ek.spinCount, pwSalt: ek.saltValue, secret: b64(secret), encVerIn: ek.encryptedVerifierHashInput, encVerVal: ek.encryptedVerifierHashValue, encKey: ek.encryptedKeyValue };
    }
    const kdSalt = ub64(kd.saltValue);
    if (di.encryptedHmacKey) {                   // integrity check: the file hasn't been altered
      const hmacKey = (await cbcDec(secret, await ivFor(dAlg, kdSalt, BLK.hmacKey), ub64(di.encryptedHmacKey))).slice(0, dLen);
      const want = (await cbcDec(secret, await ivFor(dAlg, kdSalt, BLK.hmacVal), ub64(di.encryptedHmacValue))).slice(0, dLen);
      const hk = await S.importKey('raw', hmacKey, { name: 'HMAC', hash: dAlg }, false, ['sign']);
      if (!same(u8(await S.sign('HMAC', hk, pkg)), want)) throw new Error('This file has been damaged or changed outside Excel.');
    }
    const dv = new DataView(pkg.buffer, pkg.byteOffset, 8), size = dv.getUint32(0, true) + dv.getUint32(4, true) * 4294967296;
    const parts = [];
    for (let i = 0, s = 8; s < pkg.length; i++, s += SEG) parts.push(await cbcDec(secret, await ivFor(dAlg, kdSalt, le32(i)), pkg.subarray(s, Math.min(s + SEG, pkg.length))));
    return { bytes: cat(...parts).slice(0, size), keyset: ks };
  }

  root.XlsxCrypto = { makeKeyset, encrypt, decrypt, isProtected, WrongPassword, b64, ub64 };
})(typeof window !== 'undefined' ? window : globalThis);
