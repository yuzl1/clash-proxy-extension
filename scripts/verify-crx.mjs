import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const crxPath = process.argv[2];

if (!crxPath || !fs.existsSync(crxPath)) {
  console.error("Usage: node scripts/verify-crx.mjs <extension.crx>");
  process.exit(1);
}

function readVarint(buffer, offset) {
  let value = 0;
  let shift = 0;
  let cursor = offset;

  while (cursor < buffer.length) {
    const byte = buffer[cursor];
    cursor += 1;
    value |= (byte & 0x7f) << shift;

    if ((byte & 0x80) === 0) {
      return { value: value >>> 0, offset: cursor };
    }

    shift += 7;
    if (shift > 35) {
      throw new Error("Invalid protobuf varint");
    }
  }

  throw new Error("Unexpected end of protobuf data");
}

function parseFields(buffer) {
  const fields = [];
  let offset = 0;

  while (offset < buffer.length) {
    const tag = readVarint(buffer, offset);
    offset = tag.offset;
    const fieldNumber = Math.floor(tag.value / 8);
    const wireType = tag.value & 7;

    if (wireType !== 2) {
      throw new Error(`Unsupported protobuf wire type ${wireType}`);
    }

    const length = readVarint(buffer, offset);
    offset = length.offset;
    fields.push({
      fieldNumber,
      value: buffer.subarray(offset, offset + length.value)
    });
    offset += length.value;
  }

  return fields;
}

const crx = fs.readFileSync(crxPath);
assert.equal(crx.subarray(0, 4).toString("binary"), "Cr24", "CRX magic is invalid");
assert.equal(crx.readUInt32LE(4), 3, "CRX version must be 3");

const headerLength = crx.readUInt32LE(8);
const header = crx.subarray(12, 12 + headerLength);
const archive = crx.subarray(12 + headerLength);

const headerFields = parseFields(header);
const keyProofField = headerFields.find((field) => field.fieldNumber === 2);
const signedHeaderField = headerFields.find((field) => field.fieldNumber === 10000);

assert.ok(keyProofField, "CRX is missing the RSA key proof");
assert.ok(signedHeaderField, "CRX is missing signed_header_data");

const keyProofFields = parseFields(keyProofField.value);
const publicKeyDer = keyProofFields.find((field) => field.fieldNumber === 1)?.value;
const signature = keyProofFields.find((field) => field.fieldNumber === 2)?.value;

assert.ok(publicKeyDer, "CRX is missing the public key");
assert.ok(signature, "CRX is missing the signature");

const signedHeaderData = signedHeaderField.value;
const signedDataFields = parseFields(signedHeaderData);
const crxId = signedDataFields.find((field) => field.fieldNumber === 1)?.value;

assert.ok(crxId, "CRX is missing the extension ID");

const expectedCrxId = crypto.createHash("sha256")
  .update(publicKeyDer)
  .digest()
  .subarray(0, 16);

assert.deepEqual(crxId, expectedCrxId, "CRX ID does not match the public key");

const signedLength = Buffer.alloc(4);
signedLength.writeUInt32LE(signedHeaderData.length);
const signingInput = Buffer.concat([
  Buffer.from("CRX3 SignedData\0", "binary"),
  signedLength,
  signedHeaderData,
  archive
]);

const publicKey = crypto.createPublicKey({
  key: publicKeyDer,
  format: "der",
  type: "spki"
});

assert.ok(
  crypto.verify("sha256", signingInput, publicKey, signature),
  "CRX signature verification failed"
);

assert.equal(archive.subarray(0, 2).toString("binary"), "PK", "Embedded ZIP is invalid");

const tempZip = path.join(
  fs.mkdtempSync(path.join(os.tmpdir(), "clash-crx-verify-")),
  "extension.zip"
);
fs.writeFileSync(tempZip, archive);

try {
  execFileSync("unzip", ["-t", tempZip], { stdio: "pipe" });
} finally {
  fs.rmSync(path.dirname(tempZip), { recursive: true, force: true });
}

console.log(`CRX verified: ${path.basename(crxPath)}`);
console.log(`CRX ID: ${[...crxId].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`);
