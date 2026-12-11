const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const React = require('react');
const loadEsModule = require('./load-es-module.cjs');

const util = loadEsModule(path.join(__dirname, '../src/util/group-validation-filters.js'));
const identity = (component) => component;
let configuration = {};
const core = {
  SelectInput: 'select-control',
  PublishedComponent: 'published-control',
  TextInput: 'text-control',
  SearchFilterOptions: 'options-row',
  formatMessage: (_intl, _module, key) => key,
  useModulesManager: () => ({ getConf: (_module, key, fallback) => configuration[key] ?? fallback }),
  decodeId: (id) => `decoded-${id}`,
};
const mui = {
  Grid: 'grid', FormControlLabel: 'checkbox-label', Checkbox: 'checkbox',
  withStyles: () => identity, withTheme: identity,
};
const controls = loadEsModule(path.join(__dirname, '../src/components/GroupValidationFilters.js'), {
  '@openimis/fe-core': core,
  '@material-ui/core': mui,
  '../util/group-validation-filters': util,
}).default;
const filter = loadEsModule(path.join(__dirname, '../src/components/Filter.js'), {
  '@openimis/fe-core': core,
  '@material-ui/core': mui,
  'react-intl': { injectIntl: identity },
  'lodash/debounce': (callback) => callback,
  '../constants': { INDIVIDUAL_MODULE_NAME: 'individual' },
  '../util/styles': { defaultFilterStyles: {} },
}).default;
const GroupFilter = loadEsModule(path.join(__dirname, '../src/components/GroupFilter.js'), {
  '@openimis/fe-core': core,
  '@material-ui/core': mui,
  './Filter': { default: filter, __esModule: true },
  './GroupValidationFilters': { default: controls, __esModule: true },
  '../util/group-validation-filters': util,
  '../util/styles': { defaultFilterStyles: {} },
}).default;

const expand = (element) => {
  if (!element || typeof element !== 'object') return [];
  if (typeof element.type === 'function') return expand(element.type(element.props));
  return [element, ...React.Children.toArray(element.props.children).flatMap(expand)];
};
const render = (props = {}) => expand(React.createElement(GroupFilter, {
  intl: {}, classes: {}, filters: {}, onChangeFilters: () => {}, ...props,
}));

test('enabled controls follow Last Name and preserve the geographic and Missing Location rows', () => {
  configuration = { show_group_validation_status_filter: true, show_group_validation_upload_date_filter: true };
  const nodes = render();
  const inputs = nodes.filter((node) => ['text-control', 'select-control', 'published-control'].includes(node.type));
  assert.deepEqual(inputs.map((node) => node.props.label || node.props.pubRef), [
    'group.code', 'group.individual.firstName', 'group.individual.lastName',
    'group.validationStatus', 'group.validationUploadDate', 'location.DetailedLocationFilter',
  ]);
  assert.ok(nodes.findIndex((node) => node.type === 'options-row')
    > nodes.findIndex((node) => node.props.pubRef === 'location.DetailedLocationFilter'));
  assert.equal(nodes.find((node) => node.type === 'checkbox-label').props.label, 'hasNoLocation');
});

test('selecting and clearing the normal controls emits independent Searcher changes', () => {
  configuration = { show_group_validation_status_filter: true, show_group_validation_upload_date_filter: true };
  const changes = [];
  const nodes = render({ onChangeFilters: (entries) => changes.push(...entries) });
  const select = nodes.find((node) => node.type === 'select-control');
  const date = nodes.find((node) => node.props.pubRef === 'core.DatePicker');
  assert.equal(select.props.value, 'ALL');
  select.props.onChange('VERIFIED');
  date.props.onChange('2026-12-10');
  select.props.onChange('ALL');
  date.props.onChange(null);
  assert.deepEqual(changes.map(({ id, value }) => ({ id, value })), [
    { id: 'validationStatus', value: 'VERIFIED' },
    { id: 'validationUploadDate', value: '2026-12-10' },
    { id: 'validationStatus', value: null },
    { id: 'validationUploadDate', value: null },
  ]);
  date.props.onChange('Invalid date');
  assert.equal(changes.length, 4);
  const reset = render();
  assert.equal(reset.find((node) => node.type === 'select-control').props.value, 'ALL');
  assert.equal(reset.find((node) => node.props.pubRef === 'core.DatePicker').props.value, null);
});

