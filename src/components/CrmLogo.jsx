export default function CrmLogo({ className = "h-10 w-10" }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0`}
      aria-label="CRM Logo"
    >
      <defs>
        <linearGradient
          id="crmLogoGrad"
          x1="0"
          y1="0"
          x2="40"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#crmLogoGrad)" />
      {/* Interconnected CRM Pipeline / Funnel & Nodes */}
      <path
        d="M11 13H29L22.5 21.5V28.5L17.5 26V21.5L11 13Z"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="11" cy="13" r="2" fill="white" />
      <circle cx="29" cy="13" r="2" fill="white" />
      <circle cx="20" cy="29.5" r="2" fill="#A5F3FC" />
    </svg>
  );
}
