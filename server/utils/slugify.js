/**
 * Convert arbitrary text into a clean, URL-safe lowercase slug.
 *
 * @param {string} text
 * @returns {string}
 */
export const slugify = (text) => {
  if (!text || typeof text !== 'string') {
    return '';
  }

  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

/**
 * Generate a unique slug for a Mongoose model by appending an incremental suffix if needed.
 *
 * @param {import('mongoose').Model} Model
 * @param {string} sourceText
 * @param {string|import('mongoose').Types.ObjectId|null} [excludeId=null]
 * @returns {Promise<string>}
 */
export const generateUniqueSlug = async (Model, sourceText, excludeId = null) => {
  const baseSlug = slugify(sourceText) || 'item';
  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const query = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const existing = await Model.exists(query);
    if (!existing) {
      return candidate;
    }

    counter += 1;
    candidate = `${baseSlug}-${counter}`;
  }
};

export default slugify;
