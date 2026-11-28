// data.js — seed data ONLY (constants, no logic, no imports).
// "The Family Ledger" — the Alvarez family, November 2026.

export const HOUSEHOLD_NAME = 'The Alvarez Family';
export const CURRENT_MONTH = '2026-11';
export const MONTHLY_INCOME = 4850;

export const CATEGORIES = [
  { id: 'housing', name: 'Housing', budget: 1400, color: '#2f6fb2', icon: '⌂' },
  { id: 'groceries', name: 'Groceries', budget: 650, color: '#3d9b4f', icon: '❦' },
  { id: 'dining', name: 'Dining Out', budget: 220, color: '#d97b29', icon: '✦' },
  { id: 'transport', name: 'Transport', budget: 280, color: '#7a5fc0', icon: '➤' },
  { id: 'utilities', name: 'Utilities', budget: 210, color: '#2a9d8f', icon: '⚡' },
  { id: 'entertainment', name: 'Entertainment', budget: 150, color: '#c94f7c', icon: '♪' },
  { id: 'health', name: 'Health', budget: 180, color: '#e05252', icon: '✚' },
  { id: 'clothing', name: 'Clothing', budget: 120, color: '#8a6d3b', icon: '✂' },
  { id: 'kids', name: 'Kids', budget: 200, color: '#e0a100', icon: '★' },
  { id: 'household', name: 'Household', budget: 140, color: '#5b7a6f', icon: '▣' },
];

