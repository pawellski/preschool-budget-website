// Shared by every password-protected page: fetches an encrypted file and
// decrypts it in the browser with the password kept in sessionStorage.

const KEY_LEN = 32;
const IV_LEN = 16;
const ITERATIONS = 10000;

async function deriveKeyAndInitializationVector(password, salt, keyLen = KEY_LEN, ivLen = IV_LEN, iterations = ITERATIONS) {
  const encoder = new TextEncoder();

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256"
    },
    keyMaterial,
    (keyLen + ivLen) * 8
  );

  const derived = new Uint8Array(derivedBits);

  return {
    key: derived.slice(0, keyLen),
    iv: derived.slice(keyLen, keyLen + ivLen)
  };
}

async function decrypt(encBase64, password) {
    const encBytes = Uint8Array.from(atob(encBase64), c => c.charCodeAt(0));

    const header = encBytes.slice(0, 8);
    const salt = encBytes.slice(8, 16);
    const data = encBytes.slice(16);

    const headerStr = new TextDecoder().decode(header);
    if (headerStr !== "Salted__") {
        throw new Error("Inproper cryptogram format.");
    }

    const { key, iv } = await deriveKeyAndInitializationVector(password, salt);

    const cryptoKey = await crypto.subtle.importKey(
        "raw",
        key,
        "AES-CBC",
        false,
        ["decrypt"]
    );

    const decrypted = await crypto.subtle.decrypt(
        { name: "AES-CBC", iv: iv },
        cryptoKey,
        data
    );

    return new TextDecoder().decode(decrypted);
}

class DataLoadError extends Error {
    constructor(kind, filePath, cause) {
        super(`${kind}: ${filePath}`);
        this.kind = kind; // "network" | "missing" | "decrypt"
        this.filePath = filePath;
        this.cause = cause;
    }
}

async function fetchEncrypted(filePath) {
    let response;
    try {
        response = await fetch(filePath, { cache: "no-cache" });
    } catch (ex) {
        throw new DataLoadError("network", filePath, ex);
    }
    if (!response.ok) {
        throw new DataLoadError("missing", filePath);
    }
    return response.text();
}

async function loadAndDecryptFile(filePath, password) {
    const encBase64Json = await fetchEncrypted(filePath);
    try {
        const decryptedText = await decrypt(encBase64Json.trim(), password);
        return JSON.parse(decryptedText);
    } catch (ex) {
        throw new DataLoadError("decrypt", filePath, ex);
    }
}
