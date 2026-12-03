# Regras de negócio — marketplace e gateway de leads

> Este documento define o comportamento esperado do produto. As regras devem virar
> validações no backend e cláusulas nos contratos, não apenas texto no site.

## 1. Papéis e permissões

| Papel | Pode |
|---|---|
| Visitante | Ler conteúdo, usar ferramentas, solicitar orçamento |
| Cliente | Salvar simulações, receber orçamentos, comparar, avaliar |
| Empresa | Manter perfil, receber/aceitar leads, enviar propostas |
| Analista | Qualificar leads, distribuir, mediar disputas |
| Financeiro | Emitir faturas, conciliar pagamentos e comissões |
| Admin | Configurar regras, empresas, preços e permissões |

Regras:

- Uma empresa pode ter vários usuários, mas todos pertencem a uma organização.
- O cliente só vê seus próprios dados e orçamentos.
- A empresa só vê leads atribuídos a ela.
- Dados de contato do cliente só são liberados após aceite do lead e conforme consentimento.
- Ações administrativas exigem log de auditoria.

## 2. Cadastro e verificação de empresa

Para ser listada e receber leads, a empresa deve enviar:

- CNPJ ativo e situação cadastral regular;
- razão social, nome fantasia, endereço e áreas de atendimento;
- responsável técnico e registro no conselho profissional quando aplicável;
- ART/RRT ou documento equivalente para serviços que exigem;
- certificações e treinamentos relevantes (NR-10, NR-35, quando aplicável);
- seguro de responsabilidade civil, quando aplicável;
- portfólio com fotos reais e autorização de uso;
- termos de uso e contrato de intermediação aceitos;
- dados bancários e dados fiscais para faturamento.

Status: `pendente`, `em_analise`, `aprovada`, `suspensa`, `bloqueada`.

Critérios de suspensão:

- nota média abaixo de 3,5 após 5 avaliações;
- taxa de resposta abaixo de 50% em 30 dias;
- fraude, cobrança indevida ou reclamação grave;
- documento vencido;
- uso indevido de dados de clientes.

## 3. Lead: definição e ciclo de vida

Um lead é uma solicitação de contato/orçamento com dados suficientes para uma empresa
avaliar se faz sentido. Não é apenas um clique ou telefone.

### Campos mínimos

- nome e contato verificado;
- cidade/bairro e CEP;
- tipo de imóvel ou equipamento;
- serviço desejado;
- consumo médio mensal (solar) ou descrição do problema;
- urgência;
- faixa de investimento ou intenção;
- consentimento para compartilhamento;
- origem (ferramenta, artigo, anúncio, indicação);
- score de qualificação.

### Estados

`rascunho` → `novo` → `em_qualificacao` → `qualificado` → `distribuido` →
`aceito` → `contatado` → `orcamento_enviado` → `negociacao` → `ganho` ou `perdido`.

Estados alternativos: `desqualificado`, `expirado`, `devolvido`, `cancelado`.

### Score de qualificação (0–100)

Sugestão de pesos:

| Critério | Pontos |
|---|---|
| Contato verificado (telefone/e-mail) | 10 |
| Dados completos | 15 |
| Localização atendida | 15 |
| Consumo/tarifa ou necessidade compatível | 15 |
| Urgência declarada | 15 |
| Intenção real (simulou, pediu proposta, informou investimento) | 15 |
| Perfil do imóvel/equipamento | 10 |
| Engajamento com conteúdo/retorno | 5 |

Classificação:

- 70–100: qualificado, pode ser vendido;
- 50–69: nutrição/qualificação manual;
- 0–49: não vender; educar ou descartar.

O score deve ser explicável e ajustável por segmento.

## 4. Distribuição de leads

Regras padrão:

- máximo de 3 empresas por lead, salvo lead exclusivo;
- empresa precisa atender a cidade e o serviço;
- priorizar empresas com melhor score de qualidade e resposta;
- respeitar capacidade diária e limite de leads por empresa;
- não distribuir o mesmo contato para empresas da mesma rede;
- lead exclusivo só para uma empresa, com preço maior;
- registrar horário, empresa, preço e status de cada distribuição.

Algoritmo inicial recomendado:

1. Filtrar empresas elegíveis.
2. Remover empresas sem crédito, suspensas ou com limite atingido.
3. Ordenar por qualidade: avaliação, tempo de resposta, conversão e plano.
4. Aplicar rodízio para não concentrar em poucas empresas.
5. Distribuir e iniciar SLA de aceite.

## 5. Aceite, SLA e devolução

- Empresa tem 2 horas para aceitar ou recusar um lead durante o horário comercial.
- Se não aceitar, o lead pode ser redistribuído.
- Após aceitar, primeiro contato em até 15 minutos e proposta em até 24–48 horas.
- Lead com telefone inválido, fora da área, duplicado ou sem consentimento pode ser
  devolvido em até 48 horas com crédito.
- Lead válido que não responde não gera reembolso automático; pode haver política comercial
  de reposição após análise.
- Toda devolução precisa de motivo e evidência.

## 6. Orçamento e proposta

