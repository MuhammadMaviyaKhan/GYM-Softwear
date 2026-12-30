module.exports = function chatUrl(phone) {
  let n = phone.replace(/[ ()-]/g, "");
  if (/^03\d{9}$/.test(n)) n = "92" + n.slice(1);
  else if (/^3\d{9}$/.test(n)) n = "92" + n;
  else if (/^(\+|00)/.test(n)) n = n.replace(/^(\+|00)/, "");
  else if (!n.startsWith("92"))
    throw Error("Enter a mobile number with country code");
  if (
    !/^[1-9]\d{7,14}$/.test(n) ||
    (n.startsWith("92") && !/^923\d{9}$/.test(n))
  )
    throw Error("Check the member mobile number");
  return "https://wa.me/" + n;
};

module.exports.reminders = function ({ members, bills, today }) {
  const totals = new Map();
  for (const b of bills) {
    const due = b.total - b.receipts.reduce((n, r) => n + r.amount, 0);
    if (due > 0) totals.set(b.memberId, (totals.get(b.memberId) || 0) + due);
  }
  return members.flatMap((m) => {
    const amount = totals.get(m.id) || 0,
      term = m.terms[0];
    const days = (Date.parse(term.expiry) - Date.parse(today)) / 86400000;
    const renewal = days >= 0 && days < 7 && term.status === "Active";
    if (!amount && !renewal) return [];
    const price =
      "PKR " +
      (amount / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
    const message =
      "Assalam-o-Alaikum " +
      m.name +
      "! " +
      (amount
        ? "Aap ki gym fees mein se " +
          price +
          " baqi hain. Kindly apni fees pay kar dein."
        : "Aap ki gym membership " +
          (days === 0 ? "aaj" : term.expiry + " ko") +
          " expire ho rahi hai. Kindly renewal ki fees waqt par pay kar dein.") +
      " Shukriya!";
    return [
      {
        memberId: m.id,
        reason: amount ? price + " due" : "Renew by " + term.expiry,
        message,
      },
    ];
  });
};
