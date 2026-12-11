import React from 'react';
import {
  withStyles,
  withTheme,
  Grid,
} from '@material-ui/core';
import {
  useModulesManager, PublishedComponent, formatMessage, decodeId,
} from '@openimis/fe-core';
import Filter from './Filter';
import GroupValidationFilters from './GroupValidationFilters';
import {
  getGroupValidationFilterVisibility,
  getGroupSearchProgrammeConfig,
  groupProgrammeFilterChanges,
} from '../util/group-validation-filters';
import { defaultFilterStyles } from '../util/styles';

function GroupFilter({
  intl, classes, filters, onChangeFilters, programme = null,
}) {
  const modulesManager = useModulesManager();
  const activeProgramme = programme || filters?.benefitPlanId?.value;
  const visibility = getGroupValidationFilterVisibility(modulesManager, activeProgramme);
  const programmeConfig = getGroupSearchProgrammeConfig(modulesManager);
  const onProgrammeChange = (selected) => onChangeFilters(groupProgrammeFilterChanges(
    selected,
    getGroupValidationFilterVisibility(modulesManager, selected),
    selected?.id ? decodeId(selected.id) : null,
  ));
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
      leadingFields={programmeConfig.showProgramPicker === true && !programme ? (
        <Grid item xs={2} className={classes.item}>
          <PublishedComponent
            pubRef="socialProtection.BenefitPlanPicker"
            type="GROUP"
            withLabel
            label={formatMessage(intl, 'individual', 'group.searchProgramme')}
            value={activeProgramme?.id ? activeProgramme : null}
            onChange={onProgrammeChange}
          />
        </Grid>
      ) : null}
      additionalFields={(
        <GroupValidationFilters
          intl={intl}
          classes={classes}
          filters={filters}
          onChangeFilters={onChangeFilters}
          visibility={visibility}
        />
      )}
    />
  );
}

export default withTheme(withStyles(defaultFilterStyles)(GroupFilter));
