import "./globals.css";

export const metadata = {
  title: "UniversalCRM — Lead Management Platform",
  description:
    "Universal Lead Management CRM with status pipelines, role-based assignment, and custom fields.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-slate-50 text-slate-900 antialiased"
      >
        {children}
      </body>
    </html>
  );
}
