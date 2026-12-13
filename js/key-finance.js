// Kunci privat tanda tangan nota finance.
// Dipakai lokal di komputer toko (atau di browser pemilik yang mengimpor berkas kunci terenkripsi).
// Kunci privat TIDAK pernah dikirim ke GitHub.
(function(){
  "use strict";

  const STORE = "akioFinance.signing.v1";
  const SESSION = "akioFinance.unlock";
  const KEY_FILE = "./data/signing-key.enc.json";
  // Cloudflare Workers membatasi PBKDF2 maksimal 100.000 iterasi.
  // Gunakan 100.000 agar kotak kunci yang sama bisa dibuka lokal DAN oleh Worker.
  const ITER = 100000;
  const FORMAT = "AKIOFIN1";

  let signKeys = null;
  let activeBox = null;
  let keyPass = "";
  let ready = false;
  try{ keyPass = sessionStorage.getItem(SESSION) || ""; }catch(e){}

  function isLocal(){
    return location.protocol === "http:"
      || location.protocol === "file:"
      || location.hostname === "localhost"
      || location.hostname === "127.0.0.1";
  }
  function canFetchKeyFile(){
    return location.protocol === "http:"
      || (location.protocol === "https:" && (location.hostname === "localhost" || location.hostname === "127.0.0.1"));
  }
  function b64url(buf){
    const bytes = new Uint8Array(buf);
    let s = "";
    for(let i=0;i<bytes.length;i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  }
  function fromB64url(str){
    const s = String(str||"").replace(/-/g,"+").replace(/_/g,"/");
    const pad = s + "=".repeat((4 - s.length % 4) % 4);
    const bin = atob(pad);
    const out = new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function computeFingerprint(publicJwk){
    const canonPub = JSON.stringify({
      crv: publicJwk.crv || "P-256",
      kty: publicJwk.kty || "EC",
      x: publicJwk.x,
      y: publicJwk.y
    });
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonPub));
    const bytes = new Uint8Array(hash);
    let hex = "";
    for(let i=0;i<4;i++) hex += bytes[i].toString(16).padStart(2,"0");
    return hex.toUpperCase();
  }
  async function deriveKey(pass, salt, iterations){
    const material = await crypto.subtle.importKey(
      "raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      { name:"PBKDF2", salt: salt, iterations: iterations || ITER, hash:"SHA-256" },
      material, { name:"AES-GCM", length:256 }, false, ["encrypt","decrypt"]
    );
  }
  async function sealPrivate(obj, pass){
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const aes = await deriveKey(pass, salt, ITER);
    const cipher = await crypto.subtle.encrypt(
      { name:"AES-GCM", iv: iv }, aes, new TextEncoder().encode(JSON.stringify(obj))
    );
    return {
      app:"akio-finance", type:"signing-key", version:1,
      alg:"ECDSA-P256-SHA256", enc:"PBKDF2-SHA256/AES-GCM", iterations:ITER,
      salt:b64url(salt), iv:b64url(iv), data:b64url(cipher),
      publicJwk:obj.publicJwk, fingerprint:obj.fingerprint, createdAt:Date.now()
    };
  }
  async function openPrivate(box, pass){
    if(!box || !box.salt || !box.iv || !box.data) throw new Error("Berkas kunci tidak lengkap");
    const aes = await deriveKey(pass, fromB64url(box.salt), box.iterations || ITER);
    const plain = await crypto.subtle.decrypt(
      { name:"AES-GCM", iv:fromB64url(box.iv) }, aes, fromB64url(box.data)
    );
    return JSON.parse(new TextDecoder().decode(plain));
  }
  function readStoredBox(){
    let raw = null;
    try{ raw = localStorage.getItem(STORE); }catch(e){}
    if(!raw) return null;
    try{ return JSON.parse(raw); }
    catch(e){ throw new Error("Kunci di browser rusak"); }
  }
  async function readFileBox(){
    if(!canFetchKeyFile()) return null;
    try{
      const res = await fetch(KEY_FILE, { cache:"no-store" });
      if(!res.ok) return null;
      const box = await res.json();
      if(box && box.salt && box.iv && box.data) return box;
    }catch(e){}
    return null;
  }
  async function readBox(){
    const storedBox = readStoredBox();
    const fileBox = await readFileBox();
    if(fileBox && storedBox){
      const fileTs = Number(fileBox.createdAt) || 0;
      const storedTs = Number(storedBox.createdAt) || 0;
      if(fileTs > storedTs){
        try{ localStorage.setItem(STORE, JSON.stringify(fileBox)); }catch(e){}
        activeBox = fileBox;
        return fileBox;
      }
      activeBox = storedBox;
      return storedBox;
    }
    const chosen = storedBox || fileBox || null;
    activeBox = chosen;
    return chosen;
  }
  async function ensureKeys(){
    if(ready && signKeys) return signKeys;
    if(!(window.crypto && crypto.subtle)) throw new Error("Browser tidak mendukung Web Crypto");
    const box = await readBox();
    if(!box) throw new Error(isLocal()
      ? "Berkas kunci nota tidak ditemukan. Buat kunci baru atau impor file kunci di Pengaturan."
      : "Kunci privat belum tersedia di browser ini. Gunakan Worker atau impor file kunci di Pengaturan.");
    if(!keyPass) throw new Error("Kunci nota terkunci. Buka Pengaturan → isi kata sandi → Buka kunci.");
    let plain;
    try{ plain = await openPrivate(box, keyPass); }
    catch(e){
      keyPass = "";
      try{ sessionStorage.removeItem(SESSION); }catch(_){}
      throw new Error("Kata sandi kunci salah, atau berkas kunci rusak");
    }
    if(!plain.privateJwk || !plain.publicJwk) throw new Error("Isi kunci tidak lengkap");
    signKeys = plain;
    ready = true;
    try{ localStorage.setItem(STORE, JSON.stringify(box)); }catch(e){}
    return signKeys;
  }
  async function unlock(pass){
    if(!pass) throw new Error("Isi kata sandi kunci dulu");
    if(!(window.crypto && crypto.subtle)) throw new Error("Browser tidak mendukung Web Crypto");
    const box = await readBox();
    if(!box) throw new Error("Berkas kunci nota tidak ditemukan di perangkat ini. Buat kunci baru atau impor file kunci dulu.");
    let plain;
    try{ plain = await openPrivate(box, pass); }
    catch(e){ throw new Error("Kata sandi kunci salah, atau berkas kunci rusak"); }
    if(!plain.privateJwk || !plain.publicJwk) throw new Error("Isi kunci tidak lengkap");
    if(plain.fingerprint && box.fingerprint && plain.fingerprint !== box.fingerprint){
      throw new Error("Sidik kunci tidak cocok");
    }
    signKeys = plain;
    activeBox = box;
    keyPass = pass;
    ready = true;
    try{
      localStorage.setItem(STORE, JSON.stringify(box));
      sessionStorage.setItem(SESSION, pass);
    }catch(e){}
    return true;
  }
  async function generateNewKey(pass){
    if(!(window.crypto && crypto.subtle)) throw new Error("Browser tidak mendukung Web Crypto");
    if(String(pass||"").length < 8) throw new Error("Kata sandi baru minimal 8 karakter");
    const kp = await crypto.subtle.generateKey(
      { name:"ECDSA", namedCurve:"P-256" }, true, ["sign","verify"]
    );
    const privateJwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
    const rawPub = await crypto.subtle.exportKey("jwk", kp.publicKey);
    const publicJwk = {
      key_ops: ["verify"],
      ext: true,
      kty: rawPub.kty || "EC",
      x: rawPub.x,
      y: rawPub.y,
      crv: rawPub.crv || "P-256"
    };
    const fingerprint = await computeFingerprint(publicJwk);
    const plain = { privateJwk, publicJwk, fingerprint };
    const sealed = await sealPrivate(plain, pass);
    try{
      localStorage.setItem(STORE, JSON.stringify(sealed));
      sessionStorage.setItem(SESSION, pass);
    }catch(e){}
    signKeys = plain;
    activeBox = sealed;
    keyPass = pass;
    ready = true;
    return sealed;
  }
  async function importEncrypted(jsonText){
    let box;
    try{ box = JSON.parse(String(jsonText||"")); }
    catch(e){ throw new Error("File bukan JSON yang valid"); }
    if(!box || !box.salt || !box.iv || !box.data || !box.publicJwk){
      throw new Error("Format file kunci tidak valid (bukan berkas signing-key.enc.json)");
    }
    if(!box.fingerprint){
      box.fingerprint = await computeFingerprint(box.publicJwk);
    }
    try{
      localStorage.setItem(STORE, JSON.stringify(box));
      sessionStorage.removeItem(SESSION);
    }catch(e){}
    signKeys = null;
    activeBox = box;
    keyPass = "";
    ready = false;
    return box;
  }
  async function changePassword(oldPass, newPass){
    if(String(newPass||"").length < 8) throw new Error("Kata sandi baru minimal 8 karakter");
    const box = await readBox();
    if(!box) throw new Error("Berkas kunci nota tidak ditemukan");
    let plain;
    try{ plain = await openPrivate(box, oldPass); }
    catch(e){ throw new Error("Kata sandi saat ini salah"); }
    const sealed = await sealPrivate(plain, newPass);
    try{
      localStorage.setItem(STORE, JSON.stringify(sealed));
      sessionStorage.setItem(SESSION, newPass);
    }catch(e){}
    signKeys = plain;
    activeBox = sealed;
    keyPass = newPass;
    ready = true;
    return true;
  }
  function canonical(no, tanggal, nama, total, kid){
    return JSON.stringify([
      FORMAT, String(no||""), String(tanggal||""), String(nama||""), String(total||""), String(kid||"")
    ]);
  }
  async function signCanonical(canon){
    const keys = await ensureKeys();
    const key = await crypto.subtle.importKey(
      "jwk", keys.privateJwk, { name:"ECDSA", namedCurve:"P-256" }, false, ["sign"]
    );
    const sig = await crypto.subtle.sign(
      { name:"ECDSA", hash:"SHA-256" }, key, new TextEncoder().encode(canon)
    );
    return b64url(sig);
  }
  function activeFingerprint(){
    return (signKeys && signKeys.fingerprint)
      || (activeBox && activeBox.fingerprint)
      || (window.AKIO_FINANCE_VERIFY && window.AKIO_FINANCE_VERIFY.fingerprint)
      || "";
  }
  async function buildVerifyConfigJs(boxOverride){
    const box = boxOverride || activeBox || await readBox();
    if(!box || !box.publicJwk || !box.fingerprint){
      throw new Error("Kunci publik tidak tersedia untuk membuat verifikasi-kunci.js");
    }
    const existing = window.AKIO_FINANCE_VERIFY || {};
    const cfg = {
      alg: "ECDSA-P256-SHA256",
      format: FORMAT,
      fingerprint: box.fingerprint,
      publicJwk: box.publicJwk,
      verifyUrl: existing.verifyUrl || "https://azrlock-maker.github.io/finance-akioflorist/",
      signUrl: existing.signUrl || ""
    };
    return "// Kunci PUBLIK nota finance Akio Florist. Aman untuk disimpan di repo publik.\n"
      + "window.AKIO_FINANCE_VERIFY = " + JSON.stringify(cfg, null, 2) + ";\n";
  }
  async function status(){
    const box = await readBox();
    let storedCreatedAt = null;
    try{
      const stored = readStoredBox();
      if(stored) storedCreatedAt = stored.createdAt || 0;
    }catch(e){}
    let fileCreatedAt = null;
    const fileBox = await readFileBox();
    if(fileBox) fileCreatedAt = fileBox.createdAt || 0;
    const verifyFp = (window.AKIO_FINANCE_VERIFY && window.AKIO_FINANCE_VERIFY.fingerprint) || "";
    const boxFp = (box && box.fingerprint) || "";
    return {
      ready: ready && !!signKeys,
      isLocal: isLocal(),
      canFetchKeyFile: canFetchKeyFile(),
      hasBox: !!box,
      hasStoredBox: storedCreatedAt !== null,
      hasFileBox: fileCreatedAt !== null,
      storedCreatedAt,
      fileCreatedAt,
      stale: !!(storedCreatedAt !== null && fileCreatedAt !== null && storedCreatedAt !== fileCreatedAt),
      fingerprint: boxFp || verifyFp || "—",
      verifyFingerprint: verifyFp || "—",
      publicKeyMismatch: !!(boxFp && verifyFp && boxFp !== verifyFp)
    };
  }
  async function exportEncrypted(){
    const box = await readBox();
    if(!box) throw new Error("Tidak ada kunci untuk diekspor");
    return JSON.stringify(Object.assign({ app:"akio-finance", type:"signing-key", version:1 }, box), null, 2);
  }
  function lock(){
    signKeys = null;
    keyPass = "";
    ready = false;
    try{ sessionStorage.removeItem(SESSION); }catch(e){}
  }

  window.FinanceKey = {
    format: FORMAT,
    isLocal,
    canFetchKeyFile,
    ensureKeys,
    unlock,
    generateNewKey,
    importEncrypted,
    changePassword,
    lock,
    canonical,
    signCanonical,
    activeFingerprint,
    buildVerifyConfigJs,
    status,
    exportEncrypted
  };

  // Coba membuka otomatis memakai kata sandi sesi ini (jika ada). Gagal ditoleransi.
  window.addEventListener("DOMContentLoaded", () => {
    ensureKeys().catch(() => {});
  });
})();
