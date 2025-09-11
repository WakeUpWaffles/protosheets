// Import all your game-specific parsers
import fiveE from './parsers/5e';
import Rapture from './parsers/Rapture';


// Map game types to their corresponding parser module
const parserMap = {
  '5e': fiveE,
  '5u': Rapture
};

/**
 * Get the parser by type. You can add fallback logic here if needed.
 * @param {string} type - Game type string like '5e', 'pf2e', etc.
 * @returns {object} Parser module with format, validate, applyChange, etc.
 */
export default function getParser(type) {
  return parserMap[type] || null;
}