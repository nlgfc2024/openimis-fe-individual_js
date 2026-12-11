import React, { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@material-ui/core';
import { injectIntl } from 'react-intl';
import { formatMessage } from '@openimis/fe-core';

const FIELD_LABEL_KEYS = {
  first_name: 'historyChanges.field.firstName',
  last_name: 'historyChanges.field.lastName',
  dob: 'historyChanges.field.dateOfBirth',
  location: 'historyChanges.field.location',
  'json_ext.account_name': 'historyChanges.field.accountName',
  'json_ext.account_number': 'historyChanges.field.accountNumber',
  'json_ext.bank': 'historyChanges.field.bank',
  'json_ext.national_id': 'historyChanges.field.nationalId',
  'json_ext.national_id_type': 'historyChanges.field.nationalIdType',
  'json_ext.payment_provider_code': 'historyChanges.field.paymentProviderCode',
};

const HIDDEN_FIELDS = new Set([
  'id',
  'is_deleted',
  'location',
  'replacement_uuid',
]);

function fieldLabel(intl, field) {
  if (FIELD_LABEL_KEYS[field]) {
    return formatMessage(intl, 'individual', FIELD_LABEL_KEYS[field]);
  }
  return field.replace(/^json_ext\./, '').replace(/[._]/g, ' ');
}

function HistoryChangesDialog({ intl, changes }) {
  const [isOpen, setIsOpen] = useState(false);
  const visibleChanges = Array.isArray(changes)
    ? changes.filter((change) => !HIDDEN_FIELDS.has(change.field))
    : [];

  if (visibleChanges.length === 0) return '-';

  return (
    <>
      <Button
        color="primary"
        size="small"
        onClick={(event) => {
          event.stopPropagation();
          setIsOpen(true);
        }}
      >
        {formatMessage(intl, 'individual', 'historyChanges.view')}
      </Button>
      <Dialog
        open={isOpen}
        onClose={() => setIsOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          {formatMessage(intl, 'individual', 'historyChanges.title')}
        </DialogTitle>
        <DialogContent>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{formatMessage(intl, 'individual', 'historyChanges.field')}</TableCell>
                <TableCell>{formatMessage(intl, 'individual', 'historyChanges.oldValue')}</TableCell>
                <TableCell>{formatMessage(intl, 'individual', 'historyChanges.newValue')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleChanges.map((change) => (
                <TableRow key={change.field}>
                  <TableCell>{fieldLabel(intl, change.field)}</TableCell>
                  <TableCell>{change.oldValue ?? '-'}</TableCell>
                  <TableCell>{change.newValue ?? '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsOpen(false)} color="primary">
            {formatMessage(intl, 'individual', 'historyChanges.close')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default injectIntl(HistoryChangesDialog);
