import "./globals.css";

export const metadata = {
  title: "UniversalCRM — Super Admin Panel",
  description: "Manage CRM users, demo enquiries, and subscription payments",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
