// A field people never see, for bots that fill in every field they find: the
// server refuses a form where it isn't empty (backend/src/utils/spamChecks.js).
// Its name is one no browser fills in by itself, or real people would be
// refused too.
export default function Honeypot({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <input
      type="text"
      name="leaveEmpty"
      className="form-honeypot"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
    />
  );
}