export const TRANSACTIONS = [
  // Income ($4,850)
  { id: 't001', date: '2026-11-01', type: 'income', category: 'income', merchant: 'Paycheck — Northwind Logistics', note: 'November salary', amount: 4200 },
  { id: 't002', date: '2026-11-15', type: 'income', category: 'income', merchant: 'Freelance — weekend design', note: 'Logo set for a local bakery', amount: 650 },
  // Housing ($1,350)
  { id: 'e001', date: '2026-11-01', type: 'expense', category: 'housing', merchant: 'Maple Court Apartments', note: 'November rent', amount: 1350 },
  // Groceries ($544)
  { id: 'e002', date: '2026-11-02', type: 'expense', category: 'groceries', merchant: 'GreenMart', note: 'Weekly shop — produce and pantry', amount: 82 },
  { id: 'e003', date: '2026-11-05', type: 'expense', category: 'groceries', merchant: 'GreenMart', note: 'Weekly shop', amount: 71 },
  { id: 'e004', date: '2026-11-07', type: 'expense', category: 'groceries', merchant: 'Farmers Market', note: 'Apples and honey', amount: 14 },
  { id: 'e005', date: '2026-11-09', type: 'expense', category: 'groceries', merchant: 'GreenMart', note: 'Weekly shop — incl. chicken', amount: 74 },
  { id: 'e006', date: '2026-11-12', type: 'expense', category: 'groceries', merchant: 'GreenMart', note: 'Midweek top-up', amount: 57 },
  { id: 'e007', date: '2026-11-14', type: 'expense', category: 'groceries', merchant: 'GreenMart', note: 'Milk, eggs and bread', amount: 11 },
  { id: 'e008', date: '2026-11-16', type: 'expense', category: 'groceries', merchant: 'GreenMart', note: 'Weekly shop', amount: 49 },
  { id: 'e009', date: '2026-11-19', type: 'expense', category: 'groceries', merchant: 'GreenMart', note: 'Weekly shop — baking supplies', amount: 73 },
  { id: 'e010', date: '2026-11-21', type: 'expense', category: 'groceries', merchant: 'Corner Bakery', note: 'Bread and rolls', amount: 9 },
  { id: 'e011', date: '2026-11-22', type: 'expense', category: 'groceries', merchant: 'GreenMart', note: 'Weekly shop', amount: 54 },
  { id: 'e012', date: '2026-11-24', type: 'expense', category: 'groceries', merchant: 'GreenMart', note: 'Snacks and drinks', amount: 12 },
  { id: 'e013', date: '2026-11-25', type: 'expense', category: 'groceries', merchant: 'GreenMart', note: 'Thanksgiving prep — sides', amount: 38 },
  // Dining ($226)
  { id: 'e014', date: '2026-11-03', type: 'expense', category: 'dining', merchant: 'Corner Café', note: 'Coffee and pastries', amount: 26 },
  { id: 'e015', date: '2026-11-06', type: 'expense', category: 'dining', merchant: "Luigi's Pizzeria", note: 'Friday pizza night', amount: 38 },
  { id: 'e016', date: '2026-11-08', type: 'expense', category: 'dining', merchant: 'Noodle House', note: 'Lunch — ramen', amount: 21 },
  { id: 'e017', date: '2026-11-11', type: 'expense', category: 'dining', merchant: 'El Camino Taqueria', note: 'Taco Tuesday', amount: 44 },
  { id: 'e018', date: '2026-11-13', type: 'expense', category: 'dining', merchant: 'Corner Café', note: 'Coffee run', amount: 17 },
  { id: 'e019', date: '2026-11-15', type: 'expense', category: 'dining', merchant: 'Burger Barn', note: 'Family lunch', amount: 31 },
  { id: 'e020', date: '2026-11-17', type: 'expense', category: 'dining', merchant: 'Corner Café', note: 'Morning coffee', amount: 9 },
  { id: 'e021', date: '2026-11-19', type: 'expense', category: 'dining', merchant: 'Corner Café', note: 'Coffee and muffin', amount: 12 },
  { id: 'e022', date: '2026-11-21', type: 'expense', category: 'dining', merchant: 'Sub Station', note: 'Sandwich lunch', amount: 15 },
  { id: 'e023', date: '2026-11-24', type: 'expense', category: 'dining', merchant: 'Scoops Ice Cream', note: 'After-school treat', amount: 13 },
  // Transport ($266)
  { id: 'e024', date: '2026-11-04', type: 'expense', category: 'transport', merchant: 'Shell — Main St', note: 'Gas fill-up', amount: 39 },
  { id: 'e025', date: '2026-11-10', type: 'expense', category: 'transport', merchant: 'Shell — Main St', note: 'Gas fill-up', amount: 36 },
  { id: 'e026', date: '2026-11-13', type: 'expense', category: 'transport', merchant: 'City Parking', note: 'Downtown parking', amount: 12 },
  { id: 'e027', date: '2026-11-16', type: 'expense', category: 'transport', merchant: 'Toll Authority', note: 'Bridge toll', amount: 8 },
  { id: 'e028', date: '2026-11-18', type: 'expense', category: 'transport', merchant: 'Shell — Main St', note: 'Gas fill-up', amount: 33 },
  { id: 'e029', date: '2026-11-21', type: 'expense', category: 'transport', merchant: 'SafeDrive Insurance', note: 'Car insurance — monthly', amount: 128 },
  { id: 'e030', date: '2026-11-23', type: 'expense', category: 'transport', merchant: 'City Transit', note: 'Bus fare', amount: 10 },
  // Utilities ($303)
  { id: 'e031', date: '2026-11-07', type: 'expense', category: 'utilities', merchant: 'City Power & Light', note: 'Electric bill', amount: 86 },
  { id: 'e032', date: '2026-11-12', type: 'expense', category: 'utilities', merchant: 'FastNet Internet', note: 'Internet bill', amount: 65 },
  { id: 'e033', date: '2026-11-15', type: 'expense', category: 'utilities', merchant: 'City Water Dept', note: 'Water bill', amount: 42 },
  { id: 'e034', date: '2026-11-18', type: 'expense', category: 'utilities', merchant: 'MobileOne', note: 'Family mobile plan', amount: 110 },
  // Entertainment ($89)
  { id: 'e035', date: '2026-11-09', type: 'expense', category: 'entertainment', merchant: 'StreamFlix', note: 'Monthly streaming', amount: 16 },
  { id: 'e036', date: '2026-11-14', type: 'expense', category: 'entertainment', merchant: 'Cineplex', note: 'Movie night — family', amount: 26 },
  { id: 'e037', date: '2026-11-20', type: 'expense', category: 'entertainment', merchant: 'ToyBox Games', note: 'Board game — Catan', amount: 26 },
  { id: 'e038', date: '2026-11-22', type: 'expense', category: 'entertainment', merchant: 'CineRent', note: 'Movie rental', amount: 9 },
  { id: 'e039', date: '2026-11-25', type: 'expense', category: 'entertainment', merchant: 'FunZone Arcade', note: 'Arcade tokens', amount: 12 },
  // Health ($117)
  { id: 'e040', date: '2026-11-05', type: 'expense', category: 'health', merchant: 'FitLife Gym', note: 'Monthly membership', amount: 45 },
  { id: 'e041', date: '2026-11-10', type: 'expense', category: 'health', merchant: 'HealthPlus Pharmacy', note: 'Prescriptions', amount: 21 },
  { id: 'e042', date: '2026-11-17', type: 'expense', category: 'health', merchant: 'BrightSmile Dental', note: 'Check-up copay', amount: 35 },
  { id: 'e043', date: '2026-11-23', type: 'expense', category: 'health', merchant: 'HealthPlus Pharmacy', note: 'Vitamins', amount: 16 },
  // Clothing ($110)
  { id: 'e044', date: '2026-11-08', type: 'expense', category: 'clothing', merchant: 'Shoe Barn', note: "Kids' sneakers", amount: 52 },
  { id: 'e045', date: '2026-11-15', type: 'expense', category: 'clothing', merchant: 'Northside Outfitters', note: 'Winter jacket', amount: 49 },
  { id: 'e046', date: '2026-11-20', type: 'expense', category: 'clothing', merchant: 'Northside Outfitters', note: 'Socks — 3 pack', amount: 9 },
  // Kids ($162)
  { id: 'e047', date: '2026-11-06', type: 'expense', category: 'kids', merchant: 'Lincoln Elementary', note: 'School lunch — November', amount: 32 },
  { id: 'e048', date: '2026-11-09', type: 'expense', category: 'kids', merchant: 'Melody Piano Studio', note: 'Piano lessons — 2 weeks', amount: 48 },
  { id: 'e049', date: '2026-11-12', type: 'expense', category: 'kids', merchant: 'Lincoln Elementary', note: 'Field trip — science museum', amount: 26 },
  { id: 'e050', date: '2026-11-16', type: 'expense', category: 'kids', merchant: 'ToyBox', note: 'Toy car set', amount: 22 },
  { id: 'e051', date: '2026-11-19', type: 'expense', category: 'kids', merchant: 'School Store', note: 'School supplies', amount: 13 },
  { id: 'e052', date: '2026-11-24', type: 'expense', category: 'kids', merchant: 'Snip & Clip Kids', note: "Kids' haircuts", amount: 21 },
  // Household ($127)
  { id: 'e053', date: '2026-11-03', type: 'expense', category: 'household', merchant: 'Home Depot', note: 'Cleaning supplies', amount: 25 },
  { id: 'e054', date: '2026-11-07', type: 'expense', category: 'household', merchant: 'Home Depot', note: 'Light bulbs', amount: 13 },
  { id: 'e055', date: '2026-11-11', type: 'expense', category: 'household', merchant: 'GreenMart', note: 'Laundry detergent', amount: 18 },
  { id: 'e056', date: '2026-11-14', type: 'expense', category: 'household', merchant: 'Home Depot', note: 'Storage bins', amount: 31 },
  { id: 'e057', date: '2026-11-18', type: 'expense', category: 'household', merchant: 'Home Depot', note: 'Mop and bucket', amount: 21 },
  { id: 'e058', date: '2026-11-21', type: 'expense', category: 'household', merchant: 'GreenMart', note: 'Paper towels', amount: 11 },
  { id: 'e059', date: '2026-11-24', type: 'expense', category: 'household', merchant: 'GreenMart', note: 'Dish soap', amount: 8 },
];

