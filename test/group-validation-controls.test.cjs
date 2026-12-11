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
