import React from 'react';
import {
  withStyles,
  withTheme,
} from '@material-ui/core';
import { useModulesManager } from '@openimis/fe-core';
import Filter from './Filter';
import GroupValidationFilters from './GroupValidationFilters';
import { getGroupValidationFilterVisibility } from '../util/group-validation-filters';
import { defaultFilterStyles } from '../util/styles';

function GroupFilter({
  intl, classes, filters, onChangeFilters,
}) {
  const modulesManager = useModulesManager();
  const filterFields = [
    { name: 'code_Icontains', label: 'group.code' },
    { name: 'firstName', label: 'group.individual.firstName' },
    { name: 'lastName', label: 'group.individual.lastName' },
  ];

  const optionFields = modulesManager.getConf('fe-individual', 'show_missing_location_filter', true)
    ? [{ name: 'location_Isnull', label: 'hasNoLocation' }]
    : [];

  return (
    <Filter
      intl={intl}
      classes={classes}
      filters={filters}
      onChangeFilters={onChangeFilters}
      filterFields={filterFields}
      optionFields={optionFields}
      additionalFields={(
        <GroupValidationFilters
          intl={intl}
          classes={classes}
          filters={filters}
          onChangeFilters={onChangeFilters}
          visibility={getGroupValidationFilterVisibility(modulesManager)}
        />
      )}
    />
  );
}

export default withTheme(withStyles(defaultFilterStyles)(GroupFilter));
