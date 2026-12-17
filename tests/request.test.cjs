const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {requestFor, samples, share, inspect} = require('../request.js');
const schema = require('../schema/row.json');
const rows = require('../examples/rails.json');
const request = body => requestFor(body,require('../schema/input.json'),require('../schema/snapshot.json'));

test('defaults and exact Free tier cap at both bounds', () => {
  assert.deepEqual(request({}).body, {query:'rails',maxResults:50});
  assert.equal(request({maxResults:1}).cap,'0.00205');
  assert.equal(request({maxResults:200}).cap,'0.40005');
  for (const n of [-1,0,1.1,201,'3',null,Infinity])
    assert.throws(() => request({maxResults:n}));
  for (const body of [null, [], {typo:1}, {query:null}, {query:' '}, {query:'x\ny'}])
    assert.throws(() => request(body));
});

test('both generated programs preserve literal user data', () => {
  const req = request({query:"ruby ' \" \\ $& $(echo nope) `echo fail` café"});
  const code = samples(req,fs.readFileSync('sample.py.in','utf8'));
  const py = execFileSync('python3',['-','--dry-run'],{input:code['gems.py']});
  assert.deepEqual(JSON.parse(py).input,req.body);
  const sh = execFileSync('bash',[],{input:'function curl() { cat; }\n'+code['gems.sh'],env:{APIFY_TOKEN:'mock'}});
  assert.deepEqual(JSON.parse(sh),req.body);
});

test('row keys, type checks, missing values and share denominator', () => {
  assert.equal(inspect(rows,schema).length,3);
  assert.deepEqual(Object.keys(rows[0]).sort(), Object.keys(schema.properties).sort());
  assert.equal(share(rows[0]),rows[0].version_downloads / rows[0].downloads);
  for (const r of [{downloads:0},{downloads:4,version_downloads:5},{downloads:8,version_downloads:null}])
    assert.equal(share(r),null);
  for (const change of [{name:''},{source:'other'},{downloads:-1},{licenses:[4]},{version:42}])
    assert.throws(()=>inspect([{...rows[0],...change}],schema));
  assert.throws(()=>inspect([],schema));
});
