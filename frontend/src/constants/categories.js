export const AUCTION_CATEGORIES = [
  'Art',
  'Watches',
  'Jewelry',
  'Antiques',
  'Collectibles',
  'Electronics',
  'Fashion',
  'Vehicles',
  'Other',
];

export const formatCurrency = (value) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
};

export const formatDateTimeIN = (value) => {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};
