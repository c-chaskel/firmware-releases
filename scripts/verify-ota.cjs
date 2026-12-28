const assert = require("node:assert/strict");
const { createHash, verify } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const publicKey = [
  "-----BEGIN PUBLIC KEY-----",
  "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEw/wPzrqYXYhR20yeGC96Cs5h0Yw1",
  "IKIsLFE411HEOOuOWZnJv2eRsfUGAtO+xy1+0RNjjRFIgxpUYJVk74m3RQ==",
  "-----END PUBLIC KEY-----",
  "",
].join("\n");

const root = join(__dirname, "..");
const manifest = JSON.parse(readFileSync(join(root, "version.json"), "utf8"));
const releaseBase = "https://raw.githubusercontent.com/c-chaskel/firmware-releases/main/";

for (const product of ["divesoftadapter", "trimix-xiao", "nitroxanalyser"]) {
  const release = manifest[product];
  assert(release?.version && release.signature, `Missing ${product} release metadata`);
  assert.equal(release.url, `${releaseBase}${product}.bin`);

  const image = readFileSync(join(root, `${product}.bin`));
  assert(image.length > 24 && image[0] === 0xe9 && image.readUInt16LE(12) === 9,
    `${product} is not an ESP32-S3 application image`);
  assert.equal(createHash("sha256").update(image).digest("hex"), release.sha256,
    `${product} SHA-256 differs from its manifest`);
  const signedFields = Buffer.from([product, release.version, release.url, release.sha256].join("\n"));
  assert(verify("sha256", signedFields, publicKey, Buffer.from(release.signature, "base64url")),
    `${product} manifest signature is invalid`);
  console.log(`Verified ${product} ${release.version} (${release.sha256})`);
}
