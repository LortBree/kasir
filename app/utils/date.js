function formatDatetime(date = new Date()) {
  const d  = date;

  const DD = String(d.getDate()).padStart(2, '0');
  const MM = String(d.getMonth() + 1).padStart(2, '0');
  const YY = d.getFullYear();

  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');

  return `${DD}/${MM}/${YY} ${hh}:${mm}`;
}

module.exports = { formatDatetime };