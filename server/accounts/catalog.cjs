// The hosted Pages builder uses Wrangler 3, which cannot parse JSON import attributes.
// This data-only bridge also works in Node tests without changing the generated catalog.
module.exports = require('./ids.json');
