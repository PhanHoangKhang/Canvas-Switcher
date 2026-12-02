
interface TermsPageProps {
  isGate: boolean;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  onAgree: () => void;
  onClose: () => void;
}

export default function TermsPage({
  isGate,
  checked,
  onCheckedChange,
  onAgree,
  onClose,
}: TermsPageProps) {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-8 pt-24">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold">
          Terms of Use &amp; Privacy
        </h1>
        <p className="mt-1 text-sm text-text-primary">
          Last updated: 1 December 2026
        </p>
      </div>

      {isGate && (
        <p className="mb-5 rounded-md border border-accent/30 bg-surface p-4 text-sm leading-6 text-text-primary">
          Here are a few things to know before using Canvas Switcher.
        </p>
      )}

      <div className="space-y-5 rounded-lg border border-border bg-surface p-5 text-sm leading-6 text-text-primary">
        <section>
          <h2 className="mb-1 font-extrabold">
            1. What it does
          </h2>
          <p>
            Canvas Switcher makes it easier to access your
            courses, assignments, modules and announcements.
          </p>
        </section>

        <section>
          <h2 className="mb-1 font-extrabold">
            2. Your information
          </h2>
          <p>
            The extension uses your existing Canvas login.
            It never asks for or collects your Canvas password.
          </p>
        </section>

        <section>
          <h2 className="mb-1 font-extrabold">
            3. Your privacy
          </h2>
          <p>
            Course information is temporarily stored in your
            browser. It is not sent to the developer or shared
            with third parties. No ads or tracking are used.
          </p>
        </section>

        <section>
          <h2 className="mb-1 font-extrabold">
            4. Use responsibly
          </h2>
          <p>
            Please follow your institution's rules and Canvas
            terms. Canvas Switcher is an independent project
            and is not officially affiliated with RMIT or Instructure.
          </p>
        </section>

        <p className="border-t border-border pt-4 text-xs text-text-primary">
          Questions? Contact us through{" "}
          <a
            className="font-bold text-accent underline"
            href="https://github.com/PhanHoangKhang/Canvas-Switcher/issues"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          .
        </p>
      </div>

      {isGate ? (
        <div className="mt-5">
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-5 text-text-primary">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-accent"
              checked={checked}
              onChange={(event) =>
                onCheckedChange(event.target.checked)
              }
            />
            <span>
              I have read and agree to the Terms of Use &amp; Privacy.
            </span>
          </label>

          <button
            type="button"
            disabled={!checked}
            onClick={onAgree}
            className="mt-4 w-full rounded-lg bg-accent px-4 py-3 font-extrabold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            Agree and continue
          </button>
        </div>
      ) : (
        <div className="mt-6">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg bg-accent px-4 py-3 text-sm font-bold text-white transition hover:bg-accent-hover"
          >
            Back to app
          </button>
        </div>
      )}
    </main>
  );
}
