// "Wood Cutting", "wood_cutting " and "wood-cutting" all become "wood-cutting"
const slug = (s) =>
  String(s ?? '').trim().toLowerCase()
    .replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-').replace(/^-|-$/g, '');
const slugList = (arr) => [...new Set((Array.isArray(arr) ? arr : []).map(slug).filter(Boolean))];
module.exports = { slug, slugList };
