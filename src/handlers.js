const crypto = require('node:crypto');
const storage = require('./storage');
const { validateContact } = require('./validate');
const { HttpError, sendJson, sendNoContent, parseBody } = require('./utils');

const RESOURCE_PATH = '/api/contacts';

const API_INFO = {
  fullName: 'Abylay Opayev',
  group: 'SE-2534',
  variant: 8,
  resource: 'contacts',
  endpoints: [
    { method: 'GET', path: '/', description: 'API info' },
    { method: 'GET', path: RESOURCE_PATH, description: 'List contacts, optional filter ?group=<value>' },
    { method: 'GET', path: `${RESOURCE_PATH}/:id`, description: 'Get one contact' },
    { method: 'POST', path: RESOURCE_PATH, description: 'Create a contact' },
    { method: 'PUT', path: `${RESOURCE_PATH}/:id`, description: 'Replace a contact' },
    { method: 'PATCH', path: `${RESOURCE_PATH}/:id`, description: 'Update only the fields sent' },
    { method: 'DELETE', path: `${RESOURCE_PATH}/:id`, description: 'Delete a contact' },
  ],
};

function findIndexOrFail(records, id) {
  const index = records.findIndex((contact) => contact.id === id);
  if (index === -1) {
    throw new HttpError(404, `Contact with id "${id}" not found`);
  }
  return index;
}

async function ensureContactExists(id) {
  findIndexOrFail(await storage.readAll(), id);
}

async function readValidBody(req, options) {
  const body = await parseBody(req);
  const { errors, value } = validateContact(body, options);
  if (errors.length > 0) {
    throw new HttpError(400, 'Validation failed', { details: errors });
  }
  return value;
}

async function getInfo(req, res) {
  sendJson(res, 200, { data: API_INFO });
}

async function listContacts(req, res, { query }) {
  const contacts = await storage.readAll();
  const group = query.get('group');

  const result =
    group === null
      ? contacts
      : contacts.filter(
          (contact) =>
            typeof contact.group === 'string' && contact.group.toLowerCase() === group.toLowerCase(),
        );

  sendJson(res, 200, { count: result.length, data: result });
}

async function getContact(req, res, { params }) {
  const contacts = await storage.readAll();
  const contact = contacts[findIndexOrFail(contacts, params.id)];
  sendJson(res, 200, { data: contact });
}

async function createContact(req, res) {
  const fields = await readValidBody(req);
  const now = new Date().toISOString();
  const contact = { id: crypto.randomUUID(), ...fields, createdAt: now, updatedAt: now };

  await storage.update((contacts) => {
    contacts.push(contact);
  });

  sendJson(res, 201, { data: contact }, { Location: `${RESOURCE_PATH}/${contact.id}` });
}

async function replaceContact(req, res, { params }) {
  await ensureContactExists(params.id);
  const fields = await readValidBody(req);

  const contact = await storage.update((contacts) => {
    const index = findIndexOrFail(contacts, params.id);
    const { id, createdAt } = contacts[index];
    contacts[index] = { id, ...fields, createdAt, updatedAt: new Date().toISOString() };
    return contacts[index];
  });

  sendJson(res, 200, { data: contact });
}

async function updateContact(req, res, { params }) {
  await ensureContactExists(params.id);
  const fields = await readValidBody(req, { partial: true });

  const contact = await storage.update((contacts) => {
    const index = findIndexOrFail(contacts, params.id);
    contacts[index] = { ...contacts[index], ...fields, updatedAt: new Date().toISOString() };
    return contacts[index];
  });

  sendJson(res, 200, { data: contact });
}

async function deleteContact(req, res, { params }) {
  await storage.update((contacts) => {
    contacts.splice(findIndexOrFail(contacts, params.id), 1);
  });

  sendNoContent(res);
}

module.exports = {
  getInfo,
  listContacts,
  getContact,
  createContact,
  replaceContact,
  updateContact,
  deleteContact,
};