export const BILLS = [
  { id: 'b01', name: 'Rent', amount: 1350, dueDay: 1, category: 'housing', autopay: true },
  { id: 'b02', name: 'Gym', amount: 45, dueDay: 5, category: 'health', autopay: false },
  { id: 'b03', name: 'Electric', amount: 86, dueDay: 7, category: 'utilities', autopay: false },
  { id: 'b04', name: 'Streaming', amount: 16, dueDay: 9, category: 'entertainment', autopay: true },
  { id: 'b05', name: 'Internet', amount: 65, dueDay: 12, category: 'utilities', autopay: true },
  { id: 'b06', name: 'Water', amount: 42, dueDay: 15, category: 'utilities', autopay: false },
  { id: 'b07', name: 'Mobile plan', amount: 110, dueDay: 18, category: 'utilities', autopay: true },
  { id: 'b08', name: 'Car insurance', amount: 128, dueDay: 21, category: 'transport', autopay: false },
];

export const GOALS = [
  { id: 'g01', name: 'Emergency fund', target: 6000, saved: 4250, monthly: 400, targetDate: '2027-06' },
  { id: 'g02', name: 'Family vacation', target: 2400, saved: 1150, monthly: 250, targetDate: '2027-06' },
  { id: 'g03', name: 'Car down payment', target: 5000, saved: 1800, monthly: 300, targetDate: '2027-10' },
  { id: 'g04', name: 'Kids college fund', target: 10000, saved: 2300, monthly: 200, targetDate: '2028-06' },
];

export const MONTHS = [
  { month: '2026-06', income: 4850, spending: 3410 },
  { month: '2026-07', income: 4850, spending: 3285 },
  { month: '2026-08', income: 4850, spending: 3520 },
  { month: '2026-09', income: 4850, spending: 3190 },
  { month: '2026-10', income: 4850, spending: 3340 },
  { month: '2026-11', income: 4850, spending: 3294 },
];

// Example debts for the Debt Payoff Planner only — illustrative planner inputs,
// NOT part of the November ledger totals.
export const DEBTS = [
  { id: 'd01', name: 'Credit card', balance: 1850, apr: 22.9, minimum: 55 },
  { id: 'd02', name: 'Auto loan', balance: 8400, apr: 6.9, minimum: 210 },
  { id: 'd03', name: 'Store card', balance: 640, apr: 26.9, minimum: 35 },
];

// Recurring subscriptions — every one already appears in the November ledger
// (BILLS and/or TRANSACTIONS); they are not new spending.
export const SUBSCRIPTIONS = [
  { id: 's01', name: 'StreamFlix', amount: 16, category: 'entertainment', note: 'Monthly streaming', since: 'since Mar 2024' },
  { id: 's02', name: 'FitLife Gym', amount: 45, category: 'health', note: 'Monthly membership', since: 'since Jan 2026' },
  { id: 's03', name: 'FastNet Internet', amount: 65, category: 'utilities', note: 'Internet bill', since: 'since Jun 2023' },
  { id: 's04', name: 'MobileOne', amount: 110, category: 'utilities', note: 'Family mobile plan', since: 'since Sep 2024' },
  { id: 's05', name: 'SafeDrive Insurance', amount: 128, category: 'transport', note: 'Car insurance — monthly', since: 'since Feb 2025' },
];
