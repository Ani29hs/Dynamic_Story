/**
 * Strips Mongo internal _id and __v fields from .lean() query documents
 * to keep JSON payloads identical to Mongoose toJSON transforms.
 */
function stripMongoMeta(doc) {
  if (!doc) return doc;
  if (Array.isArray(doc)) {
    return doc.map((item) => {
      if (!item || typeof item !== "object") return item;
      const { _id, __v, ...rest } = item;
      return rest;
    });
  }
  if (typeof doc === "object") {
    const { _id, __v, ...rest } = doc;
    return rest;
  }
  return doc;
}

module.exports = { stripMongoMeta };
