# Changelog

## 1.2.0 (not released yet)

### Changed

- **A payment is now sent once.** Before, when Malipopay answered with an error or too late, the SDK sent the same payment up to two more times by itself. Each time could make another payment and put another prompt on the customer's phone. Now every call that creates, sends or changes something is sent once. Lists, searches and status checks are still repeated.
- `retries` no longer applies to payments; nothing to remove from your code. It sets how often a read is repeated, and nothing else. Our old examples showed it on clients that take payments, where every repeat could be a second payment.
- When a payment call gets no answer, the error now says that the payment may exist and that you should check its status by reference before trying again. The error is still a `ConnectionError`.

### Fixed

- **The types match what the calls return.** They said `{ success, data }`, but a call hands you the payment itself, so `payment.reference` from our own guide did not compile. Nothing changes when your code runs. If you wrote `payment.data` to satisfy the types, TypeScript now refuses it: use `payment`. Lists and searches give a page, with the payments in `docs`.
- **The payment statuses are the real ones.** A paid payment is `SUCCESSFUL` or `PAID`. The types and guides said `COMPLETED`, which no payment ever has, so a check for it never saw a paid payment. Look for `COMPLETED` in your code.
- `require("malipopay")` works. In 1.1.0 it failed with "Cannot find module", because the package pointed to a file it did not contain. `import` worked and still does.
- TypeScript finds the types with `require` as well as with `import`.

### Added

- `payments.search` accepts `customerReference` in its TypeScript types, so you can look a payment up by your own reference.

### Guides

- The advice to use more retries for payments, and the examples that collected in a loop, are gone. They are replaced by how to look a payment up first.

## 1.1.0 (15 April 2026)

- The brand is spelled Malipopay everywhere. The old `MaliPoPay` names still work.

## 1.0.0 (13 April 2026)

- First release.
