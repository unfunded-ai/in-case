// In Case · what goes in each section. Plain words only.
// kind: text | long | phone | date | secret | choice | yesno
const where = { key: 'where', label: 'Where the paper is', kind: 'text', placeholder: 'Grey cabinet, study, top drawer' };
const notes = { key: 'notes', label: 'Anything else', kind: 'long' };
const phone = (label = 'Phone') => ({ key: 'phone', label, kind: 'phone' });

export const SECTIONS = [
  { id: 'money', name: 'Money', unit: ['account', 'accounts'],
    about: 'Every bank, every account, every card and loan. So your family knows where the money is, and what is owed.',
    belongs: [
      { label: 'Checking account', type: 'bank', set: { kind: 'Checking' } },
      { label: 'Savings account', type: 'bank', set: { kind: 'Savings' } },
      { label: 'Retirement: 401(k), IRA or pension', type: 'invest', set: { kind: ['401(k)', 'IRA', 'Pension'] }, preset: { kind: '401(k)' } },
      { label: 'Investments', type: 'invest', set: { kind: 'Brokerage' } },
      { label: 'Credit cards', type: 'debt', set: { kind: 'Credit card' } },
      { label: 'Loans', type: 'debt', set: { kind: ['Car loan', 'Personal loan', 'Line of credit', 'Student loan'] }, preset: { kind: 'Personal loan' } },
      { label: 'Safe deposit box', type: 'box' },
      { label: 'Cash or valuables at home', type: 'cash' },
    ],
    types: [
    { id: 'bank', name: 'Bank account', title: 'bank', fields: [
      { key: 'bank', label: 'Bank', kind: 'text', find: 'bank' },
      { key: 'kind', label: 'Kind of account', kind: 'choice', options: ['Checking', 'Savings', 'Joint', 'Business', 'Other'] },
      { key: 'last4', label: 'Account number', kind: 'secret', find: 'account' },
      { key: 'routing', label: 'Routing number', kind: 'text', find: 'routing' },
      { key: 'login', label: 'Online banking sign-in', kind: 'secret' },
      phone(), where, notes] },
    { id: 'invest', name: 'Investment or retirement', title: 'company', fields: [
      { key: 'company', label: 'Company', kind: 'text', find: 'company' },
      { key: 'kind', label: 'Kind', kind: 'choice', options: ['Brokerage', '401(k)', 'IRA', 'Pension', 'Other'] },
      { key: 'number', label: 'Account number', kind: 'secret', find: 'account' },
      { key: 'beneficiary', label: 'Beneficiary', kind: 'text', find: 'beneficiary' },
      phone(), where, notes] },
    { id: 'debt', name: 'Loan or credit card', title: 'lender', fields: [
      { key: 'lender', label: 'Bank or company', kind: 'text', find: 'company' },
      { key: 'kind', label: 'Kind', kind: 'choice', options: ['Credit card', 'Car loan', 'Personal loan', 'Student loan', 'Line of credit', 'Other'] },
      { key: 'number', label: 'Account number', kind: 'secret', find: 'account' },
      { key: 'autopay', label: 'Paid automatically from', kind: 'text', placeholder: 'Checking at Chase' },
      phone(), where, notes] },
    { id: 'box', name: 'Safe deposit box', title: 'bank', fields: [
      { key: 'bank', label: 'Bank and branch', kind: 'text', find: 'bank' },
      { key: 'number', label: 'Box number', kind: 'text' },
      { key: 'key', label: 'Where the key is', kind: 'text' },
      { key: 'inside', label: 'What is in it', kind: 'long' }, notes] },
    { id: 'cash', name: 'Cash or valuables at home', title: 'what', fields: [
      { key: 'what', label: 'What it is', kind: 'text', placeholder: 'Cash, gold coins, jewelry' },
      { key: 'where', label: 'Where it is', kind: 'text', placeholder: 'Safe in the bedroom closet' },
      { key: 'code', label: 'Safe code', kind: 'secret' }, notes] },
  ] },
  { id: 'insurance', name: 'Insurance', unit: ['policy', 'policies'],
    about: 'Every policy, with the number to call for a claim. Life insurance is often the first thing a family needs.',
    belongs: [
      { label: 'Home insurance', type: 'policy', set: { kind: 'Home' } },
      { label: 'Car insurance', type: 'policy', set: { kind: 'Car' } },
      { label: 'Life insurance', type: 'policy', set: { kind: 'Life' } },
      { label: 'Health insurance', type: 'policy', set: { kind: 'Health' } },
      { label: 'Umbrella insurance', type: 'policy', set: { kind: 'Umbrella' } },
      { label: 'Art, jewelry and valuables', type: 'policy', set: { kind: 'Art and valuables' } },
      { label: 'Long-term care', type: 'policy', set: { kind: 'Long-term care' } },
    ],
    types: [
    { id: 'policy', name: 'Insurance policy', title: 'company', fields: [
      { key: 'company', label: 'Company', kind: 'text', find: 'company' },
      { key: 'kind', label: 'Kind', kind: 'choice', options: ['Home', 'Car', 'Life', 'Health', 'Umbrella', 'Art and valuables', 'Long-term care', 'Pet', 'Other'] },
      { key: 'number', label: 'Policy number', kind: 'text', find: 'policy' },
      phone('Phone for claims'),
      { key: 'agent', label: 'Agent', kind: 'text', find: 'agent' },
      { key: 'renews', label: 'Renewal date', kind: 'date', find: 'date' },
      { key: 'covered', label: 'Who is covered', kind: 'text', find: 'insured' },
      { key: 'paid', label: 'Paid from', kind: 'text', placeholder: 'Checking at Chase' },
      where, notes] },
  ] },
  { id: 'home', name: 'Home', unit: ['thing', 'things'],
    about: 'The house and how it works. Where the water shuts off, the alarm code, and who to call when something breaks.',
    belongs: [
      { label: 'The house: deed and mortgage', type: 'property' },
      { label: 'Alarm', type: 'house', set: { kind: 'Alarm' } },
      { label: 'Water shut-off', type: 'house', set: { kind: 'Water shut-off' } },
      { label: 'Gas shut-off', type: 'house', set: { kind: 'Gas shut-off' } },
      { label: 'Electric panel', type: 'house', set: { kind: 'Electric panel' } },
      { label: 'Spare keys', type: 'house', set: { kind: 'Spare keys' } },
      { label: 'Wi-Fi', type: 'house', set: { kind: 'Wi-Fi' } },
      { label: 'Plumber', type: 'fixer', set: { trade: 'Plumber' } },
      { label: 'Electrician', type: 'fixer', set: { trade: 'Electrician' } },
      { label: 'Gardener', type: 'fixer', set: { trade: 'Gardener' } },
    ],
    types: [
    { id: 'property', name: 'House or property', title: 'address', fields: [
      { key: 'address', label: 'Address', kind: 'text' },
      { key: 'deed', label: 'Where the deed is', kind: 'text' },
      { key: 'mortgage', label: 'Mortgage with', kind: 'text', find: 'company' },
      { key: 'number', label: 'Loan number', kind: 'secret', find: 'account' },
      phone('Lender phone'),
      { key: 'tax', label: 'Property tax paid how', kind: 'text', placeholder: 'Twice a year, from checking' },
      where, notes] },
    { id: 'house', name: 'How the house works', title: 'kind', fields: [
      { key: 'kind', label: 'What it is', kind: 'choice', options: ['Alarm', 'Water shut-off', 'Gas shut-off', 'Electric panel', 'Spare keys', 'Wi-Fi', 'Garage door', 'Trash and recycling', 'Other'] },
      { key: 'place', label: 'Where it is', kind: 'text', placeholder: 'Left side of the garage, red handle' },
      { key: 'code', label: 'Code or password', kind: 'secret' },
      { key: 'who', label: 'Company or person', kind: 'text' }, phone(), notes] },
    { id: 'fixer', name: 'Who fixes what', title: 'name', fields: [
      { key: 'name', label: 'Name or company', kind: 'text', find: 'company' },
      { key: 'trade', label: 'What they do', kind: 'choice', options: ['Plumber', 'Electrician', 'Handyman', 'Gardener', 'Pool', 'Heating and air', 'Cleaner', 'Roofer', 'Pest control', 'Other'] },
      phone(), notes] },
  ] },
  { id: 'cars', name: 'Cars', unit: ['car', 'cars'],
    about: 'Each car, where its title and spare keys are, and who the loan is with.',
    belongs: [
      { label: 'Each car', type: 'car' },
      { label: 'Car insurance', sec: 'insurance', type: 'policy', set: { kind: 'Car' } },
    ],
    types: [
    { id: 'car', name: 'Car', title: 'car', fields: [
      { key: 'car', label: 'Car', kind: 'text', placeholder: '2019 Honda Accord', find: 'car' },
      { key: 'plate', label: 'License plate', kind: 'text', find: 'plate' },
      { key: 'vin', label: 'VIN', kind: 'text', find: 'vin' },
      { key: 'title', label: 'Where the title is', kind: 'text' },
      { key: 'reg', label: 'Registration renews', kind: 'date' },
      { key: 'loan', label: 'Loan or lease with', kind: 'text' },
      { key: 'keys', label: 'Where the spare keys are', kind: 'text' }, notes] },
  ] },
  { id: 'bills', name: 'Bills that keep coming', unit: ['bill', 'bills'],
    about: 'Everything that is paid every month or every year. So nothing gets cut off, and nothing keeps charging after it should stop.',
    belongs: ['Electricity', 'Gas', 'Water', 'Phone', 'Internet', 'TV and streaming', 'Property tax', 'Gardener or cleaner', 'Memberships and subscriptions'].map((k) => ({ label: k, type: 'bill', set: { kind: k } })),
    types: [
    { id: 'bill', name: 'Bill', title: 'kind', fields: [
      { key: 'kind', label: 'What it is', kind: 'choice', options: ['Electricity', 'Gas', 'Water', 'Trash', 'Phone', 'Internet', 'TV and streaming', 'Property tax', 'Gardener or cleaner', 'Memberships and subscriptions', 'Other'] },
      { key: 'company', label: 'Company', kind: 'text', find: 'company' },
      { key: 'amount', label: 'About how much', kind: 'text', find: 'amount' },
      { key: 'often', label: 'How often', kind: 'choice', options: ['Every month', 'Every 3 months', 'Every year', 'Other'] },
      { key: 'paid', label: 'Paid from', kind: 'text', placeholder: 'Checking ending 4417' },
      { key: 'number', label: 'Account number', kind: 'secret', find: 'account' }, phone(), notes] },
  ] },
  { id: 'people', name: 'People to call', unit: ['person', 'people'],
    about: 'The people your family will need. Who to call first, and who knows what.',
    belongs: [
      { label: 'Family', type: 'person', set: { role: 'Family' } },
      { label: 'Attorney', type: 'person', set: { role: 'Attorney' } },
      { label: 'Accountant', type: 'person', set: { role: 'Accountant' } },
      { label: 'Financial advisor', type: 'person', set: { role: 'Financial advisor' } },
      { label: 'Insurance agent', type: 'person', set: { role: 'Insurance agent' } },
      { label: 'Work, gallery or clients', type: 'person', set: { role: 'Work' } },
      { label: 'Close friend', type: 'person', set: { role: 'Friend' } },
      { label: 'Neighbor with a key', type: 'person', set: { role: 'Neighbor' } },
    ],
    types: [
    { id: 'person', name: 'Person', title: 'name', fields: [
      { key: 'name', label: 'Name', kind: 'text' },
      { key: 'role', label: 'Who they are', kind: 'choice', options: ['Family', 'Attorney', 'Accountant', 'Financial advisor', 'Insurance agent', 'Doctor', 'Work', 'Friend', 'Neighbor', 'Other'] },
      { key: 'why', label: 'Why to call them', kind: 'text', placeholder: 'Has a copy of the trust' },
      phone(), { key: 'email', label: 'Email', kind: 'text', find: 'email' }, notes] },
  ] },
  { id: 'digital', name: 'Digital life', unit: ['account', 'accounts'],
    about: 'Phone codes, email, passwords. Without these, the family is locked out of almost everything else.',
    belongs: [
      { label: 'Phone code', type: 'device', set: { kind: 'Phone' } },
      { label: 'Computer password', type: 'device', set: { kind: 'Computer' } },
      { label: 'Email', type: 'login', set: { kind: 'Email' } },
      { label: 'Apple or Google account', type: 'login', set: { kind: 'Apple or Google account' } },
      { label: 'Password manager', type: 'login', set: { kind: 'Password manager' } },
      { label: 'Photos and cloud storage', type: 'login', set: { kind: 'Photos and cloud' } },
      { label: 'Social media', type: 'login', set: { kind: 'Social media' } },
      { label: 'Websites you own', type: 'login', set: { kind: 'Website or domain' } },
    ],
    types: [
    { id: 'login', name: 'Account and password', title: 'service', fields: [
      { key: 'service', label: 'Name', kind: 'text', placeholder: 'Gmail, Instagram, Dropbox' },
      { key: 'kind', label: 'Kind', kind: 'choice', options: ['Email', 'Apple or Google account', 'Password manager', 'Photos and cloud', 'Social media', 'Bank or money app', 'Shopping', 'Website or domain', 'Other'] },
      { key: 'user', label: 'Sign-in name', kind: 'text' },
      { key: 'password', label: 'Password', kind: 'secret' },
      { key: 'twostep', label: 'Where the second code arrives', kind: 'text', placeholder: 'Text to my iPhone' },
      { key: 'wish', label: 'What to do with it', kind: 'choice', options: ['Keep it', 'Close it', 'Memorialize it', 'Other'] }, notes] },
    { id: 'device', name: 'Phone or computer code', title: 'device', fields: [
      { key: 'device', label: 'Device', kind: 'text', placeholder: 'My iPhone' },
      { key: 'kind', label: 'Kind', kind: 'choice', options: ['Phone', 'Computer', 'Tablet', 'Other'] },
      { key: 'code', label: 'Code', kind: 'secret' }, notes] },
  ] },
  { id: 'papers', name: 'Papers', unit: ['paper', 'papers'],
    about: 'Where every important paper is kept. Legal papers need an attorney. In Case keeps track of whether each one is done.',
    belongs: [
      ...['Will', 'Living trust', 'Power of attorney', 'Health care wishes', 'Beneficiary forms'].map((k) => ({ label: k, type: 'legal', set: { kind: k } })),
      ...['Passports', 'Birth certificates', 'Marriage certificate', 'Tax returns', 'Social Security cards'].map((k) => ({ label: k, type: 'paper', set: { kind: k } })),
    ],
    types: [
    { id: 'legal', name: 'Legal paper', title: 'kind', fields: [
      { key: 'kind', label: 'Which paper', kind: 'choice', options: ['Living trust', 'Will', 'Power of attorney', 'Health care wishes', 'Beneficiary forms', 'Other'] },
      { key: 'done', label: 'Is it done?', kind: 'yesno' },
      { key: 'who', label: 'Attorney', kind: 'text', find: 'agent' }, phone('Attorney phone'), where, notes] },
    { id: 'paper', name: 'Other important paper', title: 'kind', fields: [
      { key: 'kind', label: 'What it is', kind: 'choice', options: ['Passports', 'Birth certificates', 'Marriage certificate', 'Divorce papers', 'Tax returns', 'Social Security cards', 'Military papers', 'Other'] },
      { key: 'what', label: 'Whose, or more about it', kind: 'text', placeholder: 'Both of ours' }, where, notes] },
  ] },
  { id: 'health', name: 'Health', unit: ['thing', 'things'],
    about: 'Doctors, medicines and allergies. What the hospital will ask for first.',
    belongs: [
      { label: 'Family doctor', type: 'doctor', set: { role: 'Family doctor' } },
      { label: 'Other doctors', type: 'doctor', set: { role: 'Specialist' } },
      { label: 'Medicines', type: 'medicine' },
      { label: 'Allergies', type: 'hnote', set: { kind: 'Allergy' } },
      { label: 'Health insurance', sec: 'insurance', type: 'policy', set: { kind: 'Health' } },
      { label: 'Health care wishes', sec: 'papers', type: 'legal', set: { kind: 'Health care wishes' } },
    ],
    types: [
    { id: 'doctor', name: 'Doctor', title: 'name', fields: [
      { key: 'name', label: 'Name', kind: 'text' },
      { key: 'role', label: 'What for', kind: 'choice', options: ['Family doctor', 'Specialist', 'Dentist', 'Eye doctor', 'Therapist', 'Hospital', 'Other'] },
      { key: 'what', label: 'More about it', kind: 'text', placeholder: 'Heart doctor at Cedars' }, phone(), notes] },
    { id: 'medicine', name: 'Medicine', title: 'name', fields: [
      { key: 'name', label: 'Medicine', kind: 'text' },
      { key: 'dose', label: 'How much and when', kind: 'text', placeholder: 'One pill every morning' },
      { key: 'for', label: 'What it is for', kind: 'text' },
      { key: 'doctor', label: 'Doctor', kind: 'text' }, notes] },
    { id: 'hnote', name: 'Something to know', title: 'kind', fields: [
      { key: 'kind', label: 'What it is', kind: 'choice', options: ['Allergy', 'Condition', 'Blood type', 'Implant or device', 'Other'] },
      { key: 'what', label: 'Name', kind: 'text', placeholder: 'Penicillin' },
      { key: 'text', label: 'Details', kind: 'long' }] },
  ] },
  { id: 'pets', name: 'Pets', unit: ['pet', 'pets'],
    about: 'Who feeds them, what they eat, the vet, and who takes them if you can’t.',
    belongs: [
      { label: 'Each pet', type: 'pet' },
      { label: 'Pet insurance', sec: 'insurance', type: 'policy', set: { kind: 'Pet' } },
    ],
    types: [
    { id: 'pet', name: 'Pet', title: 'name', fields: [
      { key: 'name', label: 'Name', kind: 'text', find: 'patient' }, { key: 'kind', label: 'What kind', kind: 'text', placeholder: 'Beagle, 6 years old' },
      { key: 'food', label: 'Food and routine', kind: 'long' }, { key: 'meds', label: 'Medicines', kind: 'text' },
      { key: 'vet', label: 'Vet', kind: 'text', find: 'company' }, phone('Vet phone'),
      { key: 'who', label: 'Who takes care of them', kind: 'text' }, notes] },
  ] },
  { id: 'wishes', name: 'Wishes', unit: ['wish', 'wishes'],
    about: 'What you want. Said in your own words, so nobody has to guess.',
    belongs: ['Funeral or memorial', 'Burial or cremation', 'Music', 'Who to tell', 'Obituary', 'The art and collections', 'Things to give to people'].map((k) => ({ label: k, type: 'wish', set: { kind: k } })),
    types: [
    { id: 'wish', name: 'Wish', title: 'kind', fields: [
      { key: 'kind', label: 'About', kind: 'choice', options: ['Funeral or memorial', 'Burial or cremation', 'Music', 'Who to tell', 'Obituary', 'The art and collections', 'Things to give to people', 'Other'] },
      { key: 'text', label: 'My wish', kind: 'long' }] },
  ] },
  { id: 'letters', name: 'Letters', unit: ['letter', 'letters'],
    about: 'One letter for each person. Write as much or as little as you like.',
    belongs: [{ label: 'A letter to each person', type: 'letter' }],
    types: [
    { id: 'letter', name: 'Letter', title: 'to', fields: [
      { key: 'to', label: 'To', kind: 'text' }, { key: 'from', label: 'From', kind: 'text' },
      { key: 'sealed', label: 'Sealed', kind: 'yesno' }, { key: 'text', label: 'Letter', kind: 'long' }] },
  ] },
];

