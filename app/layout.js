import './globals.css';

export const metadata = {
  title: 'Suivi des investissements',
  description: 'Application de suivi de portefeuille : actions, ETF, crypto et épargne.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
