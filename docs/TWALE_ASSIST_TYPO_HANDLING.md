# Twale Assist typo handling

The request matcher normalizes case, punctuation and spacing before comparing a question with knowledge-base phrases.

It also recognises common brand misspellings such as Twally, Twali, Twaleh, Twaly and Twael. A conservative one-edit spelling correction is applied only when there is one clear match in the curated logistics vocabulary. Adjacent character transpositions are treated as one typo, which helps with errors such as “shipement”.

This is intentionally not a full grammar corrector or a generative language model. It does not rewrite the user's message, and it avoids changing short or ambiguous words. Unknown questions fall through to the assistant's clarification response.
