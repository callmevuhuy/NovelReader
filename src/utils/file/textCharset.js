function getTextCharset(buffer, fallback) {
  try {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const chunkSize = 64 * 1024;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      const end = Math.min(offset + chunkSize, bytes.length);
      decoder.decode(bytes.subarray(offset, end), { stream: end < bytes.length });
    }
    decoder.decode();
    return 'utf-8';
  } catch {
    return fallback || 'utf-8';
  }
}

module.exports = getTextCharset;
