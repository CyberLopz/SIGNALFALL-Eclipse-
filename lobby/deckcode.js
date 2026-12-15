/* SIGNALFALL deck sharing codes.
   A code is the deck's card-number list, bit-packed and checksummed:
     SF2 (current): version(8) + count(8) + card ids(7 bits each, 0-127;
       0 = the Secret Seraph print) + CRC-16/CCITT(16) over the payload.
       A single substituted character corrupts at most 5 consecutive bits,
       and CRC-16 detects every burst error up to 16 bits — so a one-letter
       typo can NEVER silently become a different deck.
     SF1 (legacy, decode-only): same packing with a weak 5-bit sum checksum.
       Codes shared before v73 still import, but the decoder now enforces
       the exact encoded length for both versions (trailing characters used
       to be silently ignored).
   Codes tolerate case, spaces and missing dashes from real-world pasting;
   anything else fails with a player-readable reason. */
(function (root) {
  "use strict";
  const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32
  const VALUE = {}; ALPHABET.split("").forEach((c, i) => (VALUE[c] = i));

  function payloadBits(version, cards) {
    const bits = [];
    const push = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
    push(version, 8); push(cards.length, 8);
    for (const id of cards) push(id, 7);
    return bits;
  }
  function crc16(bits) {
    // CRC-16/CCITT-FALSE over the payload bits, zero-padded to a byte edge.
    let crc = 0xffff;
    const total = Math.ceil(bits.length / 8) * 8;
    for (let i = 0; i < total; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | (i + j < bits.length ? bits[i + j] : 0);
      crc ^= b << 8;
      for (let k = 0; k < 8; k++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return crc;
  }
  function render(bits) {
    let out = "";
    for (let i = 0; i < bits.length; i += 5) {
      let v = 0;
      for (let j = 0; j < 5; j++) v = (v << 1) | (i + j < bits.length ? bits[i + j] : 0);
      out += ALPHABET[v];
    }
    return out.replace(/(.{5})(?=.)/g, "$1-");
  }

  function encode(cards) {
    if (!Array.isArray(cards) || cards.length > 20) throw new Error("A deck code holds at most 20 cards.");
    for (const id of cards) if (!Number.isInteger(id) || id < 0 || id > 127) throw new Error("Card number out of range in this deck.");
    const bits = payloadBits(2, cards);
    const crc = crc16(bits);
    for (let i = 15; i >= 0; i--) bits.push((crc >> i) & 1);
    return "SF2-" + render(bits);
  }

  function decode(code) {
    const clean = String(code || "").toUpperCase().replace(/[\s-]+/g, "");
    const version = clean.startsWith("SF2") ? 2 : clean.startsWith("SF1") ? 1 : 0;
    if (!version) throw new Error("That doesn't look like a SIGNALFALL deck code — it should start with SF2-.");
    const body = clean.slice(3);
    if (!body) throw new Error("That code is empty — paste the whole thing.");
    const bits = [];
    for (const ch of body) {
      const v = VALUE[ch];
      if (v === undefined) throw new Error("The code contains a character that isn't part of deck codes (" + ch + "). Check for a copy error.");
      for (let i = 4; i >= 0; i--) bits.push((v >> i) & 1);
    }
    let pos = 0;
    const read = (n) => { let v = 0; for (let i = 0; i < n; i++) v = (v << 1) | (bits[pos++] || 0); return v; };
    const v = read(8), count = read(8);
    if (count > 20) throw new Error("That code claims " + count + " cards — decks hold at most 20, so the code is corrupted.");
    const cards = [];
    for (let i = 0; i < count; i++) cards.push(read(7));
    const expected = 16 + 7 * count + (version === 2 ? 16 : 5);
    // Strict shape: the pasted length must match the declared card count
    // exactly, and the encoder's zero padding must still be zero.
    if (bits.length < expected)
      throw new Error("That code looks cut short — paste the whole thing.");
    if (bits.length - expected >= 5)
      throw new Error("That code has extra characters on the end — paste exactly the code, nothing more.");
    for (let i = expected; i < bits.length; i++)
      if (bits[i]) throw new Error("The code's checksum doesn't match — there's a typo in it. Check it and try again.");
    if (version === 2) {
      if (read(16) !== crc16(payloadBits(2, cards)))
        throw new Error("The code's checksum doesn't match — there's a typo in it. Check it and try again.");
    } else {
      const sum = (1 + count + cards.reduce((a, b) => a + b, 0)) % 32;
      if (read(5) !== sum)
        throw new Error("The code's checksum doesn't match — there's a typo in it. Check it and try again.");
    }
    if (v !== version) throw new Error("That code is from a different version of the game — both players should reload, then share a fresh code.");
    return cards;
  }

  root.SFDeckCode = { encode, decode };
  if (typeof module !== "undefined") module.exports = root.SFDeckCode;
})(globalThis);
