const assert=require("node:assert/strict")
const chat=require("./whatsapp.cjs")
const data={today:"2026-12-30",members:[{id:1,name:"Test",terms:[{expiry:"2027-01-05",status:"Active"}]}],bills:[]}
assert.match(chat.reminders(data)[0].message,/2027-01-05/)
data.members[0].terms[0].expiry="2027-01-06"
assert.equal(chat.reminders(data).length,0)
data.bills=[{memberId:1,total:30000,receipts:[{amount:15000}]},{memberId:1,total:10000,receipts:[]}]
assert.match(chat.reminders(data)[0].message,/PKR 250 baqi/)
data.bills.forEach(b=>b.receipts=[{amount:b.total}])
assert.equal(chat.reminders(data).length,0)
assert.equal(chat("03001234567"),"https://wa.me/923001234567")
assert.throws(()=>chat("1234"))
console.log("PASS reminder dates, total balances, fully paid exclusion and number checks")
