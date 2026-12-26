# LLM guard

The checks around the local model that explains security findings. They come from my [Campaign Budget Agent](https://github.com/c-panagopoulos/campaign-budget-agent) and run inside n8n. This is the same logic as a small module, with clearer names.

```js
const facts = JSON.stringify(finding);
const suspicious = looksLikeInjection(clean(finding.description));

const answer = await askModel(clean(facts));
const explanation = isSafeExplanation(answer, facts) ? answer : null;
```

It has no dependencies. With a recent Node.js:

```bash
npm test
```

**What it does not do:** it does not prove that an explanation is correct. It limits what a wrong one can contain. For example, it checks "20 problems" but not "twenty problems", because it compares only digits and ids. The real protection is that the model has no tools and that the facts are always shown next to its text.
