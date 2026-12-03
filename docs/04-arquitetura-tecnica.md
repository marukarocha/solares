# Arquitetura técnica e plano do MVP

## 1. Decisão de stack

Recomendação:

- **Next.js (App Router) + TypeScript** para site, SEO, painéis e APIs.
- **Tailwind CSS + shadcn/ui** para uma interface clean e rápida de evoluir.
- **Supabase** para Postgres, Auth, Storage, RLS e funções server-side.
- **Vercel** para deploy, previews e CDN.
- **Vite** mantido apenas para o simulador 3D existente em um primeiro momento.

Por que não começar com dois frontends separados?

- O site precisa de SEO, conteúdo, autenticação e painéis no mesmo domínio.
- Dois apps aumentam custo de manutenção e duplicam design system.
- O simulador atual pode ser embutido em uma rota do Next.js via iframe ou migrado depois.
- Se o simulador crescer muito, ele pode virar um app separado em `simulador.dominio.com`.

## 2. Estrutura de repositório sugerida

```text
/
├── apps/
│   ├── web/                 # Next.js: site, conteúdo, auth, painéis
│   └── simulator/           # Vite atual, temporário
├── packages/
│   ├── ui/                  # componentes compartilhados
│   ├── config/              # eslint, tsconfig, tailwind
│   └── shared/              # tipos, validações, regras
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── functions/
├── docs/
└── package.json
```

Se o time for pequeno, começar com um único app Next.js e copiar o simulador para
`apps/web/public/simulador` ou para uma rota isolada. Monorepo só quando houver necessidade real.

## 3. Rotas do MVP

### Público

- `/` — home com proposta de valor e simulador.
- `/simulador` — simulador solar 3D.
- `/servicos/[slug]` — solar, manutenção, inspeção, limpeza, wallbox, bikes, baterias.
- `/empresas` — diretório com filtros.
- `/empresas/[slug]` — perfil, serviços, avaliações e CTA.
- `/cidades/[slug]` — página local com conteúdo e empresas.
- `/blog/[slug]` — conteúdo educativo.
- `/orcamento` — formulário/diagnóstico guiado.
- `/entrar` e `/cadastro`.
- `/privacidade`, `/termos`, `/como-funciona`.

### Cliente

- `/app` — visão geral.
- `/app/simulacoes`.
- `/app/orcamentos`.
- `/app/orcamentos/[id]`.
- `/app/documentos`.
- `/app/avaliacoes`.
- `/app/perfil`.

### Empresa

- `/painel` — visão geral.
- `/painel/leads`.
- `/painel/leads/[id]`.
- `/painel/propostas`.
- `/painel/perfil`.
- `/painel/avaliacoes`.
- `/painel/financeiro`.
- `/painel/relatorios`.

### Admin

- `/admin/empresas`.
- `/admin/leads`.
- `/admin/disputas`.
- `/admin/comissoes`.
- `/admin/conteudo`.
- `/admin/configuracoes`.

## 4. Modelo de dados inicial

Tabelas principais:

```text
profiles
  id (uuid, auth.users)
  role (cliente | empresa | admin | analista)
  full_name
  phone
  email
  created_at

organizations
  id
  name
  slug
  cnpj
  status
  description
  logo_url
  verified_at

organization_members
  organization_id
  profile_id
  role (owner | admin | vendedor)

companies
  id
  organization_id
  trade_name
  service_area
  rating_avg
  response_time_minutes
  verification_status

services
  id
  name
  slug
  category

company_services
  company_id
  service_id
  price_from
  notes

service_areas
  company_id
  city
  state
  radius_km

leads
  id
  client_profile_id
  service_id
  status
  score
  city
  state
  property_type
  consumption_kwh
  urgency
  budget_range
  source
  consent_id
  created_at

lead_assignments
  id
  lead_id
  company_id
  price_cents
  status
  accepted_at
  first_contact_at
  expires_at

quotes
  id
  lead_id
  company_id
  version
  total_cents
  scope
  payment_terms
  warranty
  valid_until
  status
  created_at

contracts
  id
  lead_id
  quote_id
  company_id
  client_profile_id
  total_cents
  signed_at
  status
  commission_percent
  commission_cents

reviews
  id
  contract_id
  client_profile_id
  company_id
  rating
  comment
  status

subscriptions
  id
  organization_id
  plan
  status
  current_period_start
  current_period_end

invoices
  id
  organization_id
  type (lead | subscription | commission)
  amount_cents
  status
  due_date

consent_logs
  id
  profile_id
  purpose
  text_version
  granted_at
  revoked_at
  ip
  user_agent

audit_logs
  id
  actor_id
  action
  entity
  entity_id
  metadata
  created_at
```

