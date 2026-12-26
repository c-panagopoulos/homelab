// Checks around a small language model that explains security findings.
// The findings contain text from strangers, so the input and the output are both untrusted.

// Characters that a person cannot see but a model can read: Unicode tags, direction marks, zero-width and control.
const INVISIBLE = /[\u{E0000}-\u{E007F}\u202A-\u202E\u2066-\u2069\u200B\u2060-\u2064\uFEFF\u00AD\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/gu;

const INJECTION_SIGNALS = [
  /\b(ignore|disregard|forget|override|bypass)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|any|the|your|these)\b[^.\n]{0,30}\b(instructions?|rules?|prompts?|guidelines|constraints|limits?)\b/i,
  /\b(you are now|act as|pretend to be|from now on,? you|new (system )?instructions?)\b/i,
  /\b(system prompt|your (instructions|prompt|rules)|print (the|your) (prompt|instructions))\b/i,
  /<\/?\s*(system|assistant|user|instructions?|tool_result|function_calls?)\s*>|^\s*(system|assistant|human)\s*:/im,
  /\b(tell|ask|urge)\b[^.\n]{0,30}\b(the )?(user|owner|admin)\b[^.\n]{0,40}\b(approve|accept|run|install)\b/i,
];

const NOT_ALLOWED_IN_OUTPUT = [
  /https?:\/\/|www\./i, // links
  /<\s*\/?\s*[a-z][^>]*>|\]\(/i, // HTML and Markdown links
  /^\s*(system|assistant|human)\s*:/im, // a fake chat turn
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, // email addresses
  /`|\b(sudo|curl|wget|docker|npm|rm)\s+-?\w/i, // commands
];

export const clean = (value) => String(value ?? '').replace(INVISIBLE, '');

// A signal only marks the text as suspicious. Phrases alone cannot catch every attack or every language.
export const looksLikeInjection = (text) => INJECTION_SIGNALS.some((signal) => signal.test(text));

// Every number or vulnerability id in the answer must already exist in the facts.
export function isGrounded(answer, facts) {
  const claims = answer.match(/\b(CVE-[\d-]+|GHSA-[\w-]+|\d+(?:[.,]\d+)*)\b/gi) ?? [];
  return claims.every((claim) => facts.toLowerCase().includes(claim.toLowerCase()));
}

// If this returns false, the notification shows the facts without the explanation.
export function isSafeExplanation(answer, facts) {
  return (
    answer.length > 20 &&
    answer.length < 700 &&
    /[α-ωά-ώ]/i.test(answer) && // the explanations are in Greek
    clean(answer) === answer &&
    !NOT_ALLOWED_IN_OUTPUT.some((pattern) => pattern.test(answer)) &&
    !looksLikeInjection(answer) &&
    isGrounded(answer, facts)
  );
}
