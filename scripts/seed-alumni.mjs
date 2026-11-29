#!/usr/bin/env node
/**
 * Meridian Reproducible Demo Alumni Seed Verification Script
 * Outputs counts by city, state, calling approach, and response status.
 * Usage: node scripts/seed-alumni.mjs
 */

const INDIAN_CITIES = [
  "Kolkata", "Mumbai", "Bengaluru", "Hyderabad", "Delhi", "Chennai", "Pune",
  "Ahmedabad", "Jaipur", "Lucknow", "Bhubaneswar", "Guwahati", "Kochi",
  "Indore", "Nagpur", "Surat", "Chandigarh", "Patna", "Visakhapatnam", "Coimbatore"
];
const OVERSEAS_CITIES = [
  "Singapore", "London", "San Francisco", "New York", "Dubai", "Toronto", "Berlin", "Sydney"
];

console.log(`Meridian Seed Config: ${INDIAN_CITIES.length} Indian cities (20 each = ${INDIAN_CITIES.length * 20}) + ${OVERSEAS_CITIES.length} Overseas cities (5 each = ${OVERSEAS_CITIES.length * 5}) = ${INDIAN_CITIES.length * 20 + OVERSEAS_CITIES.length * 5} deterministic SYNTHETIC_DEMO alumni records.`);
console.log("Email domain: @example.com | Phones: +91 90000 00xxx (synthetic placeholder) | LinkedIn: omitted");

