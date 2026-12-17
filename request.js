'use strict';

function requestFor(input, schema, snapshot) {
  const fields = schema.properties;
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(k => !Object.hasOwn(fields, k)))
    throw Error('Use a JSON object with query and maxResults.');
  const pick = k => Object.hasOwn(input, k) ? input[k] : fields[k].default;
  const query = pick('query');
  if (typeof query !== 'string' || !query.trim() || /[\u0000-\u001f]/.test(query))
    throw Error('Enter a search term on one line.');
  const n = pick('maxResults');
  if (!Number.isInteger(n) || n < fields.maxResults.minimum || n > fields.maxResults.maximum)
    throw Error('Use a whole number from 1 to 200.');
  const price = key => Math.round(snapshot.pricing[key].FREE * 1e5);
  const cap = ((price('apify-actor-start') * Math.ceil(snapshot.memory/1024)
    + n * price('apify-default-dataset-item')) / 1e5).toFixed(5);
  const url = 'https://api.apify.com/v2/acts/' + snapshot.actor.replace('/', '~')
    + '/run-sync-get-dataset-items?memory=' + snapshot.memory + '&maxTotalChargeUsd=' + cap;
  return {body:{query:query.trim(), maxResults:n}, url, cap};
}

function samples(req, template) {
  const body = JSON.stringify(req.body, null, 2);
  return {
    'input.json': body + '\n',
    'gems.py': template.replace('__URL__', req.url).replace('__BODY__', () => body),
    'gems.sh': [
      '#!/usr/bin/env bash', 'set -eu', ': "${APIFY_TOKEN:?Set APIFY_TOKEN first}"',
      "curl --fail-with-body --silent --show-error --max-time 320 \\",
      "  '" + req.url + "' \\",
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\',
      "  -H 'Content-Type: application/json' \\",
      "  --data-binary @- <<'JSON'", body, 'JSON', ''
    ].join('\n')
  };
}

function inspect(rows, schema) {
  if (!Array.isArray(rows) || !rows.length)
    throw Error('Choose a nonempty JSON array of RubyGems rows.');
  rows.forEach((row,i) => {
    const fail = field => { throw Error('Check row ' + (i + 1) + ', field ' + field + '.'); };
    for (const k of schema.required)
      if (typeof row?.[k] !== 'string' || !row[k].trim()) fail(k);
    if (row.source !== schema.properties.source.const) fail('source');
    for (const [k,rule] of Object.entries(schema.properties)) {
      const v = row[k];
      if (v == null) continue;
      const t = Array.isArray(rule.type) ? rule.type[0] : rule.type;
      if (t === 'integer' ? !Number.isSafeInteger(v) || v < 0 :
          t === 'array' ? !Array.isArray(v) || v.some(s => typeof s !== 'string') :
          typeof v !== 'string') fail(k);
    }
  });
  return rows;
}

function share(row) {
  return row.downloads > 0 && row.version_downloads != null && row.version_downloads <= row.downloads
    ? row.version_downloads / row.downloads : null;
}

if (typeof module !== 'undefined') module.exports = {requestFor, samples, inspect, share};
