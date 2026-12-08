const NodeCache = require("node-cache");

// Shared in-memory cache instance (default TTL: 60 seconds).
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

const DOCTORS_CACHE_KEY = "doctors:all";
const DOCTORS_CACHE_TTL = 60;

module.exports = {
  cache,
  DOCTORS_CACHE_KEY,
  DOCTORS_CACHE_TTL,
};
