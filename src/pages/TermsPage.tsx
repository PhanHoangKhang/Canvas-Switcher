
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
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">
            Terms of Use &amp; Privacy
          </h1>
          <p className="mt-1 text-sm text-text-primary">
            Last updated: 1 December 2026
          </p>
        </div>

        {!isGate && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-3 py-2 text-sm font-bold text-text-primary hover:bg-surface-hover"
          >
            Back to app
          </button>
        )}
      </div>

      {isGate && (
        <p className="mb-5 rounded-lg border border-accent/30 bg-surface p-4 text-sm leading-6 text-text-primary">
          A quick overview of how Canvas Switcher works
          and how it handles your information.
        </p>
      )}

      <div className="space-y-6 rounded-lg border border-border bg-surface p-5 text-sm leading-6 text-text-primary">
        <section>
          <h2 className="mb-2 font-extrabold">
            1. What Canvas Switcher does
          </h2>
          <p>
            Canvas Switcher helps you access your Canvas courses,
            assignments, modules and announcements more quickly.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-extrabold">
            2. Your Canvas information
          </h2>
          <p>
            The extension uses your existing Canvas login to
            display course information. Your Canvas password
            is never requested or collected.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-extrabold">
            3. Your data stays with you
          </h2>
          <p>
            Your course information is handled within the
            extension and temporarily saved in your browser
            session to make it easier to pick up where you left
            off. It is not sent to the developer or shared
            with third parties.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-extrabold">
            4. Permissions
          </h2>
          <p>
            Canvas Switcher only uses browser permissions
            needed to access Canvas, display the side panel
            and navigate between course pages.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-extrabold">
            5. No tracking
          </h2>
          <p>
            Canvas Switcher does not use ads, analytics
            or tracking tools.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-extrabold">
            6. Using the extension
          </h2>
          <p>
            Please use Canvas Switcher responsibly and follow
            your institution's rules and Canvas terms.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-extrabold">
            7. Independent project
          </h2>
          <p>
            Canvas Switcher is an independent project and is
            not officially affiliated with or endorsed by
            Instructure or any educational institution.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-extrabold">
            8. Questions or concerns
          </h2>
          <p>
            If you have any questions about the extension,
            you can reach out through the{" "}
            <a
              className="font-bold text-accent underline"
              href="https://github.com/PhanHoangKhang/Canvas-Switcher/issues"
              target="_blank"
              rel="noreferrer"
            >
              GitHub issue tracker
            </a>
            .
          </p>
        </section>
      </div>

      {isGate && (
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
      )}
    </main>
  );
}
