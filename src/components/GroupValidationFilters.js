import React from 'react';
import { Grid } from '@material-ui/core';
import { SelectInput, PublishedComponent, formatMessage } from '@openimis/fe-core';
import {
  groupValidationStatusChange,
  groupValidationUploadDateChange,
} from '../util/group-validation-filters';

function GroupValidationFilters({
  intl, classes, filters, onChangeFilters, visibility,
}) {
  return (
    <>
      {visibility.status && (
        <Grid item xs={2} className={classes.item}>
          <SelectInput
            module="individual"
            label="group.validationStatus"
            value={filters?.validationStatus?.value ?? 'ALL'}
            options={[
              { value: 'ALL', label: formatMessage(intl, 'individual', 'group.validationStatus.all') },
              { value: 'VERIFIED', label: formatMessage(intl, 'individual', 'group.validationStatus.verified') },
              { value: 'NOT_VERIFIED', label: formatMessage(intl, 'individual', 'group.validationStatus.notVerified') },
            ]}
            onChange={(value) => onChangeFilters([groupValidationStatusChange(value === 'ALL' ? null : value)])}
          />
        </Grid>
      )}
      {visibility.uploadDate && (
        <Grid item xs={2} className={classes.item}>
          <PublishedComponent
            pubRef="core.DatePicker"
            module="individual"
            label="group.validationUploadDate"
            value={filters?.validationUploadDate?.value ?? null}
            onChange={(value) => {
              const change = groupValidationUploadDateChange(value);
              if (change) onChangeFilters([change]);
            }}
          />
        </Grid>
      )}
    </>
  );
}

export default GroupValidationFilters;
