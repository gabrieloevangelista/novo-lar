# Novo Lar — Design System Minimalista (Inspirado em Revo)

## 1. Contexto e Objetivo
Entregar um design system simples, minimalista e pronto para implementação na plataforma **Novo Lar** (*A Jornada para o seu novo lar no campo*), garantindo clareza visual, hierarquia calma e conformidade WCAG 2.2 AA em todas as telas.

## 2. Fundações e Tokens Semânticos

### Tipografia
- Família primária: `Inter, arial, sans-serif` (`--font-inter`)
- Família auxiliar (protocolos e medidas): `IBM Plex Mono` (`--font-ibm-plex-mono`)
- Base: `16px` / peso `400` / altura de linha `24px`
- Escala: `xs: 11px`, `sm: 14px`, `md: 15px`, `lg: 16px`, `xl: 18px`, `2xl: 20px`, `3xl: 22px`, `4xl: 24px` (display hero `36px–52px` com peso `400–500` para leveza editorial)

### Paleta de Cores
- `--color-text-primary: #1f1d1d`
- `--color-text-secondary: #182932`
- `--color-text-muted: #52646d`
- `--color-text-inverse: #fafafa`
- `--color-surface-canvas: #f5f7f8`
- `--color-surface-card: #ffffff`
- `--color-surface-strong: #182932` (barra superior e blocos de busca)
- `--color-surface-strong-hover: #1b323d`
- `--color-accent-cyan: #5cd5d9` (destaques sobre fundo escuro e bordas ativas)
- `--color-accent-primary: #182932` (ações primárias de alto contraste sobre fundo claro)
- `--color-border-subtle: #e0e0e0`

### Espaçamento, Raios, Sombras e Movimento
- Espaçamento: `5px, 6px, 8px, 10px, 11px, 12px, 15px, 16px`
- Raios: `xs: 5px`, `sm: 6px`, `md: 8px`, `lg: 10px`, `xl: 12px`, `2xl: 14px`, `pill: 9999px`
- Sombra sutil: `2px 2px 10.5px 0px rgba(0, 0, 0, 0.15)` (usada apenas em barras flutuantes e elementos elevados)
- Durações: `instant: 200ms`, `fast: 300ms`, `normal: 350ms`

## 3. Regras de Componentes
- Todos os componentes **devem** usar tokens CSS semânticos (`var(--...)`) em vez de hex soltos.
- Todos os elementos interativos **devem** suportar os estados `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading` e `error`.
- Botões primários sobre fundo claro usam `#182932` com texto `#fafafa` (contraste > 13:1).
- Botões secundários usam contorno `1px solid #182932` sobre `#ffffff`, seguindo o estilo limpo da referência.
- O destaque `#5cd5d9` **deve** ser usado sobre superfícies escuras (`#182932` / `#1b323d`) ou como fundo suave (`#e8f8f8`) com texto escuro `#182932` (nunca texto `#5cd5d9` sobre branco).

## 4. Acessibilidade (WCAG 2.2 AA)
- Navegação completa por teclado (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`).
- Indicador `:focus-visible` obrigatório (`2px solid #5cd5d9` em fundos escuros e `2px solid #182932` em fundos claros).
- Contraste mínimo de `4.5:1` para textos normais e `3:1` para textos grandes.
- Respeito obrigatório a `prefers-reduced-motion: reduce`.

## 5. Checklist de QA
- [ ] Nenhum texto ciano claro sobre fundo branco.
- [ ] Todos os botões possuem área de toque mínima de 40–44px no mobile.
- [ ] Sem overflow horizontal em viewports `360px` a `1440px`.
- [ ] Foco visível em todos os links, botões, abas e inputs.
