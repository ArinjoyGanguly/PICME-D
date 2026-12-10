export const DEMO_PRESCRIPTIONS = [
  {
    id: 'amox',
    label: 'Antibiotic Course',
    rawHandwriting: {
      clinic: 'BROOKLYN HEIGHTS FAMILY PRACTICE',
      date: '14 Oct · Rx #4082',
      patient: 'Patient: M. Vance',
      line1: 'Amox 500mg caps',
      line2: 'Sig: 1 — 0 — 1  p.c. × 7d',
      line3: 'Disp: #14 tabs (fourteen)',
      doctor: 'Dr. R. Holloway, MD',
    },
    card: {
      medicineName: 'Amoxicillin Trihydrate',
      strength: '500 mg · Oral Capsule',
      note: 'Take after meals with a full glass of water',
      morning: { pills: 1, label: '1 capsule', time: '8:00 AM', context: 'After breakfast' },
      afternoon: { pills: 0, label: '0 capsules', time: 'Midday', context: 'No afternoon dose' },
      night: { pills: 1, label: '1 capsule', time: '8:00 PM', context: 'After dinner' },
      pillsPerDay: '2 capsules / day',
      pattern: '1 — 0 — 1',
      duration: '7 days',
      totalQuantity: '14 capsules',
    },
  },
  {
    id: 'atorva',
    label: 'Evening Regimen',
    rawHandwriting: {
      clinic: 'CARROLL GARDENS INTERNAL MED',
      date: '18 Oct · Rx #7194',
      patient: 'Patient: E. Morales',
      line1: 'Atorvastatin 20mg tab',
      line2: 'Sig: 0 — 0 — 1  q.h.s. × 30d',
      line3: 'Disp: #30 tabs',
      doctor: 'Dr. S. Kulkarni, MD',
    },
    card: {
      medicineName: 'Atorvastatin Calcium',
      strength: '20 mg · Film-Coated Tablet',
      note: 'Consistent evening timing supports steady routine',
      morning: { pills: 0, label: '0 tablets', time: 'Morning', context: 'No morning dose' },
      afternoon: { pills: 0, label: '0 tablets', time: 'Midday', context: 'No afternoon dose' },
      night: { pills: 1, label: '1 tablet', time: '9:30 PM', context: 'Before sleep' },
      pillsPerDay: '1 tablet / day',
      pattern: '0 — 0 — 1',
      duration: '30 days',
      totalQuantity: '30 tablets',
    },
  },
  {
    id: 'pantop',
    label: 'Twice-Daily Schedule',
    rawHandwriting: {
      clinic: 'COBBLE HILL CARE CLINIC',
      date: '22 Oct · Rx #9031',
      patient: 'Patient: D. Mercer',
      line1: 'Pantoprazole 40mg EC',
      line2: 'Sig: 1 — 0 — 1  a.c. × 14d',
      line3: 'Disp: #28 tabs',
      doctor: 'Dr. L. Bennett, MD',
    },
    card: {
      medicineName: 'Pantoprazole Sodium',
      strength: '40 mg · Delayed-Release Tablet',
      note: 'Swallow whole 30 minutes before morning & evening meals',
      morning: { pills: 1, label: '1 tablet', time: '7:30 AM', context: 'Before breakfast' },
      afternoon: { pills: 0, label: '0 tablets', time: 'Midday', context: 'No afternoon dose' },
      night: { pills: 1, label: '1 tablet', time: '7:00 PM', context: 'Before dinner' },
      pillsPerDay: '2 tablets / day',
      pattern: '1 — 0 — 1',
      duration: '14 days',
      totalQuantity: '28 tablets',
    },
  },
];

export const SHORTHAND_DECODER = [
  {
    raw: '1 — 0 — 1  p.c.',
    meaning: '1 in the morning, 0 in the afternoon, 1 at night — after food',
    tag: 'Timing & Meals',
  },
  {
    raw: 'q.h.s. × 30d',
    meaning: 'Once nightly at bedtime for thirty consecutive days',
    tag: 'Duration',
  },
  {
    raw: 'Disp: #14 tabs',
    meaning: 'Total quantity needed to complete the full 7-day course',
    tag: 'Total Quantity',
  },
  {
    raw: 'b.i.d.  a.c.',
    meaning: 'Twice daily, taken thirty minutes before meals',
    tag: 'Frequency',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Capture the prescription',
    summary:
      'Snap a clear photo of the handwritten prescription slip right after your appointment or at the pharmacy counter.',
    detail: 'Works with clinic pads, folded slips, and cursive ink.',
  },
  {
    number: '02',
    title: 'Understand the medicine information',
    summary:
      'PicMe-D decodes rushed handwriting, Latin shorthand, and numeric dosing patterns into plain, unambiguous language.',
    detail: 'Medicine names, strengths, and frequencies become instantly legible.',
  },
  {
    number: '03',
    title: 'Follow an organized schedule',
    summary:
      'Every detail lands in one structured card—morning, afternoon, night, pills per dose, duration, and total tablet count.',
    detail: 'Zero guesswork when opening the medicine cabinet at home.',
  },
];

export const FEATURES = [
  {
    id: '01',
    eyebrow: 'Legibility',
    title: 'Prescription understanding',
    description:
      'Translates cursive physician notes and cryptic dosing shorthand like 1-0-1, p.c., and q.h.s. into calm, human-readable guidance.',
  },
  {
    id: '02',
    eyebrow: 'Structure',
    title: 'Medicine organization',
    description:
      'Separates every day into clear Morning, Afternoon, and Night moments so patients and caregivers immediately see what belongs when.',
  },
  {
    id: '03',
    eyebrow: 'Precision',
    title: 'Clear dosage information',
    description:
      'Surfaces exact pill counts per dose, total treatment duration in days, and full tablet quantity needed to complete the course.',
  },
  {
    id: '04',
    eyebrow: 'Verification',
    title: 'Transparent schedule cards',
    description:
      'Presents clean, high-contrast schedule cards ready to review alongside your pharmacist without visual clutter.',
  },
];
