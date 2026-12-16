export type Customer = {
  firstName: string;
  lastName: string;
  postalCode: string;
};

export const customer: Customer = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  postalCode: '94105',
};

export const missingCheckoutFields: readonly {
  name: string;
  customer: Customer;
  error: string;
}[] = [
  {
    name: 'first name',
    customer: { firstName: '', lastName: 'Lovelace', postalCode: '94105' },
    error: 'First Name is required',
  },
  {
    name: 'last name',
    customer: { firstName: 'Ada', lastName: '', postalCode: '94105' },
    error: 'Last Name is required',
  },
  {
    name: 'postal code',
    customer: { firstName: 'Ada', lastName: 'Lovelace', postalCode: '' },
    error: 'Postal Code is required',
  },
];
