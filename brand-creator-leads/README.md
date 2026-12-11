# BrandCreator Leads — Plataforma de Captação & Qualificação para Marca Própria

Ferramenta web completa (*Engineering as Marketing*) criada em **React + TypeScript + Vite (PWA)** para atrair, simular viabilidade e qualificar leads interessados em lançar **Marca Própria (Private Label)** em 4 segmentos:

1. **Cosméticos & Estética** (Skincare, Capilar Profissional, Clínicas, Salões e Barbearias)
2. **Suplementos & Saúde** (Nutracêuticos, Vitaminas, Performance, Nutricionistas e Médicos)
3. **Moda & Vestuário** (Fitness/Athleisure, Streetwear, Lojistas Multimarcas)
4. **Alimentos & Bebidas** (Cafés Especiais, Blends Funcionais, Empórios)

## Principais Recursos

- **Simulador de Viabilidade em 60 Segundos**: Calcula margem marca própria vs. revenda, lote piloto industrial, ponto de equilíbrio, payback e lucro anual.
- **Mockup Visual ao Vivo**: Renderiza em tempo real a embalagem personalizada (frasco conta-gotas, pote de suplemento, hangtag têxtil ou stand-up pouch) com o nome da marca do visitante e 4 paletas visuais.
- **Lead Scoring Automático (Corte R$ 5k–15k+)**: Separa automaticamente leads `🔥 QUENTE VIP` (orçamento >= R$ 5.000, canal de venda ativo e urgência) de curiosos (`🌱 NUTRIÇÃO`), adaptando a oferta exibida no final.
- **Dossiê Oficial em PDF (`@media print`)**: Gera um documento executivo pronto para salvar em PDF com rota regulatória (ANVISA/INPI) e cronograma de 8 semanas.
- **CRM Administrativo + Máquina Outbound** (PIN padrão: `2026`):
  - Pipeline de leads com filtro por temperatura, script de WhatsApp em 1 clique e exportação `.CSV`.
  - **Gerador de Links Pré-Preenchidos (`?brand=...&niche=...&utm_source=...`)**: Permite abordar clínicas, nutricionistas e lojistas enviando o simulador já com o nome deles estampado na embalagem!
  - Disparo automático opcional via **Webhook HTTPS** (Make, Zapier, n8n, CRM).

## Como Executar

```bash
cd brand-creator-leads
npm install
npm run dev
```

Para gerar o build de produção (pronto para Vercel/Netlify):

```bash
npm run build
```
