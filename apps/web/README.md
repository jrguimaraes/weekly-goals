# Weekly Goals — Web

Interface web da aplicação **Weekly Goals**, desenvolvida com [Next.js 16](https://nextjs.com/) (App Router), [React 19](https://react.dev/) e [Tailwind CSS v4](https://tailwindcss.com/).

---

## 🛠️ Tecnologias

- **Framework:** Next.js 16 (App Router com Turbopack)
- **Biblioteca de UI:** React 19
- **Estilização:** Tailwind CSS v4
- **Cliente HTTP:** Fetch nativo tipado com tratamento padronizado de erros
- **Testes:** Vitest

---

## 🚀 Como Executar

### 1. Configurar Variáveis de Ambiente
Copie o arquivo de exemplo:
```bash
cp .env.example .env.local
```
Configuração padrão:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### 2. Iniciar Servidor de Desenvolvimento
```bash
pnpm dev
```
Acesse a aplicação no navegador em `http://localhost:3001` (ou `http://localhost:3000`).

---

## 🧪 Testes

```bash
# Executar testes dos componentes e serviços
pnpm test
```

---

## 🗺️ Rotas da Aplicação

- `/`: Painel da semana ativa: progresso, ritmo esperado para o dia, dias restantes e registro rápido de progresso (modo lista ou cartões).
- `/weeks`: Semanas planejadas, em andamento e encerradas, com gráfico de evolução do progresso, criação, ativação e exclusão de semanas em planejamento.
- `/weeks/[id]`: Gestão de metas da semana (adicionar, editar, progredir, aplicar recorrentes, ativar, encerrar).
- `/weeks/[id]/report`: Visualização do relatório consolidado e imutável (com suporte a impressão `@media print`).
- `/recurring-goals`: Metas recorrentes, adicionadas automaticamente a cada nova semana (criação, edição, pausa e exclusão).
- `/backlog`: Metas guardadas para o futuro, sem semana definida; podem ser adicionadas a uma semana ou voltar a ela a partir de uma meta da semana.
- `/categories`: Gestão de categorias (criação, edição, reordenação, arquivamento).
- `/history`: Redireciona para `/weeks`.
