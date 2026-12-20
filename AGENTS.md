<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Bind custom school sessions to a server-issued HttpOnly device cookie and validate that binding on every request; local profile lists never authorize access.
- Register the generated app-shell worker only through the PWA guard module on published, non-preview origins; cache navigations network-first and never cache private server-function responses.
- Keep saved profile and learning-resource data in browser-local storage by verified profile identity; never include session credentials in offline exports or public caches.
- Normalize only the school-class suffix for KYC comparisons using shared portal rules; keep the other five identity checks intact to avoid authorizing different students.
- Store payment retry drafts in private IndexedDB by verified student ID without credentials; submit with a unique retry reference before optional OCR so interruption never duplicates a ledger entry.
- Approved payment records are permanent; delete their screenshot from private storage and expose printable receipts only through the student's protected fee read.
- Enforce exam eligibility, windows, attempt timing, language, scoring, and ranking in server functions so client state cannot grant exam access or alter results.