Campos mínimos da proposta:

- empresa e responsável técnico;
- escopo detalhado;
- potência/equipamentos e quantidades;
- preço total e forma de pagamento;
- prazo de execução;
- garantias de equipamento e serviço;
- homologação junto à concessionária, quando aplicável;
- validade da proposta;
- condições de cancelamento;
- ART/RRT e seguro, quando aplicável.

Regras:

- uma proposta enviada não pode ser alterada sem gerar nova versão;
- o cliente pode comparar propostas lado a lado;
- a plataforma não garante o menor preço;
- a empresa é responsável pelas informações técnicas e comerciais;
- a plataforma pode sinalizar propostas incompletas.

## 7. Comissionamento e faturamento

### Atribuição

- A comissão vale para contratos fechados com clientes originados na plataforma.
- Janela de atribuição: 12 meses a partir da distribuição do lead.
- A empresa deve reportar o contrato em até 7 dias após a assinatura.
- O cliente pode confirmar o fechamento pelo painel ou por e-mail.

### Base de cálculo

- Percentual sobre o valor do contrato, excluindo impostos e adicionais não relacionados
  ao serviço intermediado.
- Para solar: 2–5% do valor do contrato.
- Para manutenção/limpeza: 5–10% do primeiro contrato ou dos 3 primeiros meses.
- Para inspeção: 5–10%.
- Para wallbox/bike/bateria/reparo: 5–8%.
- Valor mínimo e máximo por contrato devem ser definidos por segmento.

### Cobrança

- Fatura em até 30 dias após o reporte do contrato.
- Pagamento por boleto/Pix, com conciliação manual no início.
- Nota fiscal de serviço de intermediação.
- Encargos e juros por atraso conforme contrato.

### Clawback

- Cancelamento em até 30 dias: estorno de 100% da comissão.
- Cancelamento entre 31 e 90 dias: estorno de 50%.
- Após 90 dias: sem estorno automático, salvo fraude.
- O clawback deve ser comunicado e aceito no contrato da empresa.

### Desintermediação

- A empresa se compromete a não contornar a plataforma para clientes apresentados por ela
  durante a janela de atribuição.
- A plataforma pode auditar contratos e pedir confirmação do cliente.
- Multa/penalidade conforme contrato, sempre com proporcionalidade e assessoria jurídica.
- Na prática, a melhor proteção é entregar valor contínuo, não apenas depender de cláusula.

## 8. Avaliações e reputação

- Só pode avaliar quem teve contrato marcado como ganho ou serviço concluído.
- Avaliação de 1 a 5 estrelas + comentário.
- A empresa pode responder uma vez.
- Conteúdo ofensivo, dados pessoais ou acusações sem evidência podem ser moderados.
- Avaliações não podem ser compradas nem removidas por pressão comercial.
- O ranking deve combinar avaliação, tempo de resposta, taxa de conversão e completude do perfil.
- Destaques pagos devem ser identificados como patrocinados.

## 9. Disputas

Fluxo:

1. Cliente ou empresa abre disputa com descrição e anexos.
2. Analista faz triagem em até 2 dias úteis.
3. As partes têm prazo para responder.
4. Decisão registrada com justificativa.
5. Possíveis resultados: reembolso, crédito, advertência, suspensão ou encerramento.

Casos típicos:

- lead inválido;
- cobrança de comissão não reconhecida;
- proposta divergente do combinado;
- serviço não executado;
- avaliação abusiva.

A plataforma media o processo, mas não substitui o Judiciário nem assume a obrigação técnica
da empresa.

## 10. Privacidade e LGPD

- Coletar apenas dados necessários.
- Informar finalidade, bases legais e com quem os dados serão compartilhados.
- Consentimento explícito para envio do lead a empresas.
- Registrar data, hora, texto e canal do consentimento.
- Permitir revogação e exclusão, respeitando obrigações legais.
- Dados de contato só são liberados para empresas com lead aceito.
- Empresas assinam contrato de operador/controlador conforme o caso.
- Definir retenção: por exemplo, 24 meses após o último contato, salvo obrigação legal.
- Não vender dados para terceiros fora da finalidade informada.
- Aplicar segurança: RLS, criptografia em trânsito, controle de acesso, logs e backup.

## 11. Conteúdo e comunicação

- Não prometer economia garantida; usar faixas e premissas.
- Informar que simulações são estimativas.
- Citar fontes e data de atualização em conteúdos técnicos.
- Não usar antes/depois ou avaliações sem autorização.
- Exibir claramente quando um conteúdo ou empresa é patrocinado.
- Não dar consultoria de engenharia pelo chat; encaminhar para profissional habilitado.
- Manter canal de correção de conteúdo.

## 12. Regras de antifraude

- Verificar e-mail e telefone.
- Detectar múltiplos cadastros com mesmo contato/IP.
- Limitar solicitações por IP e por usuário.
- Sinalizar leads com dados inconsistentes.
- Bloquear empresas que criam leads falsos para prejudicar concorrentes.
- Auditar contratos e comissões com amostragem.
- Registrar todas as alterações relevantes em log imutável.
