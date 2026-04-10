const getDatesBetween = (startDate, endDate) => {
  const dates = [];

  let current = new Date(startDate);

  while (current < endDate) {
    const utcDate = new Date(
      Date.UTC(
        current.getUTCFullYear(),
        current.getUTCMonth(),
        current.getUTCDate()
      )
    );

    dates.push(utcDate);

    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
};

module.exports = { getDatesBetween };