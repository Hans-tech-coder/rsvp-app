// The contact details shown beside the inquiry form. Public: never an address,
// number or page that names a real couple. An empty one is not shown.

export const CONTACT = {
  email: '',
  phone: '',
  /** Facebook page or Messenger link, e.g. https://m.me/your-page */
  messenger: '',
};

/** Fills the list on the dev server only, until a real detail is entered above. */
export const SAMPLE_CONTACT: typeof CONTACT = {
  email: 'hello@example.com',
  phone: '0900 000 0000',
  messenger: 'https://example.com',
};
