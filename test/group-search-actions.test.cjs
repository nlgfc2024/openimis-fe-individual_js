const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const loadEsModule = require('./load-es-module.cjs');

const util = loadEsModule(path.join(__dirname, '../src/util/group-validation-filters.js'));
const { fetchGroups, downloadGroups } = loadEsModule(path.join(__dirname, '../src/actions.js'), {
  '@openimis/fe-core': {
    graphql: (payload) => payload,
    formatPageQueryWithCount: (name, parameters) => `${name}(${parameters.join(',')})`,
  },
  './reducer': { ACTION_TYPE: {} },
  './constants': {},
  './util/action-type': {},
  './util/group-validation-filters': util,
});

test('actual group search and export actions emit one combined customFilters argument', () => {
  const parameters = [
    'validationStatus: "VERIFIED"',
    'customFilters: ["form_number__icontains__string=\\"123\\""]',
    util.groupValidationUploadDateChange('2026-12-10').filter,
  ];
  const search = fetchGroups({ getProjection: () => '{id}' }, parameters);
  const exported = downloadGroups([...parameters, 'fields: ["id","code"]']);
  for (const query of [search, exported]) {
    assert.equal((query.match(/customFilters:/g) || []).length, 1);
    assert.ok(query.includes('validationStatus: "VERIFIED"'));
    assert.ok(query.includes('form_number__icontains__string'));
    assert.ok(query.includes('validation_uploaded_at__istartswith__string'));
  }
  assert.ok(!downloadGroups(null).includes('customFilters'));
});
