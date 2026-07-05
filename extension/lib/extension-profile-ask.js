const PROFILE_FIELDS = [
  { key: 'firstName', terms: ['first name', 'firstname', 'given name', 'fname'] },
  { key: 'middleName', terms: ['middle name', 'middlename', 'middle initial'] },
  { key: 'lastName', terms: ['last name', 'lastname', 'surname', 'family name', 'lname'] },
  { key: 'email', terms: ['email address', 'e-mail address', 'email', 'e-mail', 'e mail'] },
  { key: 'phoneNumber', terms: ['phone number', 'mobile number', 'cell phone', 'telephone', 'phone', 'mobile', 'cell'] },
  { key: 'linkedin', terms: ['linkedin profile', 'linkedin url', 'linkedin', 'linked in'] },
  { key: 'github', terms: ['github profile', 'github url', 'github', 'git hub'] },
  { key: 'universityName', terms: ['university name', 'university', 'college name', 'college', 'school name', 'school'] },
  { key: 'address', terms: ['street address', 'home address', 'mailing address', 'address line', 'address'] },
  { key: 'city', terms: ['city', 'town'] },
  { key: 'state', terms: ['state', 'province', 'region'] },
  { key: 'postcode', terms: ['postal code', 'postcode', 'zip code', 'zipcode', 'zip'] },
  { key: 'country', terms: ['country', 'nation'] },
  { key: 'currentCompany', terms: ['current company', 'current employer', 'present employer', 'employer name'] },
];

const FULL_NAME_TERMS = ['full name', 'legal name', 'complete name', 'your name'];

function normalizeQuestion(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^\w\s@.+-/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripQuestionPhrases(value) {
  return value
    .replace(/^(what is|what s|whats|what's|enter|provide|please enter|please provide|type|input)\s+(your|my|the)\s+/i, '')
    .replace(/^(what is|what s|whats|what's|enter|provide|please enter|please provide|type|input)\s+/i, '')
    .replace(/^(your|my|the)\s+/i, '')
    .replace(/\?+$/, '')
    .trim();
}

function matchesTerm(normalized, stripped, term) {
  const normalizedTerm = normalizeQuestion(term);
  return (
    stripped === normalizedTerm
    || normalized === normalizedTerm
    || stripped.includes(normalizedTerm)
    || normalized.includes(normalizedTerm)
  );
}

export function resolveExtensionProfileField(question) {
  const normalized = normalizeQuestion(question);
  const stripped = stripQuestionPhrases(normalized);
  if (!stripped) return null;

  if (FULL_NAME_TERMS.some((term) => matchesTerm(normalized, stripped, term))) {
    return '__fullName__';
  }

  if (stripped === 'name') {
    return '__fullName__';
  }

  let bestKey = null;
  let bestLength = 0;

  for (const field of PROFILE_FIELDS) {
    const terms = [...field.terms].sort((a, b) => b.length - a.length);
    for (const term of terms) {
      if (!matchesTerm(normalized, stripped, term)) continue;
      if (term.length > bestLength) {
        bestLength = term.length;
        bestKey = field.key;
      }
      break;
    }
  }

  return bestKey;
}

export function isExtensionProfileQuestion(question) {
  return Boolean(resolveExtensionProfileField(question));
}

function readProfileValue(profile, fieldKey) {
  if (fieldKey === '__fullName__') {
    return [profile.firstName, profile.middleName, profile.lastName]
      .map((part) => String(part || '').trim())
      .filter(Boolean)
      .join(' ');
  }

  return String(profile[fieldKey] || '').trim();
}

export function answerExtensionProfileQuestion(question, profile) {
  const fieldKey = resolveExtensionProfileField(question);
  if (!fieldKey) return null;

  const value = readProfileValue(profile, fieldKey);
  return value || 'Not set in extension profile.';
}
