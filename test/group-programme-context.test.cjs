const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const loadEsModule = require('./load-es-module.cjs');

const identity = (component) => component;
let searcherProps;
const GroupSearcher = loadEsModule(path.join(__dirname, '../src/components/GroupSearcher.js'), {
  '@openimis/fe-core': {
    withHistory: identity,
    withModulesManager: identity,
    formatMessage: (_intl, _module, key) => key,
    formatMessageWithValues: (_intl, _module, key) => key,
    decodeId: (id) => `decoded-${id}`,
    Searcher: (props) => { searcherProps = props; return null; },
  },
  'react-intl': { injectIntl: identity },
  'react-redux': { connect: () => identity },
  redux: {},
  '@material-ui/core': {},
  '@material-ui/icons/Edit': { default: 'edit-icon', __esModule: true },
  '@material-ui/icons/Delete': { default: 'delete-icon', __esModule: true },
  '../actions': {},
  '../constants': { ROWS_PER_PAGE_OPTIONS: [10], DEFAULT_PAGE_SIZE: 10 },
  './GroupFilter': { default: 'group-filter', __esModule: true },
  '../util/searcher-utils': { LOC_LEVELS: 4 },
  '../util/searcher-mode': loadEsModule(path.join(__dirname, '../src/util/searcher-mode.js')),
  '../util/group-export-config': loadEsModule(path.join(__dirname, '../src/util/group-export-config.js')),
}).default;

const render = (props = {}) => {
  renderToStaticMarkup(React.createElement(GroupSearcher, {
    modulesManager: { getConf: (_module, _key, fallback) => fallback },
    rights: [],
    ...props,
  }));
  return searcherProps;
};

test('fixed parent contexts scope default search and Clear Filters without sharing cached filters', () => {
  const rmep = { id: 'rmep-id', code: '202612202' };
  const props = render({
    programme: rmep,
    additionalQueryFilters: {
      benefitPlanId: { value: 'another-id', filter: 'benefitPlanId: "another-id"' },
      parentLocation: { value: 'district-id', filter: 'parentLocation: "district-id"' },
    },
  });
  assert.equal(props.defaultFilters.benefitPlanId.value, rmep);
  assert.equal(props.defaultFilters.benefitPlanId.filter, 'benefitPlanId: "decoded-rmep-id"');
  assert.equal(props.defaultFilters.parentLocation.value, 'district-id');
  assert.equal(props.cacheFiltersKey, 'groupsFilterCache-rmep-id');
  assert.equal(props.resetFiltersOnUnmount, true);
  const pane = props.FilterPane({ classes: {}, filters: {}, onChangeFilters: () => {} });
  assert.equal(pane.props.programme, rmep);
  assert.equal(render({ programme: { id: 'upg-id', code: '202660956' } }).cacheFiltersKey, 'groupsFilterCache-upg-id');
  assert.equal(render().cacheFiltersKey, 'groupsFilterCache');
});

test('read-only candidate previews retain their hidden-filter and no-export behaviour', () => {
  const props = render({ readOnly: true });
  assert.equal(props.FilterPane, undefined);
  assert.equal(props.exportable, false);
  assert.deepEqual(props.defaultFilters, {});
});
