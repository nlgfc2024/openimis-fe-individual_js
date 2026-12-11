const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const loadEsModule = require('./load-es-module.cjs');

const {
  getGroupValidationFilterVisibility,
  groupValidationStatusChange,
  groupValidationUploadDateChange,
  mergeGroupCustomFilterParams,
} = loadEsModule(path.join(__dirname, '../src/util/group-validation-filters.js'));

const manager = (config) => ({ getConf: (module, key, fallback) => config[key] ?? fallback });
const dateChange = groupValidationUploadDateChange('2026-12-10');

test('deployments opt into either validation control independently', () => {
  assert.deepEqual(getGroupValidationFilterVisibility(manager({})), { status: false, uploadDate: false });
  assert.deepEqual(getGroupValidationFilterVisibility(manager({
    show_group_validation_status_filter: true,
  })), { status: true, uploadDate: false });
  assert.deepEqual(getGroupValidationFilterVisibility(manager({
    show_group_validation_status_filter: 'false',
    show_group_validation_upload_date_filter: true,
  })), { status: false, uploadDate: true });
});

test('programme visibility overrides defaults by actual code with partial inheritance', () => {
  const mm = manager({
    show_group_validation_status_filter: true,
    show_group_validation_upload_date_filter: true,
    group_search_validation_filters: {
      defaults: { status: false },
      programmes: { ' rMeP ': { status: true, uploadDate: false }, '202660956': { uploadDate: false } },
    },
  });
  assert.deepEqual(getGroupValidationFilterVisibility(mm), { status: false, uploadDate: true });
  assert.deepEqual(getGroupValidationFilterVisibility(mm, { code: 'RMEP' }), { status: true, uploadDate: false });
  assert.deepEqual(getGroupValidationFilterVisibility(mm, { code: '202660956' }), { status: false, uploadDate: false });
  assert.deepEqual(getGroupValidationFilterVisibility(mm, { code: 'other', name: 'RMEP' }), {
    status: false, uploadDate: true,
  });
  assert.deepEqual(getGroupValidationFilterVisibility(manager({ group_search_validation_filters: [] })), {
    status: false, uploadDate: false,
  });
});

test('upload date targets the upload timestamp and rejects invalid calendar dates', () => {
  assert.deepEqual(JSON.parse(dateChange.filter.slice('customFilters: '.length)), [
    'validation_uploaded_at__istartswith__string="2026-12-10"',
  ]);
  for (const value of ['2026-02-30', '2026-13-01', 'Invalid date', '2026-12-10T00:00:00Z']) {
    assert.equal(groupValidationUploadDateChange(value), null);
  }
  assert.ok(groupValidationUploadDateChange('2024-02-29'));
});

test('All and a cleared date delete Searcher entries instead of filtering for empty values', () => {
  assert.equal(groupValidationStatusChange('').value, null);
  assert.equal(groupValidationStatusChange('VERIFIED').filter, 'validationStatus: "VERIFIED"');
  assert.deepEqual(groupValidationUploadDateChange(null), {
    id: 'validationUploadDate', value: null, filter: null,
  });
});

test('search, pagination and export preserve Advanced Filters alongside upload date', () => {
  // Use JSON generation for the same escaping contract as AdvancedFiltersDialog.
  const advancedPredicates = [
    'validation_status__iexact__string="VERIFIED"',
    `validation_notes__icontains__string=${JSON.stringify('Officer "A"')}`,
  ];
  const advancedArgument = `customFilters: ${JSON.stringify(advancedPredicates)}`;
  for (const suffix of [[], ['first: 10', 'after: "cursor"'], ['fields: ["id","code"]', 'fileFormat: "csv"']]) {
    const params = ['isDeleted: false', advancedArgument, dateChange.filter, ...suffix];
    const result = mergeGroupCustomFilterParams(params);
    assert.deepEqual(result.slice(0, -1), ['isDeleted: false', ...suffix]);
    assert.deepEqual(JSON.parse(result.at(-1).slice('customFilters: '.length)), [
      ...advancedPredicates, 'validation_uploaded_at__istartswith__string="2026-12-10"',
    ]);
    assert.equal(result.filter((p) => p.startsWith('customFilters:')).length, 1);
    assert.deepEqual(params, ['isDeleted: false', advancedArgument, dateChange.filter, ...suffix]);
  }
  assert.deepEqual(mergeGroupCustomFilterParams([dateChange.filter]), [dateChange.filter]);
  assert.deepEqual(mergeGroupCustomFilterParams([advancedArgument]), [advancedArgument]);
  assert.deepEqual(mergeGroupCustomFilterParams([]), []);
});

test('merging does not silently drop malformed or duplicate advanced predicates', () => {
  assert.deepEqual(mergeGroupCustomFilterParams([dateChange.filter, dateChange.filter]), [dateChange.filter]);
  assert.throws(() => mergeGroupCustomFilterParams(['customFilters: broken']));
  assert.throws(() => mergeGroupCustomFilterParams(['customFilters: [1]']));
});
