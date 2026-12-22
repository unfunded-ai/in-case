// A made-up household (the Morgans) that fills In Case, for screenshots and the unfunded.ai demo.
// Usage: node test/demo-household.mjs <base-url>   -> prints the six words
import { createVault, newId } from '../src/lock.js';

const E = (section, type, fields) => ({ id: newId(), section, type, fields, unsure: [], photos: [], created: '2026-12-01T10:00:00Z' });

export const DEMO = {
  created: '2026-12-01T10:00:00Z',
  note: 'The papers are in the grey fire box in the office closet. Call Maria Lopez first, she has a copy of the trust. The dog eats at 7 and 5.',
  entries: [
    E('money', 'bank', { bank: 'Chase', kind: 'Checking', last4: '000123456789', routing: '322271627', login: 'alexmorgan / Blue-Harbor-71', phone: '(800) 935-9935', where: 'Statements in the office, top drawer', notes: 'Bills are paid from this one.' }),
    E('money', 'bank', { bank: 'Ally Bank', kind: 'Savings', last4: '9988776655', phone: '(877) 247-2559', notes: 'The emergency money. About six months of bills.' }),
    E('money', 'invest', { company: 'Fidelity', kind: '401(k)', number: 'Z12-345678', beneficiary: 'Sam Morgan', phone: '(800) 343-3548' }),
    E('money', 'invest', { company: 'Vanguard', kind: 'Brokerage', number: '8812-4471', beneficiary: 'Sam Morgan, then the kids equally', phone: '(877) 662-7447' }),
    E('money', 'debt', { lender: 'American Express', kind: 'Credit card', number: '3782 822463 10005', autopay: 'Checking at Chase', phone: '(800) 528-4800' }),
    E('money', 'box', { bank: 'Chase, Oak Lane branch', number: '412', key: 'Little brass key on the hook inside the pantry', inside: 'Grandma’s rings, the car titles, passports' }),
    E('insurance', 'policy', { company: 'State Farm', kind: 'Home', number: '92-BX-4471-3', phone: '(800) 732-5246', agent: 'Dana Reyes', renews: 'March 14', covered: 'The house on Oak Lane', paid: 'Checking at Chase', where: 'Fire box, blue folder' }),
    E('insurance', 'policy', { company: 'State Farm', kind: 'Car', number: '128 4471-C08-55', phone: '(800) 732-5246', agent: 'Dana Reyes', renews: 'August 2', covered: 'Both cars' }),
    E('insurance', 'policy', { company: 'Northwestern Mutual', kind: 'Life', number: 'NM-20419887', phone: '(866) 950-4644', agent: 'Paul Chen', covered: 'Alex. Pays $750,000 to Sam.', where: 'Fire box, blue folder' }),
    E('insurance', 'policy', { company: 'Blue Shield of California', kind: 'Health', number: 'XEB 448 210 07', phone: '(888) 256-3650', covered: 'All four of us' }),
    E('home', 'property', { address: '12 Oak Lane, Sample City', deed: 'Fire box, with the trust', mortgage: 'Wells Fargo', number: '0441-778812', phone: '(800) 869-3557', tax: 'Twice a year, from checking' }),
    E('home', 'house', { kind: 'Alarm', code: '4471, then press Off', who: 'ADT', phone: '(800) 238-2727', notes: 'Password if they call: Biscuit' }),
    E('home', 'house', { kind: 'Water shut-off', place: 'Front yard by the street, under the round metal lid. Turn it clockwise.' }),
    E('home', 'house', { kind: 'Electric panel', place: 'Garage, left wall behind the bikes' }),
    E('home', 'house', { kind: 'Spare keys', place: 'Neighbor Ruth at number 14 has one. Another in the lockbox by the side gate.', code: '2580' }),
    E('home', 'house', { kind: 'Wi-Fi', place: 'Name: Morgan Home', code: 'oaklane-2580' }),
    E('home', 'fixer', { name: 'Rafael Plumbing', trade: 'Plumber', phone: '(805) 555-0131', notes: 'Fixed the water heater in 2024. Good and fair.' }),
    E('home', 'fixer', { name: 'Green Valley Gardens', trade: 'Gardener', phone: '(805) 555-0188', notes: 'Comes Thursdays. $160 a month.' }),
    E('cars', 'car', { car: '2021 Toyota RAV4', plate: '8XYZ123', vin: '2T3P1RFV5MC123456', title: 'Safe deposit box', reg: 'Every May', loan: 'Paid off', keys: 'Kitchen drawer left of the stove' }),
    E('cars', 'car', { car: '2017 Honda Civic', plate: '7ABC890', title: 'Safe deposit box', loan: 'Paid off', keys: 'Same drawer' }),
    E('bills', 'bill', { kind: 'Electricity', company: 'Southern California Edison', amount: 'About $180', often: 'Every month', paid: 'Checking at Chase, automatic', phone: '(800) 655-4555' }),
    E('bills', 'bill', { kind: 'Water', company: 'City Water', amount: 'About $90', often: 'Every month', paid: 'Checking at Chase' }),
    E('bills', 'bill', { kind: 'Phone', company: 'Verizon', amount: '$140', often: 'Every month', paid: 'Amex card' }),
    E('bills', 'bill', { kind: 'Internet', company: 'Spectrum', amount: '$70', often: 'Every month', paid: 'Amex card' }),
    E('bills', 'bill', { kind: 'Property tax', company: 'Sample County', amount: 'About $4,800', often: 'Other', paid: 'Checking, in December and April' }),
    E('bills', 'bill', { kind: 'Gardener or cleaner', company: 'Green Valley Gardens', amount: '$160', often: 'Every month', paid: 'Check' }),
    E('people', 'person', { name: 'Maria Lopez', role: 'Attorney', why: 'Has a copy of the trust and the will', phone: '(805) 555-0142', email: 'maria@lopezlaw.example' }),
    E('people', 'person', { name: 'Tom Becker', role: 'Accountant', why: 'Does our taxes every year', phone: '(805) 555-0170' }),
    E('people', 'person', { name: 'Sam Morgan', role: 'Family', why: 'My wife', phone: '(805) 555-0101' }),
    E('people', 'person', { name: 'Jordan Morgan', role: 'Family', why: 'Our son, lives in Denver', phone: '(720) 555-0123' }),
    E('people', 'person', { name: 'Dana Reyes', role: 'Insurance agent', why: 'Home and car insurance', phone: '(805) 555-0155' }),
    E('people', 'person', { name: 'Ruth Adler', role: 'Neighbor', why: 'Number 14. Has a key and knows the dog.', phone: '(805) 555-0190' }),
    E('digital', 'device', { device: 'Alex’s iPhone', kind: 'Phone', code: '471225' }),
    E('digital', 'device', { device: 'The office computer', kind: 'Computer', code: 'Harbor-Light-9' }),
    E('digital', 'login', { service: 'Gmail', kind: 'Email', user: 'alex.morgan@gmail.example', password: 'Quiet-Oak-Lane-44', twostep: 'Text to my iPhone', wish: 'Keep it' }),
    E('digital', 'login', { service: 'Apple ID', kind: 'Apple or Google account', user: 'alex.morgan@gmail.example', password: 'River-Stone-2580', twostep: 'My iPhone', wish: 'Keep it', notes: 'All the family photos are in iCloud.' }),
    E('digital', 'login', { service: '1Password', kind: 'Password manager', user: 'alex.morgan@gmail.example', password: 'correct-horse-battery-41', notes: 'Every other password is in here.' }),
    E('digital', 'login', { service: 'Facebook', kind: 'Social media', user: 'alex.morgan', wish: 'Memorialize it' }),
    E('papers', 'legal', { kind: 'Living trust', done: 'Yes', who: 'Maria Lopez', phone: '(805) 555-0142', where: 'Fire box, red folder' }),
    E('papers', 'legal', { kind: 'Will', done: 'Yes', who: 'Maria Lopez', where: 'Fire box, red folder' }),
    E('papers', 'legal', { kind: 'Power of attorney', done: 'No', notes: 'Talk to Maria about this.' }),
    E('papers', 'legal', { kind: 'Health care wishes', done: 'Yes', where: 'Fire box, and Dr. Patel has a copy' }),
    E('papers', 'paper', { kind: 'Passports', what: 'All four', where: 'Safe deposit box' }),
    E('papers', 'paper', { kind: 'Birth certificates', what: 'Ours and the kids’', where: 'Fire box, green folder' }),
    E('papers', 'paper', { kind: 'Tax returns', what: 'The last seven years', where: 'Office, bottom drawer. Tom has copies.' }),
    E('health', 'doctor', { name: 'Dr. Priya Patel', role: 'Family doctor', what: 'Oak Lane Medical Group', phone: '(805) 555-0160' }),
    E('health', 'doctor', { name: 'Dr. Ken Ito', role: 'Specialist', what: 'Heart doctor', phone: '(805) 555-0166' }),
    E('health', 'medicine', { name: 'Amlodipine 5 mg', dose: 'One pill every morning', for: 'Blood pressure', doctor: 'Dr. Patel' }),
    E('health', 'medicine', { name: 'Atorvastatin 20 mg', dose: 'One pill at night', for: 'Cholesterol', doctor: 'Dr. Ito' }),
    E('health', 'hnote', { kind: 'Allergy', what: 'Penicillin', text: 'Bad rash. Tell the hospital.' }),
    E('pets', 'pet', { name: 'Biscuit', kind: 'Beagle, 6 years old', food: 'One cup of the blue bag at 7 am and 5 pm. A walk after each meal. Sleeps in the kitchen.', meds: 'Heartworm pill on the 1st of each month', vet: 'Valley Paws Animal Hospital', phone: '(805) 555-0177', who: 'Ruth next door for a few days. Jordan if it’s longer.' }),
    E('wishes', 'wish', { kind: 'Funeral or memorial', text: 'Something small, at the house or by the beach. No church. Good food and people telling stories.' }),
    E('wishes', 'wish', { kind: 'Burial or cremation', text: 'Cremation. Scatter the ashes at the beach.' }),
    E('wishes', 'wish', { kind: 'Music', text: 'Van Morrison, Into the Mystic. And something loud at the end.' }),
    E('wishes', 'wish', { kind: 'Things to give to people', text: 'My watch to Jordan. The record collection to Ruth’s grandson, he always looks at it.' }),
    E('letters', 'letter', { to: 'Jordan', from: 'Dad', sealed: 'Yes', text: 'Dear Jordan,\n\nI am so proud of the man you became. Look after your mother, and let her look after you too.\n\nThe watch is yours. Wear it, don’t keep it in a drawer.\n\nDad' }),
    E('letters', 'letter', { to: 'Ruth', from: 'Alex', sealed: 'No', text: 'Dear Ruth,\n\nThank you for every time you fed Biscuit and watered the plants. You are the best neighbor anyone could have.\n\nAlex' }),
    E('letters', 'letter', { to: 'Sam', from: 'Alex', sealed: 'Yes', text: 'Dear Sam,\n\nIf you are reading this, I want you to know that nothing has to happen quickly. Take your time with all of it.\n\nThank you for every single day.\n\nAlex' }),
  ],
};

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1] || '').href && process.argv[2]) {
  const base = process.argv[2].replace(/\/$/, '') + '/';
  const words = ['harbor', 'velvet', 'canyon', 'pebble', 'lantern', 'basket'];
  const { vault, key } = await createVault(words, DEMO);
  const r = await fetch(base + 'api/setup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, vault }) });
  console.log(r.status, await r.text());
  console.log(words.join(' '));
}