## 5. Segurança

- Ativar **Row Level Security** em todas as tabelas com dados de usuário.
- Nunca usar `service_role` no cliente.
- Server Actions/Route Handlers para operações sensíveis.
- Validar dados com Zod no servidor.
- Rate limiting em formulários e login.
- CAPTCHA no cadastro de lead.
- URLs assinadas para documentos no Storage.
- Log de auditoria para alterações de lead, proposta, contrato e comissão.
- Separar ambientes `dev`, `preview` e `production`.
- Backup e plano de recuperação.

## 6. Autenticação e permissões

- Supabase Auth com e-mail/senha, magic link e Google.
- Confirmação de e-mail obrigatória para empresa.
- Perfis e permissões em tabelas próprias, não apenas em metadata.
- Um usuário pode ser cliente e membro de uma empresa.
- Convite de equipe por e-mail.
- Sessão curta para ações financeiras e log de acesso.

## 7. Integrações recomendadas

- **E-mail:** Resend.
- **WhatsApp:** Cloud API oficial ou provedor homologado.
- **Pagamentos:** Asaas, Pagar.me ou Stripe (avaliar Pix, boleto e assinatura).
- **Analytics:** PostHog ou GA4 + eventos de funil.
- **Erros:** Sentry.
- **CMS:** MDX no repositório no início; depois um CMS headless se necessário.
- **Armazenamento:** Supabase Storage para fotos, documentos e propostas.
- **Mapas:** Google Maps ou Mapbox para área de atendimento.
- **Assinatura digital:** Clicksign/Autentique, se necessário.

## 8. SEO e conteúdo

- Renderização estática/ISR para artigos, serviços e cidades.
- Metadados, Open Graph e canonical.
- Schema.org: `LocalBusiness`, `Service`, `FAQPage`, `BreadcrumbList`.
- Sitemap e robots.
- Evitar páginas de cidade vazias ou duplicadas.
- Cada ferramenta deve ter conteúdo explicativo e CTA para orçamento.
- Medir eventos: início da simulação, conclusão, cadastro, pedido de orçamento.

## 9. MVP em fases

### Fase 0 — validação (1–2 semanas)

- Landing page.
- Formulário de waitlist para empresas e clientes.
- Simulador atual publicado.
- 15 entrevistas com empresas e 20 com clientes.
- WhatsApp e planilha para operar leads manualmente.
- Contrato simples de intermediação.

**Critério de saída:** 10 empresas interessadas, 30 leads captados, 3 contratos ou
compromissos de pagamento.

### Fase 1 — marketplace mínimo (4–6 semanas)

- Auth e perfis.
- Diretório de empresas.
- Formulário de orçamento com score.
- Painel da empresa com leads e propostas.
- Painel admin para distribuir leads.
- Avaliações.
- E-mail transacional e notificações.

**Critério de saída:** operação sem planilha para leads e propostas.

### Fase 2 — monetização (4–6 semanas)

- Cobrança de leads via Pix/boleto.
- Assinaturas.
- Registro de contratos e comissão.
- Faturas e conciliação.
- Relatórios básicos.
- Disputas e clawback.

### Fase 3 — escala (contínuo)

- Novos serviços e cidades.
- Automação de distribuição.
- WhatsApp API.
- Comparador de propostas.
- Programa de indicação.
- Conteúdo patrocinado.
- API para parceiros.
- App/PWA, se houver demanda.

## 10. O que não construir agora

- App nativo.
- CRM completo com automação de vendas.
- Gateway de pagamento próprio.
- Sistema financeiro complexo.
- Marketplace com todas as categorias.
- Chat em tempo real.
- Gamificação elaborada.
- IA generativa para propostas antes de validar o fluxo.
- Multi-idioma.

## 11. Critérios técnicos de sucesso

- Lead capturado em menos de 2 minutos.
- Notificação para empresa em menos de 1 minuto.
- Nenhum dado pessoal exposto por RLS incorreta.
- Formulário funcionando em mobile.
- Tempo de carregamento do site < 2,5 s no 4G.
- Simulador carregando sem bloquear o restante da página.
- Taxa de erro de cadastro < 2%.
- Backup diário e restauração testada.

## 12. Próximos passos técnicos

1. Definir marca, domínio e cidade piloto.
2. Criar o repositório Next.js.
3. Modelar o banco no Supabase com RLS.
4. Publicar landing page e formulário.
5. Integrar o simulador como rota inicial.
6. Construir o painel admin antes do painel da empresa.
7. Operar manualmente por 30 dias.
8. Automatizar apenas os gargalos observados.
