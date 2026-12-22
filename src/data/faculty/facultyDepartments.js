// Directory categories. `home` is the matching name in collegeData.departments (null = no department page).
import { BRANCHES } from '../academic/branches.js';

export const FACULTY_GROUPS = [
  { slug: 'administration', label: 'Administration', home: null },
  { slug: 'computer-engineering', label: 'Computer Engineering', home: 'Computer Engineering' },
  { slug: 'civil-engineering', label: 'Civil Engineering', home: 'Civil Engineering' },
  { slug: 'mechanical-engineering', label: 'Mechanical Engineering', home: 'Mechanical Engineering' },
  { slug: 'electrical-electronics-engineering', label: 'Electrical and Electronics Engineering', home: 'Electrical Engineering' },
  { slug: 'electronics-communication-engineering', label: 'Electronics and Communication Engineering', home: 'Electronics Engineering' },
  { slug: 'semiconductor-technology', label: BRANCHES.SCT.name, home: BRANCHES.SCT.name },
  { slug: 'embedded-systems', label: BRANCHES.ES.name, home: BRANCHES.ES.name },
  { slug: 'general-section', label: 'General Section', home: null },
];

export const groupBySlug = slug => FACULTY_GROUPS.find(g => g.slug === slug) ?? null;
export const slugForDepartment = name => FACULTY_GROUPS.find(g => g.home === name)?.slug ?? null;
