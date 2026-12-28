export const rangeFor = (page, limit) => {
  const from = page * limit;
  return { from, to: from + limit - 1 };
};
