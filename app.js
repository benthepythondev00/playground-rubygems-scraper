'use strict';

const el = id => document.getElementById(id);
const tabs = document.querySelectorAll('[data-file]');
let selected = 'input.json';
let rows;
const hints = {
  'input.json':'Paste into the Actor’s JSON input in Apify Console. Starting a run incurs charges.',
  'gems.py':'Python 3 previews the request by default. Set APIFY_TOKEN locally and use python3 gems.py --run for one billable run.',
  'gems.sh':'Set APIFY_TOKEN locally. Running bash gems.sh starts one billable request using cURL 7.76 or newer.'
};

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderRequest() {
  el('notice').textContent = '';
  el('save').textContent = 'Save ' + selected;
  el('help').textContent = hints[selected];
  for (const tab of tabs) tab.setAttribute('aria-pressed', tab.dataset.file === selected);
  try {
    const req = requestFor({query:el('query').value,maxResults:el('max').valueAsNumber}, data.input, data.snapshot);
    el('error').textContent = '';
    el('cost').textContent = '$' + req.cap;
    el('code').textContent = samples(req, data.template)[selected];
    el('code').scrollTop = 0;
  } catch (error) {
    el('cost').textContent = '';
    el('code').textContent = '';
    el('error').textContent = error.message;
  }
  el('save').disabled = el('copy').disabled = !el('code').textContent;
}

function renderGem() {
  const row = rows[el('gem').selectedIndex];
  const ratio = share(row);
  const number = n => n == null ? 'Unknown' : n.toLocaleString('en-US');
  el('version').textContent = 'Version ' + row.version;
  el('percent').textContent = ratio == null ? 'Share unavailable' :
    ratio.toLocaleString('en-US',{style:'percent',maximumFractionDigits:2});
  el('fill').style.width = (ratio || 0) * 100 + '%';
  el('part').textContent = number(row.version_downloads) + ' for this version';
  el('total').textContent = number(row.downloads) + ' total downloads';
  const filter = el('filter').value.toLowerCase().trim();
  const fields = el('fields');
  fields.replaceChildren();
  for (const [key,def] of Object.entries(data.row.properties)) {
    if (!key.includes(filter) && !def.description.toLowerCase().includes(filter)) continue;
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    const name = document.createElement('code');
    const sample = document.createElement('span');
    const description = document.createElement('p');
    name.textContent = key;
    sample.textContent = JSON.stringify(row[key]) ?? 'Missing';
    summary.append(name,sample);
    description.textContent = [def.type].flat().join(' or ') + '. ' + def.description + ' ' + sample.textContent;
    details.append(summary, description);
    fields.append(details);
  }
  if (!fields.childElementCount) fields.textContent = 'No fields match. Clear the filter to see all fields.';
  el('count').textContent = 'Row fields (' + fields.childElementCount + ')';
}

function showRows(items, sample) {
  rows = inspect(items, data.row);
  el('source').textContent = sample ? 'Three saved matches for “rails”.' :
    rows.length + ' rows from your file. Select a gem to inspect it.';
  el('reset').hidden = sample;
  el('gem').replaceChildren();
  for (const [i,row] of rows.entries()) el('gem').add(new Option(row.name + '  /  ' + row.version, i));
  el('filter').value = el('fileError').textContent = '';
  renderGem();
}

el('load').onclick = () => el('file').click();
el('file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    if (file.size > 5 * 1024 * 1024) throw Error('Choose a JSON file smaller than 5 MB.');
    showRows(JSON.parse(await file.text()), false);
  } catch (error) {
    el('fileError').textContent = error instanceof SyntaxError ? 'Choose a valid JSON array of gem rows.' : error.message;
  }
};
el('reset').onclick = () => showRows(data.sample, true);
el('filter').oninput = el('gem').onchange = renderGem;
el('query').oninput = el('max').oninput = renderRequest;
for (const tab of tabs) tab.onclick = () => { selected = tab.dataset.file; renderRequest(); };
el('save').onclick = () => download(selected, el('code').textContent);
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(el('code').textContent);
    el('notice').textContent = 'Copied';
  } catch {
    window.getSelection().selectAllChildren(el('code'));
    el('notice').textContent = 'Code selected. Use your copy shortcut.';
  }
};
el('schema').onchange = () => { el('raw').textContent = JSON.stringify(data[el('schema').value],null,2); };
el('export').onclick = () => download(el('schema').value + '.schema.json', el('raw').textContent);
el('schema').onchange();
showRows(data.sample,true);
renderRequest();
