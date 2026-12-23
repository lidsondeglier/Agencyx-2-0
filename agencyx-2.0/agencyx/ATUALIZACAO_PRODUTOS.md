# Atualização: módulo Produtos

**O banco de dados (Supabase) já foi atualizado** — não precisa rodar nenhum SQL.

## Como publicar (3 passos)

1. Extraia o `agencyx-atualizacao-produtos.zip`. Dentro há as pastas `src`, `supabase`, `tests` e alguns arquivos soltos.
2. No GitHub, abra o repositório `agencyx` → **Add file → Upload files** → arraste **tudo que está dentro** da pasta extraída (as pastas e os arquivos, mantendo a estrutura) → **Commit changes**.
   Os arquivos com o mesmo caminho são substituídos; os novos são criados.
3. A Vercel publica sozinha (1 a 2 minutos). Acompanhe em **Deployments**; quando ficar "Ready", abra o app, atualize com Ctrl+F5 e clique em **Produtos**.

## O que mudou
- Novo: módulo **Produtos** (cadastro, várias imagens, importação de lista de preços, busca e filtro).
- Correção: quando o servidor recusava um formulário (ex.: preço inválido), o React limpava todos os campos. Agora o que você digitou fica.
- Correção: no login, o e-mail digitado fica depois de errar a senha.
- Correção: ao reabrir um modal logo depois de fechar, ele podia fechar sozinho.

Depois, siga a seção **K** do `CHECKLIST_DE_TESTES.md`.
