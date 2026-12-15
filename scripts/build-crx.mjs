import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [, , zipPath, outputPath] = process.argv;

if (!zipPath || !outputPath) {
  console.error("Usage: node scripts/build-crx.mjs <extension.zip> <output.crx>");
  process.exit(1);
}

const keyPath = process.env.CRX_SIGNING_KEY
  || path.join(os.homedir(), ".config", "clash-proxy-extension", "signing-key.pem");

fs.mkdirSync(path.dirname(keyPath), { recursive: true });

if (!fs.existsSync(keyPath)) {
  execFileSync("openssl", [
    "genpkey",
    "-algorithm", "RSA",
    "-pkeyopt", "rsa_keygen_bits:2048",
    "-out", keyPath
  ], {
    stdio: "ignore"
  });
  fs.chmodSync(keyPath, 0o600);
  console.log(`Generated CRX signing key at ${keyPath}`);
}

function uint32LE(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value);
  return buffer;
}

function varint(value) {
  const bytes = [];
  let remaining = value;

  do {
    let byte = remaining & 0x7f;
    remaining >>>= 7;
    if (remaining > 0) {
      byte |= 0x80;
    }
    bytes.push(byte);
  } while (remaining > 0);

  return Buffer.from(bytes);
}

function lengthDelimited(fieldNumber, payload) {
  return Buffer.concat([
    varint((fieldNumber << 3) | 2),
    varint(payload.length),
    payload
  ]);
}

const privateKey = crypto.createPrivateKey(fs.readFileSync(keyPath));
const publicKeyDer = crypto.createPublicKey(privateKey).export({
  type: "spki",
  format: "der"
});
const crxId = crypto.createHash("sha256").update(publicKeyDer).digest().subarray(0, 16);
const signedHeaderData = lengthDelimited(1, crxId);
const archive = fs.readFileSync(zipPath);

const signingInput = Buffer.concat([
  Buffer.from("CRX3 SignedData\0", "binary"),
  uint32LE(signedHeaderData.length),
  signedHeaderData,
  archive
]);

const signature = crypto.sign("sha256", signingInput, privateKey);
const keyProof = Buffer.concat([
  lengthDelimited(1, publicKeyDer),
  lengthDelimited(2, signature)
]);
const header = Buffer.concat([
  lengthDelimited(2, keyProof),
  lengthDelimited(10000, signedHeaderData)
]);
const crx = Buffer.concat([
  Buffer.from("Cr24", "binary"),
  uint32LE(3),
  uint32LE(header.length),
  header,
  archive
]);

if (!crypto.verify("sha256", signingInput, crypto.createPublicKey(privateKey), signature)) {
  throw new Error("CRX signature self-check failed");
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, crx);

console.log(`CRX ID: ${[...crxId].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`);
console.log(outputPath);
