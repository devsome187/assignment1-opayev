const GROUPS = ['family', 'friends', 'work'];
const FIELDS = ['name', 'email', 'phone', 'group'];
const REQUIRED_FIELDS = ['name', 'email'];

const rules = {
  name: (value) =>
    typeof value === 'string' && value.trim() !== '' ? null : 'name must be a non-empty string',
  email: (value) => {
    if (typeof value !== 'string') return 'email must be a string';
    if (!value.includes('@')) return 'email must contain "@"';
    return null;
  },
  phone: (value) => (typeof value === 'string' ? null : 'phone must be a string'),
  group: (value) => (GROUPS.includes(value) ? null : `group must be one of: ${GROUPS.join(', ')}`),
};

// Checks the contact fields of a request body.
// partial = false (POST, PUT): every field is checked and required fields must be present.
// partial = true (PATCH): only the fields that were sent are checked.
// Returns all problems found and a clean object with only the allowed fields.
function validateContact(body, { partial = false } = {}) {
  const errors = [];
  const value = {};

  for (const field of FIELDS) {
    if (!Object.hasOwn(body, field)) {
      if (!partial && REQUIRED_FIELDS.includes(field)) {
        errors.push(`${field} is required`);
      }
      continue;
    }

    const error = rules[field](body[field]);
    if (error) {
      errors.push(error);
    } else {
      value[field] = body[field].trim();
    }
  }

  if (partial && errors.length === 0 && Object.keys(value).length === 0) {
    errors.push(`body must contain at least one of: ${FIELDS.join(', ')}`);
  }

  return { errors, value };
}

module.exports = { validateContact };
