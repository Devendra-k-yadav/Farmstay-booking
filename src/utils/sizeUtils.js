const sizeToBytes = (size, unit = "MB") => {
  const units = {
    B: 1,
    KB: 1024,
    MB: 1024 * 1024,
    GB: 1024 * 1024 * 1024,
  };

  return size * (units[unit.toUpperCase()] || units.MB);
};

module.exports = { sizeToBytes };
