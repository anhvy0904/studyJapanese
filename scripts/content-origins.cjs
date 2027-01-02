// Node scripts only. Keep private build configuration out of the client bundle.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

function contentOrigin(env = process.env, file = join(__dirname, '..', '.jlpt-data', 'content-origin')) {
  const host = env.JLPT_CONTENT_HOST?.trim() || env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  let value = env.JLPT_CONTENT_ORIGIN?.trim() || (host && 'https://' + host);
  if (!value) {
    try {
      value = readFileSync(file, 'utf8').trim();
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  if (!value) throw Error('Set JLPT_CONTENT_ORIGIN for remote data. See docs/learning-content.md.');
  // Reject credentials, paths and query strings without printing the submitted URL.
  const invalid = () => Error('Expected an HTTPS origin or a local test server in JLPT_CONTENT_ORIGIN.');
  if (!/^https?:\/\/[^/?#@\\\s]+\/?$/i.test(value)) throw invalid();
  let url;
  try { url = new URL(value); } catch { throw invalid(); }
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    throw invalid();
  }
  return url.origin;
}

exports.contentOrigin = contentOrigin;
