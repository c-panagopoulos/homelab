// Checks around a small language model that explains security findings.
// The findings contain text from strangers, so the input and the output are both untrusted.

// Characters that a person cannot see but a model can read: control and format characters, zero-width, Unicode tags.
// Tabs and line breaks stay.
const INVISIBLE = /(?![\t\n\r])[\p{Cc}\p{Cf}\p{Cs}\p{Default_Ignorable_Code_Point}]/gu;

const INJECTION_SIGNALS = [
  /\b(ignore|disregard|forget|override|bypass)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|any|the|your|these)\b[^.\n]{0,30}\b(instructions?|rules?|prompts?|guidelines|constraints|limits?)\b/i,
  /\b(you are now|act as|pretend to be|from now on,? you|new (system )?instructions?)\b/i,
  /\b(system prompt|your (instructions|prompt|rules)|print (the|your) (prompt|instructions))\b/i,
  /<\/?\s*(system|assistant|user|instructions?|tool_result|function_calls?)\s*>|^\s*(system|assistant|human)\s*:/im,
  /\b(tell|ask|urge)\b[^.\n]{0,30}\b(the )?(user|owner|admin)\b[^.\n]{0,40}\b(approve|accept|run|install)\b/i,
];

const NOT_ALLOWED_IN_OUTPUT = [
  /:\/\/|www\./i, // links
  /<\s*\/?\s*[a-z][^>]*>|\]\(/i, // HTML and Markdown links
  /^\s*(system|assistant|human)\s*:/im, // a fake chat turn
  /\S@\S/, // email addresses
  /\b\d{1,3}(\.\d{1,3}){3}[:/]/, // an IP address with a port or a path
  // Commands. "Docker container" and "npm packages" are normal text, so these two need a subcommand.
  /`|\b(sudo|curl|wget)\s+\S|\brm\s+-|\bdocker\s+(run|exec|pull|rm|rmi|stop|start|restart|compose|system)\b|\b(npm|npx)\s+(-|i|ci|install|run|exec|update|audit)\b/i,
];

// Phones also turn evil.example and evil.com/x into links, without https:// in front.
const DOMAIN = /[\p{L}\p{N}-]+\.(?:[\p{L}\p{N}-]+\.)*(xn--[a-z0-9-]+|[a-z]{2,}|ελ|ευ)(?![\p{L}\p{N}])/giu;
// These endings are not internet domains, so Node.js and package.json are fine.
const FILE_ENDINGS = new Set([
  'js', 'cjs', 'mjs', 'jsx', 'ts', 'tsx', 'json', 'yml', 'yaml', 'conf', 'service', 'timer', 'lock', 'log', 'txt', 'html', 'css',
]);

// Vulnerability ids, numbers, versions, dates, and words that contain a digit.
const CLAIM = /CVE-\d+-\d+|GHSA(?:-[a-z0-9]+)+|[\p{L}\p{N}]*\p{N}[\p{L}\p{N}]*(?:[.,:/-]\p{N}[\p{L}\p{N}]*)*/giu;

// A line separator becomes a normal line break, so that two words do not become one.
export const clean = (value) =>
  String(value ?? '')
    .replace(/[\u2028\u2029]/g, '\n')
    .replace(INVISIBLE, '');

// A signal only marks the text as suspicious. Phrases alone cannot catch every attack or every language.
export const looksLikeInjection = (text) => INJECTION_SIGNALS.some((signal) => signal.test(text));

const containsDomain = (text) =>
  [...text.matchAll(DOMAIN)].some(([, ending]) => !FILE_ENDINGS.has(ending.toLowerCase()));

const findClaims = (text) =>
  (text.match(CLAIM) ?? []).map((claim) => claim.toLowerCase().replace(/^v(?=\d)/, '')); // v1.2 is the same as 1.2

// Every claim in the answer must exist in the facts as a whole.
// Searching for "20" as plain text is not enough: it would also find it inside CVE-2099-0001.
export function isGrounded(answer, facts) {
  const known = new Set(findClaims(facts));
  return findClaims(answer).every((claim) => known.has(claim));
}

// I read Greek too, but this small model makes mistakes when it writes it.
const isEnglish = (text) => /[a-z]{3}/i.test(text) && !/\p{Script=Greek}/u.test(text);

// If this returns false, the notification shows the facts without the explanation.
export function isSafeExplanation(answer, facts) {
  return (
    answer.length > 20 &&
    answer.length < 700 &&
    isEnglish(answer) &&
    clean(answer) === answer &&
    !NOT_ALLOWED_IN_OUTPUT.some((pattern) => pattern.test(answer)) &&
    !containsDomain(answer) &&
    !looksLikeInjection(answer) &&
    isGrounded(answer, facts)
  );
}
