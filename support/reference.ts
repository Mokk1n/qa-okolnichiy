// Expected data written before the run.
// Category names: requirements of PR 1 (В-1...В-5); product lists: observed on v5 (oracle: v5),
// GET /products?by_category=... and pages of v5, 2026-11-15 (PR 3, D1-D6) and 2026-11-22.
export type RootName = 'Hand Tools' | 'Power Tools' | 'Other';

export const ROOTS: RootName[] = ['Hand Tools', 'Power Tools', 'Other'];

// Keys are the three root names, so CHILDREN['Hand Tools'] is always a list (strict + noUncheckedIndexedAccess).
export const CHILDREN: Record<RootName, string[]> = {
  'Hand Tools': ['Hammer', 'Hand Saw', 'Wrench', 'Screwdriver', 'Pliers', 'Chisels', 'Measures'],
  'Power Tools': ['Grinder', 'Sander', 'Saw', 'Drill'],
  'Other': ['Tool Belts', 'Storage Solutions', 'Workbench', 'Safety Gear', 'Fasteners'],
};

export const ALL_SUBCATEGORIES = Object.values(CHILDREN).flat();

export const PRODUCTS = {
  hammer: ['Claw Hammer with Shock Reduction Grip', 'Hammer', 'Claw Hammer', 'Thor Hammer', 'Sledgehammer',
    'Claw Hammer with Fiberglass Handle', 'Court Hammer'],
  screwdriver: ['Phillips Screwdriver', 'Mini Screwdriver'],
  drill: ['Cordless Drill 20V', 'Cordless Drill 24V', 'Cordless Drill 18V', 'Cordless Drill 12V'],
  powerTools: ['Sheet Sander', 'Belt Sander', 'Circular Saw', 'Random Orbit Sander',
    'Cordless Drill 20V', 'Cordless Drill 24V', 'Cordless Drill 18V', 'Cordless Drill 12V'],
  handTools: ['Combination Pliers', 'Pliers', 'Bolt Cutters', 'Long Nose Pliers', 'Slip Joint Pliers',
    'Claw Hammer with Shock Reduction Grip', 'Hammer', 'Claw Hammer', 'Thor Hammer', 'Sledgehammer',
    'Claw Hammer with Fiberglass Handle', 'Court Hammer', 'Wood Saw', 'Adjustable Wrench', 'Angled Spanner',
    'Open-end Spanners (Set)', 'Phillips Screwdriver', 'Mini Screwdriver', 'Chisels Set', 'Wood Carving Chisels',
    'Swiss Woodcarving Chisels', 'Tape Measure 7.5m', 'Measuring Tape', 'Tape Measure 5m', 'Square Ruler'],
};

// Products per page of the category page (pagination of the site).
export const PAGE_SIZE = 9;
