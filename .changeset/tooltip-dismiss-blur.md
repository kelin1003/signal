---
"@signal/ui": patch
---

Stop `bindTooltip` from scheduling a delayed hide or rewriting the `hidden` attribute when a tooltip is already closed, preventing late attribute mutations after focus moves to another control.
