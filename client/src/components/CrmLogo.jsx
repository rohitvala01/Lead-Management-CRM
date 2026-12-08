export default function CrmLogo({ className = "h-10 w-10 rounded-xl" }) {
  return (
    <img
      src="/brand-logo.png"
      alt="UniversalCRM Logo"
      className={`${className} shrink-0 object-cover ring-1 ring-white/15`}
    />
  );
}