/* Is this "belongs" item already added? */
export function hasBelong(entries, sid, b) {
  return entries.some((e) => !e.draft && e.section === (b.sec || sid) && e.type === b.type && Object.entries(b.set || {}).every(([k, v]) => (Array.isArray(v) ? v : [v]).includes(e.fields && e.fields[k])));
}
export const presetOf = (b) => { const p = { ...(b.set || {}), ...(b.preset || {}) }; for (const k in p) if (Array.isArray(p[k])) p[k] = p[k][0]; return p; };

export const section = (id) => SECTIONS.find((s) => s.id === id);
export const typeOf = (entry) => { const s = section(entry.section); return s && s.types.find((t) => t.id === entry.type); };
export function entryTitle(entry) {
  const t = typeOf(entry); if (!t) return 'Paper';
  const v = entry.fields && entry.fields[t.title];
  return (v && String(v).trim()) || t.name;
}

/* Quiet hints about what is missing. Returns sentences. */
export function missing(entries) {
  const done = entries.filter((e) => !e.draft);
  const has = (sec, type, key, val) => done.some((e) => e.section === sec && (!type || e.type === type) && (!key || (e.fields && e.fields[key] === val)));
  const out = [];
  if (has('home', 'property') && !has('insurance', 'policy', 'kind', 'Home')) out.push({ text: 'You added a house but no home insurance.', section: 'insurance' });
  if (has('cars', 'car') && !has('insurance', 'policy', 'kind', 'Car')) out.push({ text: 'You added a car but no car insurance.', section: 'insurance' });
  if (!has('papers', 'legal', 'kind', 'Will') && !has('papers', 'legal', 'kind', 'Living trust')) out.push({ text: 'There is no will or living trust in Papers yet. Legal papers need an attorney. In Case keeps track of whether each one is done.', section: 'papers' });
  if (!done.some((e) => e.section === 'people')) out.push({ text: 'Add the first person your family should call.', section: 'people' });
  return out;
}
