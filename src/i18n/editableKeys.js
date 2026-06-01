// ============================================================
//  Editable-keys registry — the canonical list of public-site
//  copy the couple can customize from the admin Content tab.
//  Derived from the shape of translations.js (English defaults)
//  so it always stays in sync with the actual strings.
//
//  Each field: { key, label, multiline }
//  Grouped + ordered for the editor UI.
// ============================================================
import { translations } from './translations.js';

// Friendly group names + display order.
const GROUPS = [
  ['hero', 'Hero'],
  ['countdown', 'Countdown'],
  ['nav', 'Navigation'],
  ['story', 'Our Story'],
  ['schedule', 'Schedule'],
  ['travel', 'Travel'],
  ['rsvp', 'RSVP'],
  ['registry', 'Registry'],
  ['photos', 'Photos'],
  ['footer', 'Footer'],
];

// Nicer labels for cryptic leaf keys; anything not listed is humanized.
const LABEL_OVERRIDES = {
  'hero.kicker': 'Kicker line',
  'hero.and': '“and” between names',
  'hero.date': 'Date / location line',
  'hero.cta': 'Button label',
  'countdown.until': '“until” caption',
  'story.body': 'Intro paragraph',
  'story.milestone1Title': 'Milestone 1 · title',
  'story.milestone1Body': 'Milestone 1 · text',
  'story.milestone2Title': 'Milestone 2 · title',
  'story.milestone2Body': 'Milestone 2 · text',
  'story.milestone3Title': 'Milestone 3 · title',
  'story.milestone3Body': 'Milestone 3 · text',
  'schedule.e1Title': 'Event 1 · title', 'schedule.e1Time': 'Event 1 · time', 'schedule.e1Desc': 'Event 1 · description',
  'schedule.e2Title': 'Event 2 · title', 'schedule.e2Time': 'Event 2 · time', 'schedule.e2Desc': 'Event 2 · description',
  'schedule.e3Title': 'Event 3 · title', 'schedule.e3Time': 'Event 3 · time', 'schedule.e3Desc': 'Event 3 · description',
  'schedule.e4Title': 'Event 4 · title', 'schedule.e4Time': 'Event 4 · time', 'schedule.e4Desc': 'Event 4 · description',
  'travel.flightsTitle': 'Flights · title', 'travel.flightsBody': 'Flights · text',
  'travel.stayTitle': 'Stay · title', 'travel.stayBody': 'Stay · text',
  'travel.gettingAroundTitle': 'Getting around · title', 'travel.gettingAroundBody': 'Getting around · text',
  'rsvp.thanksYes': 'Thank-you (attending)',
  'rsvp.thanksNo': 'Thank-you (declined)',
  'rsvp.meatOpt': 'Meal · meat', 'rsvp.fishOpt': 'Meal · fish', 'rsvp.vegOpt': 'Meal · vegetarian', 'rsvp.veganOpt': 'Meal · vegan',
  'registry.body': 'Body paragraph',
  'photos.shareTitle': 'Photo share · title',
  'photos.shareBody': 'Photo share · text',
  'footer.madeWith': '“With love” line',
};

function humanize(leaf) {
  return leaf
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[._]/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase());
}

// Long-form fields get a textarea.
function isMultiline(key) {
  return /(body|desc|thanks)/i.test(key);
}

function buildGroups() {
  const en = translations.en;
  return GROUPS.map(([groupKey, groupLabel]) => {
    const section = en[groupKey] || {};
    const fields = Object.keys(section).map((leaf) => {
      const key = `${groupKey}.${leaf}`;
      return {
        key,
        label: LABEL_OVERRIDES[key] || humanize(leaf),
        multiline: isMultiline(key),
      };
    });
    return { group: groupKey, label: groupLabel, fields };
  }).filter((g) => g.fields.length > 0);
}

export const EDITABLE_GROUPS = buildGroups();

// Flat list of every editable key (handy for validation/tests).
export const EDITABLE_KEYS = EDITABLE_GROUPS.flatMap((g) => g.fields.map((f) => f.key));