test('default installations retain the existing controls without validation inputs', () => {
  configuration = {};
  assert.equal(render().some((node) => node.type === 'select-control' || node.props.pubRef === 'core.DatePicker'), false);
});

test('programme picker scopes membership and clears only validation controls becoming hidden', () => {
  configuration = {
    show_group_validation_status_filter: true,
    show_group_validation_upload_date_filter: true,
    group_search_validation_filters: {
      showProgramPicker: true,
      defaults: { status: false, uploadDate: false },
      programmes: {
        '202612202': { status: true, uploadDate: true },
        '202660956': { status: true, uploadDate: false },
      },
    },
  };
  const rmep = { id: 'rmep-global-id', code: '202612202', name: 'RMEP' };
  const upg = { id: 'upg-global-id', code: '202660956', name: 'UPG' };
  const filters = {
    benefitPlanId: { value: rmep, filter: 'benefitPlanId: "rmep-id"' },
    validationStatus: { value: 'VERIFIED', filter: 'validationStatus: "VERIFIED"' },
    validationUploadDate: util.groupValidationUploadDateChange('2026-12-10'),
    firstName: { value: 'Mary', filter: 'firstName: "Mary"' },
    customFilters: { value: ['form_number'], filter: 'customFilters: ["form_number__icontains__string=\\"123\\""]' },
  };
  const onChangeFilters = (changes) => changes.forEach(({ id, value, filter: query }) => {
    if (value === null) delete filters[id];
    else filters[id] = { value, filter: query };
  });
  let nodes = render({ filters, onChangeFilters });
  let picker = nodes.find((node) => node.props.pubRef === 'socialProtection.BenefitPlanPicker');
  assert.equal(picker.props.type, 'GROUP');
  assert.equal(picker.props.value, rmep);
  picker.props.onChange(upg);
  assert.equal(filters.benefitPlanId.filter, 'benefitPlanId: "decoded-upg-global-id"');
  assert.equal(filters.validationUploadDate, undefined);
  assert.equal(filters.validationStatus.value, 'VERIFIED');
  assert.equal(filters.firstName.value, 'Mary');
  assert.ok(filters.customFilters.filter.includes('form_number'));
  nodes = render({ filters, onChangeFilters });
  assert.equal(nodes.some((node) => node.props.pubRef === 'core.DatePicker'), false);
  picker = nodes.find((node) => node.props.pubRef === 'socialProtection.BenefitPlanPicker');
  picker.props.onChange(null);
  assert.equal(filters.benefitPlanId, undefined);
  assert.equal(filters.validationStatus, undefined);
  assert.equal(render({ filters, onChangeFilters }).some((node) => node.type === 'select-control'), false);
});

test('parent programme context takes precedence and omits the editable picker', () => {
  configuration = {
    group_search_validation_filters: {
      showProgramPicker: true,
      programmes: { RMEP: { status: true, uploadDate: false }, UPG: { status: false, uploadDate: true } },
    },
  };
  const nodes = render({
    programme: { id: 'rmep', code: 'RMEP' },
    filters: { benefitPlanId: { value: { id: 'upg', code: 'UPG' } } },
  });
  assert.ok(nodes.some((node) => node.type === 'select-control'));
  assert.equal(nodes.some((node) => node.props.pubRef === 'core.DatePicker'), false);
  assert.equal(nodes.some((node) => node.props.pubRef === 'socialProtection.BenefitPlanPicker'), false);
});
