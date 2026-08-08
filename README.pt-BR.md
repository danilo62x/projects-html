# Project Management / HTML

[Read in English](./README.md)

[![Licença: MIT](https://img.shields.io/badge/Licen%C3%A7a-MIT-blue.svg)](./LICENSE) ![Grátis](https://img.shields.io/badge/pre%C3%A7o-gr%C3%A1tis-brightgreen)

O template de gestão de projetos em HTML puro, sem framework e sem etapa de build para rodar. Quinze páginas cobrem o site do produto e uma área autenticada com quadro Kanban, detalhe de tarefa, fila pessoal, calendário, timeline e diretório do time. O comportamento são módulos JavaScript sem framework em `assets/js/`, o estado fica no `localStorage` e a estilização é um build do Tailwind CSS v4 já versionado, então basta servir a pasta.

Demonstração ao vivo: https://template.dev.br/preview/projects-html/

## Páginas incluídas

15 arquivos HTML na raiz do repositório:

- `index.html`: landing do produto com hero, recursos e planos
- `contato.html`: formulário de contato com validação no cliente
- `login.html`, `registro.html`, `esqueci-senha.html`: telas de autenticação
- `app.html`: dashboard com resumo de carga, gráficos e atividade recente
- `app-projetos.html`: lista de projetos com progresso, responsável e status
- `app-quadro.html`: Kanban com arrastar e soltar, etiquetas, prioridades e prazos
- `app-tarefa.html`: detalhe da tarefa com checklist, comentários, anexos e histórico
- `app-minhas-tarefas.html`: tarefas atribuídas ao membro atual
- `app-calendario.html`: grade do mês com as tarefas nas datas de entrega
- `app-timeline.html`: timeline de entregas em estilo Gantt
- `app-equipe.html`: diretório do time com papéis e carga de trabalho
- `app-configuracoes.html`: perfil, notificações, tema e idioma
- `not-found.html`: página 404

## Stack

- HTML5 e módulos JavaScript sem framework
- Tailwind CSS v4, compilado com a CLI do Tailwind (a saída está versionada)
- ApexCharts carregado por CDN no dashboard
- Persistência em `localStorage` para projetos, cards, membros e sessão
- PWA instalável: web manifest e service worker offline-first
- i18n no cliente, lendo dicionários JSON de `assets/i18n/` (en, es, pt-BR)
- Vite 6 como servidor de desenvolvimento opcional, com hot reload

## Requisitos

Um navegador atual já basta para abrir as páginas. Node.js 18 ou mais novo só é necessário para o ferramental opcional (servidor de desenvolvimento e recompilação do CSS).

## Como rodar

```bash
npx serve .
# ou: python -m http.server
```

Abrir os arquivos `.html` direto do disco quase sempre funciona, mas o seletor de idioma carrega os dicionários JSON com `fetch()` e o service worker exige HTTP, então subir um servidor local é o caminho confiável.

Para desenvolvimento com hot reload:

```bash
npm install
npm run dev
```

Credenciais de demonstração (só no cliente):

- `admin@projetos.com` / `demo123`

Qualquer e-mail e senha não vazios entram; o par acima é a conta sugerida na tela de login e a dona dos dados de exemplo.

## Build de produção

```bash
npm run build   # recompila a folha de estilo minificada
```

O CSS compilado está versionado, então esse passo só é necessário depois de mexer nos estilos ou no markup. Para publicar, copie a pasta para qualquer host estático.

## Estrutura do projeto

```
assets/
├── css/               app.css (entrada do Tailwind) e o tailwind.css compilado
├── i18n/              en.json, es.json, pt-BR.json
└── js/
    ├── auth.js        sessão fictícia
    ├── data.js        dados iniciais e helpers de formatação
    ├── pm.js          store de projetos e cards sobre o localStorage
    ├── layout.js      sidebar, header, tema e seletor de idioma
    ├── query.js       helper de DOM usado nas páginas
    ├── state.js       estado de UI compartilhado
    ├── icons.js       conjunto de ícones SVG inline
    └── pwa.js         registro do service worker
*.html                 15 páginas
sw.js, manifest.webmanifest, pwa-*.png
```

## Tema e personalização

O `assets/css/app.css` é a entrada CSS-first do Tailwind v4: importa o Tailwind, declara os globs `@source` para os HTML da raiz e para `assets/js`, define a variante dark e guarda os tokens de design em `@theme`, incluindo a rampa da marca e os tokens de superfície `--tx-`. O `assets/css/tailwind.css` compilado está versionado, então recompilar só é necessário depois de mexer nos estilos ou no markup.

## Internacionalização

Três idiomas ficam em `assets/i18n/`. O `assets/js/i18n.js` busca o dicionário JSON, traduz cada nó `[data-i18n]` e guarda a escolha no `localStorage`. Como usa `fetch()`, as páginas precisam ser servidas por HTTP, não abertas direto do disco.

## O mesmo sistema em outras stacks

O mesmo sistema de gestão de projetos existe em cinco stacks, todas com as mesmas telas e a mesma identidade visual. A versão em React também é gratuita:

- React 19: https://github.com/danilo62x/projects-react

As versões Vue 3, Angular e Laravel são pagas, em https://template.dev.br

## Apoie o projeto

Este template é gratuito e licenciado sob MIT. Se ele te poupar tempo, você pode apoiar o trabalho com uma doação em https://template.dev.br/doar?template=projects-html

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
