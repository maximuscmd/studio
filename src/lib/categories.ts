
export const categories = [
  { id: 'cat-01', name: 'Transport' },
  { id: 'cat-02', name: 'Meal' },
  { id: 'cat-03', name: 'Accommodation' },
  { id: 'cat-04', name: 'Entertainment' },
  { id: 'cat-05', name: 'Raw Material' },
  { id: 'cat-06', name: 'Salary' },
  { id: 'cat-07', name: 'Operational' },
  { id: 'cat-08', name: 'Other' },
];

export const currencies = [
    { value: 'IDR', label: 'IDR - Rupiah' },
    { value: 'USD', label: 'USD - US Dollar' },
    { value: 'EUR', label: 'EUR - Euro' },
    { value: 'JPY', label: 'JPY - Japanese Yen' },
    { value: 'GBP', label: 'GBP - British Pound' },
];

export const getCategoryName = (id: string) => categories.find(c => c.id === id)?.name || 'N/A';
