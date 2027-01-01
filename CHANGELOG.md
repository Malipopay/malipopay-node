# Changelog

## 1.2.0 (not released yet)

### Changed

- **A payment is now sent once.** Before, when Malipopay answered with an error or too late, the SDK sent the same payment up to two more times by itself. Each time could make another payment and put another prompt on the customer's phone. Now every call that creates, sends or changes something is sent once. Lists, searches and status checks are still repeated.
- `retries` no longer applies to payments; nothing to remove from your code. It sets how often a read is repeated, and nothing else. Our old examples showed it on clients that take payments, where every repeat could be a second payment.
- When a payment call gets no answer, the error now says that the payment may exist and that you should check its status by reference before trying again. The error is still a `ConnectionError`.

- **A payment waits 65 seconds for an answer, and a read 30.** Our server gives up after 60 seconds, so 30 was too short to hear what happened to a payment. A `timeout` you set yourself still applies to every call.

### Fixed

- **The invoice, customer and product types have the names the server reads**, such as `unit_price` instead of `unitPrice`. The server refuses or ignores the old names. `RecordPaymentParams` takes `invoice_no` or `invoice_id`. `PaymentMethodDetails.type` is the exact method, such as `MPESA_TZ_PUSH`, and `payNow` needs the `customer` who pays.
- **Webhooks: the event's name is in `event`, and every field is at the top level.** The types and the guide described a message that Malipopay never sent, with the name in `type`, the details in `data`, and names such as `payment.completed`. Code written from that guide never saw a payment. Use `event.event`, `event.reference`, `event.amount` and `event.status`. The names are `payment.confirmed`, `payment.failed`, `payment.refunded`, `payout.approved`, `payout.confirmed`, `payout.failed` and a few more in the [guide](docs/webhooks.md#event-types). An event this version does not know is handed to you too. The signature check has not changed.
- `webhookMiddleware` works after `express.raw()`. Our own README showed them together, and the request then never got an answer.
- **The SMS calls work.** They went to an address the server does not have, so every one of them failed.
- **Date filters work.** Lists and searches sent `from` and `to`, which the server ignored, so a list for one month held every month, and totals made from it were wrong. They now send `dateFrom` and `dateTo`. You can use either name.
- **`page` works.** The server starts a list at a row number and does not look at `page`, so page 2 was page 1 again. The SDK now works out the row.
- **The types match what the calls return.** They said `{ success, data }`, but a call hands you the payment itself, so `payment.reference` from our own guide did not compile. Nothing changes when your code runs. If you wrote `payment.data` to satisfy the types, TypeScript now refuses it: use `payment`. Lists and searches give a page, with the payments in `docs`.
- **The payment statuses are the real ones.** A paid payment is `SUCCESSFUL` or `PAID`. The types and guides said `COMPLETED`, which no payment ever has, so a check for it never saw a paid payment. Look for `COMPLETED` in your code.
- `require("malipopay")` works. In 1.1.0 it failed with "Cannot find module", because the package pointed to a file it did not contain. `import` worked and still does.
- TypeScript finds the types with `require` as well as with `import`.
- `transactions.tariffs` takes the amount, provider, category and network that the server asks for. Without them it always failed.

### Added

- `payments.search` accepts `customerReference` in its TypeScript types, so you can look a payment up by your own reference.

### Removed from the types

- `query` on `payments.search`, and `status`, `type`, `from` and `to` on `transactions.search`. The server never read them. Search payments by `reference`, `customerReference`, `phone` or `fullName`, and use `transactions.paginate` to filter transactions.

### Not working yet

- `account.searchTransactions` and `account.searchReconciliation`. For one payment, use `account.getReconciliation`.

### Guides

- **Invoices: the guides and examples now use the names the server reads.** They said `unitPrice`, `dueDate`, `taxRate`, a customer id and `invoiceId`. The server does not read those, so it refuses an invoice made from the old guide. Use `unit_price`, `tax_code`, `due_date` and a `customer` with a phone number, and `invoice_no` to record a payment. Look for the old names in your code.
- **Calls that an API key cannot make yet are marked.** Sending money out, approvals, lists of customers and transactions, and a few more need a dashboard sign-in. The server answers a key with an error. They are listed in the [README](README.md#calls-that-need-a-dashboard-sign-in) and in each call's own comment.
- Fields that the server does not read are gone from the payment examples, such as `provider`, `currency` and `callbackUrl`. The network comes from the phone number, and the webhook address from your dashboard.
- **Check the status and the amount before you hand over anything.** `payment.confirmed` also comes when only part of the amount has arrived. Every example now does both checks, and compares with the price in your own records. Look for this in your code.
- The webhook guide says which header carries which signature while you change the webhook secret.
- The advice to use more retries for payments, and the examples that collected in a loop, are gone. They are replaced by how to look a payment up first.

## 1.1.0 (15 April 2026)

- The brand is spelled Malipopay everywhere. The old `MaliPoPay` names still work.

## 1.0.0 (13 April 2026)

- First release.
