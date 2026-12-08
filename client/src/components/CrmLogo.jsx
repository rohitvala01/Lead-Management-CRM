export default function CrmLogo({
  className = "h-11",
  light = false,
  autoDark = false,
}) {
  return (
    <img
      src="/logo.png"
      alt="ZOKEP — Capture. Convert. Close"
      className={`${className} w-auto object-contain shrink-0 ${
        light ? "brightness-0 invert" : autoDark ? "crm-logo-auto" : ""
      }`}
    />
  );
}
