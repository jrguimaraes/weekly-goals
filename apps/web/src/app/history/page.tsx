import { permanentRedirect } from 'next/navigation';

// O histórico foi unificado à tela de Semanas.
export default function HistoryPage() {
  permanentRedirect('/weeks');
}
