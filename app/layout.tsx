import type { Metadata } from 'next';
import { Montserrat } from 'next/font/google';
import './globals.css';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-montserrat',
  display: 'swap',
});

const TEMA_SCRIPT = `try{if(localStorage.getItem('isarco-tema')==='oscuro')document.documentElement.classList.add('dark')}catch(e){}`;

export const metadata: Metadata = {
  title: 'Dashboard Comercial · ISARCO',
  description: 'Pipeline CRM en vivo desde Pipedrive',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: el script de abajo puede agregar la clase
    // `dark` antes de que React hidrate.
    <html lang="es" className={montserrat.variable} suppressHydrationWarning>
      <head>
        {/* Tema guardado por la persona, aplicado antes del primer pintado. El claro es el estándar. */}
        <script dangerouslySetInnerHTML={{ __html: TEMA_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
