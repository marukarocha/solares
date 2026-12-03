# Renove Energia — Simulador Solar 3D

Simulador de geração fotovoltaica com modelo 3D, cálculo energético, ganho financeiro, tour guiado e relatório para o cliente.

Para rodar localmente:

`npm install`

`npm run dev`

## Calculadora solar

A interface inclui uma estimativa de geração fotovoltaica sincronizada com a posição do sol. O modelo 3D usa `House-a.glb`, com as áreas de telhado `areapainel` e `areapainel2`, e o cubo `referencia2x2metros` é usado apenas para calibrar a escala e ocultado na cena.

- quantidade de painéis distribuída automaticamente sobre as áreas do telhado;
- potência unitária do painel (Wp);
- inclinação e orientação dos painéis;
- eficiência do sistema;
- tarifa de energia em R$/kWh;
- investimento do sistema para cálculo de payback;
- condição climática: sol, nublado ou chuva;
- potência instantânea (kW), irradiância no plano (W/m²), capacidade instalada (kWp), energia estimada para o dia (kWh) e ganho financeiro diário/mensal (R$);
- curva de geração e curva de eficiência operacional no mesmo gráfico, com a eficiência em gradiente verde-amarelo;
- projeção live da curva até o horário simulado, com trecho futuro tracejado;
- iluminação automática da casa e dos postes ao anoitecer, com acendimento gradual;
- eficiência calculada em relação à capacidade instalada, caindo com nuvens, chuva e ao final do dia;
- cena mais escura à noite e postes com pulsação luminosa para indicar consumo da rede.

O ganho financeiro é calculado como energia diária estimada × tarifa configurada. O relatório inclui investimento, payback simples, economia projetada em 10 e 25 anos e a condição climática considerada.

O cálculo usa um modelo de céu limpo com ângulo de incidência solar, irradiância direta e difusa, albedo e correção de temperatura da célula. Ele é uma estimativa e não inclui nuvens, sombreamento local, sujeira ou perdas específicas do inversor.

## Tour e relatório

- O tour guiado apresenta o modelo, o painel de geração, a linha do tempo e os ajustes.
- O botão **Relatório** monta uma proposta pronta para impressão ou exportação em PDF com localização, sistema fotovoltaico, geração estimada, retorno financeiro e premissas do estudo.

## Interações

- Os pássaros e o modelo `Parrot.glb` foram removidos da cena.
- Os botões de clima recalculam potência, energia diária, irradiância e retorno financeiro.
