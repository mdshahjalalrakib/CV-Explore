const Job = require('../models/Job');
const Template = require('../models/Template');
const Expert = require('../models/Expert');
const data = require('./data');

/** Inserts sample jobs, templates and experts. With fresh=true existing ones are replaced. */
async function seedAll({ fresh = false } = {}) {
  if (fresh) await Promise.all([Job.deleteMany({}), Template.deleteMany({}), Expert.deleteMany({})]);
  const out = {};
  if (!(await Job.estimatedDocumentCount())) out.jobs = (await Job.insertMany(data.jobs)).length;
  if (!(await Template.estimatedDocumentCount())) out.templates = (await Template.insertMany(data.templates.map((t, i) => ({ ...t, order: i })))).length;
  if (!(await Expert.estimatedDocumentCount())) out.experts = (await Expert.insertMany(data.experts)).length;
  return out;
}

module.exports = seedAll;
